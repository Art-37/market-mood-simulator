package MarketSimulator;

public class Main {
    private static final int TRADER_PER_TYPE = 20;
    private static final int STARTING_CASH = 5000;
    public static void main(String args[]) {

        Market market = new Market();

        for (int i = 1; i <= TRADER_PER_TYPE; i++) {
            market.addTrader(new RandomTrader(STARTING_CASH));
            market.addTrader(new HerdTrader(STARTING_CASH));
            market.addTrader(new RationalTrader(STARTING_CASH));
            market.addTrader(new LossAverseTrader(STARTING_CASH));
            market.addTrader(new ContrarianTrader(STARTING_CASH));
            market.addTrader(new OverConfidentTrader(STARTING_CASH));
            market.addTrader(new PanicTrader(STARTING_CASH));
        }

        market.runSimulation(30);

        market.marketResult();
    }

}
