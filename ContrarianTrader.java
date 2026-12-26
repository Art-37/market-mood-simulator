package MarketSimulator;

public class ContrarianTrader extends Trader {

    ContrarianTrader(double cash) {
        super(cash);
    }

    @Override
    public Action decide(MarketSnapshot s) {
        int lastBuyers = s.getLastBuyers();
        int lastSellers = s.getLastSellers();

        if (lastBuyers == lastSellers) return Action.HOLD;

        return (lastBuyers > lastSellers) ? Action.SELL : Action.BUY;
    }
    
}
