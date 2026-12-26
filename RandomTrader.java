package MarketSimulator;
import java.util.Random;

public class RandomTrader extends Trader {

    private final Random random = new Random();

    RandomTrader(double cash) {
        super(cash);
    }

    @Override
    public Action decide(MarketSnapshot s) {
        Action[] actions = Action.values();
        Action randomAction = actions[random.nextInt(actions.length)];

        return randomAction;
    }
    
}
