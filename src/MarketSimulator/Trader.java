package MarketSimulator;
public abstract class Trader {
    private double cash;
    private int shares = 20;

    Trader (double cash) {
        this.cash = cash;
    }

    public abstract Action decide(MarketSnapshot s);

    public boolean buy(double price){
        if (cash >= price) {
            cash -= price;
            shares++;
            return true;
        }
        return false;
    }

    public boolean sell(double price) {
        if (shares > 0) {
            shares--;
            cash += price;
            return true;
        }
        return false;
    }

    public double getNetWorth(double price) {
        return cash + (shares * price) ;
    }

    protected int getShares() {
        return shares;
    }
}
