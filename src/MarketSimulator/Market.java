package MarketSimulator;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Market {
    private Stock stock = new Stock("Herlads", 150, 125);
    private List<Trader> traders = new ArrayList<>();
    
    private int lastBuyers , lastSellers;

    public void addTrader(Trader t) {
        traders.add(t);
    }

    public void runDay(){
        int todayBuyers = 0 , todaySellers = 0;
        int totalTraders = traders.size();
        MarketSnapshot snapshot = createSnapshot();

        for (Trader trader : traders) {
            switch (trader.decide(snapshot)) {
                case BUY -> {
                    boolean bought = trader.buy(stock.getPrice());
                    if (bought) todayBuyers++;
                }
                case SELL -> {
                    boolean sold = trader.sell(stock.getPrice());
                    if (sold) todaySellers++;
                }
                case HOLD -> {}
            }
        }

        stock.updatePrice(todayBuyers, todaySellers, totalTraders);

        lastBuyers = todayBuyers;
        lastSellers = todaySellers;

        System.out.printf("Today Buyers: %d Today Seller: %d Stock Price: %f %n",
                        todayBuyers, todaySellers, stock.getPrice());
    }

    public void runSimulation(int days) {
        for (; days > 0; days--) {
            runDay();
        }
    }

    private MarketSnapshot createSnapshot() {
        return new MarketSnapshot(stock.getPrice(), stock.getFairPrice(),
                                     lastBuyers, lastSellers);
    }

    public void marketResult(){
        Map<String,Double> netWorth = new HashMap<>();
        for(Trader trader: traders) {
            String traderType = trader.getClass().getSimpleName();
            netWorth.merge(traderType, trader.getNetWorth(stock.getPrice()), Double::sum);
        }

        Map<String,Integer> traderCount = new HashMap<>();
        for(Trader trader: traders){
            String traderType = trader.getClass().getSimpleName();
            traderCount.merge(traderType, 1, Integer::sum);
        }

        System.out.printf("%-20s : %11s %n","Trader Type","Net Worth");
        for(String traderType: netWorth.keySet()) {
            double avg = netWorth.get(traderType) / traderCount.get(traderType);
            System.out.printf("%-20s : %10.3f %n",traderType,avg);
        }

    }

}
