package MarketSimulator;
public class Stock {

    private String name;
    private double price;
    private double fairPrice;

    Stock (String name, double price, double fairPrice) {
        this.name = name;
        this.price = price;
        this.fairPrice = fairPrice;
    }

    public String getName(){
        return name;
    }

    public double getPrice() {
        return price;
    }

    public double getFairPrice(){
        return fairPrice;
    }

    public void updatePrice(int buyers, int sellers, int totalTrader) {
        if (totalTrader == 0) {
            return ;
        }

        double changePercent = 7.0 * (buyers - sellers) / totalTrader;
        price = price + (price * changePercent / 100);
    }
    
}
