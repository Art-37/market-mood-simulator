package MarketSimulator;

public class OverConfidentTrader extends Trader{
    private static final int MARGIN = 5;
    private int winStreak = 0;
    private double buyPrice;

    OverConfidentTrader(double cash) {
        super(cash);
        buyPrice = 150;
    }

    @Override
    public boolean sell(double price){
        boolean sold = super.sell(price);
        if (sold) {
            if (price > buyPrice) winStreak++;
            else if (price < buyPrice) winStreak = 0;
        }
        return sold;
    }

    @Override
    public boolean buy(double price) {
        boolean bought = false; 
        int noOfAttempts = Math.min(5,1 + winStreak);
        for(int i = 0 ; i < noOfAttempts ; i++) {
            if(super.buy(price)) {
                buyPrice = price;
                bought = true;
            }
        }
        return bought;
    }

    @Override
    public Action decide(MarketSnapshot s) {
        if (getShares() == 0) return Action.BUY;

        if ((s.getPrice() > (buyPrice * (100 + MARGIN) / 100))
            ||(s.getPrice() < (buyPrice * (100 - MARGIN) / 100))) {
                return Action.SELL;
        }

        return Action.BUY;
    }

    
}
