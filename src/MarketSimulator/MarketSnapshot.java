package MarketSimulator;
public class MarketSnapshot {
    private double price;
    private double fairPrice;
    private int lastBuyers;
    private int lastSellers;

    MarketSnapshot (double price,
        double fairPrice, int lastBuyers, int lastSellers ) {
            this.price = price;
            this.fairPrice = fairPrice;
            this.lastBuyers = lastBuyers;
            this.lastSellers = lastSellers;
    }

    public double getPrice() {
        return price;
    }

    public double getFairPrice() {
        return fairPrice;
    }

    public int getLastBuyers() {
        return lastBuyers;
    }

    public int getLastSellers() {
        return lastSellers;
    }
}
