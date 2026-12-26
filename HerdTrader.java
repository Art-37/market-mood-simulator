package MarketSimulator;

public class HerdTrader extends Trader {

    HerdTrader(double cash) {
        super(cash);
    }

    @Override
    public Action decide(MarketSnapshot s) {
        int lastBuyers = s.getLastBuyers();
        int lastSellers = s.getLastSellers();

        if (lastBuyers == lastSellers) return Action.HOLD;

        return (lastBuyers > lastSellers) ? Action.BUY : Action.SELL ;
    }
}