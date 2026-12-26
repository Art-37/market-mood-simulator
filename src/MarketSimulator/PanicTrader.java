package MarketSimulator;

public class PanicTrader extends Trader {
    private double soldPrice;

    PanicTrader(double cash) {
        super(cash);
        soldPrice = 150;
    }

    @Override
    public boolean sell(double price){
        boolean sold = super.sell(price);
        if (sold) {
            soldPrice = price;
        }
        return sold;
    }

    @Override
    public Action decide(MarketSnapshot s) {
        if (getShares() == 0) return Action.BUY;

        if (s.getPrice() < soldPrice) return Action.SELL;

        return Action.HOLD;
    }
}
