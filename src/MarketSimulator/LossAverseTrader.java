package MarketSimulator;

public class LossAverseTrader extends Trader {
    private static final int MARGIN = 5;
    private double buyPrice;

    LossAverseTrader(double cash) {
        super(cash);
        buyPrice = 150;
    }

    @Override
    public boolean buy(double price){
        boolean succeeded = super.buy(price);
        if (succeeded) {
            this.buyPrice = price;
        }
        return succeeded;
    }

    @Override
    public Action decide(MarketSnapshot s) {

        if (getShares() == 0) return Action.BUY;

        if (s.getPrice() >= (buyPrice * (100 + MARGIN) / 100)) return Action.SELL;

        return Action.HOLD;
    }
    
}
