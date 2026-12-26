package MarketSimulator;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.PrintStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class SimulatorServer {
    private static final Object STDOUT_LOCK = new Object();
    private static final Pattern DAY_PATTERN = Pattern.compile(
            "Today Buyers:\\s*(\\d+)\\s+Today Seller:\\s*(\\d+)\\s+Stock Price:\\s*([0-9]+(?:[.,][0-9]+)?)"
    );
    private static final Pattern RESULT_PATTERN = Pattern.compile(
            "^\\s*([A-Za-z0-9_]+)\\s*:\\s*([+-]?[0-9]+(?:[.,][0-9]+)?)\\s*$"
    );

    private final Path webRoot;

    public SimulatorServer(Path webRoot) {
        this.webRoot = webRoot;
    }

    public static void main(String[] args) throws IOException {
        int port = 8080;
        if (args.length >= 1) {
            try {
                port = Integer.parseInt(args[0]);
            } catch (NumberFormatException ignored) {
                port = 8080;
            }
        }

        Path webRoot = Paths.get("web").toAbsolutePath().normalize();
        SimulatorServer app = new SimulatorServer(webRoot);

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/api/health", app::handleHealth);
        server.createContext("/api/simulate", app::handleSimulate);
        server.createContext("/", app::handleStatic);
        server.setExecutor(null);
        server.start();

        System.out.println("MarketSimulator frontend running at http://127.0.0.1:" + port);
        System.out.println("Serving static files from: " + webRoot);
        System.out.println("Press Ctrl+C to stop the server.");
    }

    private void handleHealth(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange.getResponseHeaders());
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }
        sendText(exchange, 200, "application/json; charset=utf-8", "{\"status\":\"ok\"}");
    }

    private void handleSimulate(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange.getResponseHeaders());
        if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return;
        }
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendText(exchange, 405, "application/json; charset=utf-8", "{\"error\":\"Method not allowed\"}");
            return;
        }

        Map<String, String> params = parseQuery(exchange.getRequestURI().getRawQuery());
        int tradersPerType = parseClampedInt(params.get("tradersPerType"), 20, 1, 500);
        double startingCash = parseClampedDouble(params.get("startingCash"), 5000.0, 0.0, 1_000_000_000.0);
        int days = parseClampedInt(params.get("days"), 30, 1, 365);
        int delayMs = parseClampedInt(params.get("delayMs"), 80, 0, 500);

        Headers headers = exchange.getResponseHeaders();
        headers.set("Content-Type", "text/event-stream; charset=utf-8");
        headers.set("Cache-Control", "no-cache");
        headers.set("Connection", "keep-alive");
        exchange.sendResponseHeaders(200, 0);

        try (OutputStream os = exchange.getResponseBody()) {
            Market market = new Market();

            for (int i = 1; i <= tradersPerType; i++) {
                market.addTrader(new RandomTrader(startingCash));
                market.addTrader(new HerdTrader(startingCash));
                market.addTrader(new RationalTrader(startingCash));
                market.addTrader(new LossAverseTrader(startingCash));
                market.addTrader(new ContrarianTrader(startingCash));
                market.addTrader(new OverConfidentTrader(startingCash));
                market.addTrader(new PanicTrader(startingCash));
            }

            int totalTraders = tradersPerType * 7;
            String initJson = String.format(
                    Locale.ROOT,
                    "{\"stockName\":\"Herlads\",\"initialPrice\":150,\"fairPrice\":125," +
                            "\"tradersPerType\":%d,\"startingCash\":%.2f,\"totalTraders\":%d,\"days\":%d}",
                    tradersPerType, startingCash, totalTraders, days
            );
            writeSseEvent(os, "init", initJson);

            for (int day = 1; day <= days; day++) {
                String rawLine = captureStdout(market::runDay).trim();
                Matcher m = DAY_PATTERN.matcher(rawLine);
                if (m.find()) {
                    int buyers = Integer.parseInt(m.group(1));
                    int sellers = Integer.parseInt(m.group(2));
                    double price = Double.parseDouble(m.group(3).replace(',', '.'));
                    String dayJson = String.format(
                            Locale.ROOT,
                            "{\"day\":%d,\"buyers\":%d,\"sellers\":%d,\"price\":%.6f,\"raw\":\"%s\"}",
                            day, buyers, sellers, price, escapeJson(rawLine)
                    );
                    writeSseEvent(os, "day", dayJson);
                } else {
                    String dayJson = String.format(
                            Locale.ROOT,
                            "{\"day\":%d,\"raw\":\"%s\"}",
                            day, escapeJson(rawLine)
                    );
                    writeSseEvent(os, "day", dayJson);
                }

                if (delayMs > 0 && day < days) {
                    try {
                        Thread.sleep(delayMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }

            String rawResult = captureStdout(market::marketResult);
            List<String> rows = new ArrayList<>();
            for (String line : rawResult.split("\\R")) {
                if (line.contains("Trader Type")) {
                    continue;
                }
                Matcher m = RESULT_PATTERN.matcher(line);
                if (m.matches()) {
                    String traderType = m.group(1);
                    double netWorth = Double.parseDouble(m.group(2).replace(',', '.'));
                    rows.add(String.format(
                            Locale.ROOT,
                            "{\"traderType\":\"%s\",\"netWorth\":%.3f}",
                            escapeJson(traderType), netWorth
                    ));
                }
            }

            String resultJson = "{\"results\":[" + String.join(",", rows) + "],\"raw\":\"" +
                    escapeJson(rawResult.trim()) + "\"}";
            writeSseEvent(os, "result", resultJson);
            writeSseEvent(os, "done", "{\"ok\":true}");
        } catch (IOException ignored) {
            // Client disconnected while streaming.
        }
    }

    private void handleStatic(HttpExchange exchange) throws IOException {
        if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
            sendText(exchange, 405, "text/plain; charset=utf-8", "Method Not Allowed");
            return;
        }

        String path = exchange.getRequestURI().getPath();
        if (path == null || path.equals("/")) {
            path = "/index.html";
        }

        Path resolved = webRoot.resolve(path.substring(1)).normalize();
        if (!resolved.startsWith(webRoot) || !Files.exists(resolved) || Files.isDirectory(resolved)) {
            sendText(exchange, 404, "text/plain; charset=utf-8", "Not Found");
            return;
        }

        byte[] content = Files.readAllBytes(resolved);
        exchange.getResponseHeaders().set("Content-Type", getContentType(resolved));
        exchange.sendResponseHeaders(200, content.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(content);
        }
    }

    private static String captureStdout(Runnable action) {
        synchronized (STDOUT_LOCK) {
            PrintStream originalOut = System.out;
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            try (PrintStream tempOut = new PrintStream(buffer, true, StandardCharsets.UTF_8)) {
                System.setOut(tempOut);
                action.run();
            } finally {
                System.setOut(originalOut);
            }
            return buffer.toString(StandardCharsets.UTF_8);
        }
    }

    private static void writeSseEvent(OutputStream os, String event, String data) throws IOException {
        String payload = "event: " + event + "\ndata: " + data + "\n\n";
        os.write(payload.getBytes(StandardCharsets.UTF_8));
        os.flush();
    }

    private static void sendText(HttpExchange exchange, int status, String contentType, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static void addCorsHeaders(Headers headers) {
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type");
    }

    private static String getContentType(Path file) {
        String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
        if (name.endsWith(".html")) return "text/html; charset=utf-8";
        if (name.endsWith(".css")) return "text/css; charset=utf-8";
        if (name.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (name.endsWith(".json")) return "application/json; charset=utf-8";
        if (name.endsWith(".svg")) return "image/svg+xml";
        if (name.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    private static Map<String, String> parseQuery(String rawQuery) {
        Map<String, String> map = new HashMap<>();
        if (rawQuery == null || rawQuery.isEmpty()) {
            return map;
        }
        for (String pair : rawQuery.split("&")) {
            int idx = pair.indexOf('=');
            if (idx > 0) {
                String k = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String v = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(k, v);
            }
        }
        return map;
    }

    private static int parseClampedInt(String value, int fallback, int min, int max) {
        if (value == null || value.isBlank()) return fallback;
        try {
            int parsed = Integer.parseInt(value.trim());
            return Math.max(min, Math.min(max, parsed));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private static double parseClampedDouble(String value, double fallback, double min, double max) {
        if (value == null || value.isBlank()) return fallback;
        try {
            double parsed = Double.parseDouble(value.trim());
            if (Double.isNaN(parsed) || Double.isInfinite(parsed)) return fallback;
            return Math.max(min, Math.min(max, parsed));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '\\' -> sb.append("\\\\");
                case '"' -> sb.append("\\\"");
                case '\b' -> sb.append("\\b");
                case '\f' -> sb.append("\\f");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }
}
