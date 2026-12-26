package MarketSimulator;

public class RationalTrader extends Trader {
    
    RationalTrader(double cash){
        super(cash);
    }

    @Override
    public Action decide(MarketSnapshot s) {
        double price = s.getPrice();
        double fairPrice = s.getFairPrice();

        if (price == fairPrice) return Action.HOLD;

        return (price < fairPrice) ? Action.BUY : Action.SELL;
    }
    
}
