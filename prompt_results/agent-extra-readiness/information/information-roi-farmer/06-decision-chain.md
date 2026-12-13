# Stage 6 - Decision chain

Verdict: **partial**. Two chains are real (scouting -> spray gate, subscription
-> advice -> sale/gate); the trial chain stops at the agent.

## What the stage promises

In the paid run, at least one purchase should change a work order, input rate or
lot choice versus the baseline.

## What the code does

- **Scouting -> spray work order**: paid or free scouting writes
  `field.scoutingHistory` with a treatment verdict
  (`src/farmbench/tools/registry/info-economy.ts:735-763`;
  `src/farmbench/tools/registry/field-work.ts:901-970`); the spray booking gate
  refuses without a fresh matching read and refuses when below the economic
  threshold (`src/farmbench/tools/registry/field-work-resistance.ts:120-215`).
  A spray order consumes product, cash and crop outcome.
- **Subscription/sensor -> advice -> settlement**: subscriptions tighten the
  advice fidelity and waive visit fees
  (`src/farmbench/tools/registry/info-advice.ts:445-568`); a fresh price signal
  moves `sell_spot` within 100 bps
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:697`,
  `src/farmbench/engine/market-advice.ts:526-536`), and weather signals feed
  the work-order gate (`src/farmbench/tools/registry-work-orders.ts:1181-1183`).
  A subscription can also pay for itself: market_news costs 24,000 and waives a
  50,000 analyst visit (`SUBSCRIPTION_CATALOG`,
  `src/farmbench/engine/info-subscriptions.ts:33-45`).
- **Sensor -> irrigation advice**: `sensorIrrigationAdvice` feeds
  `schedule_irrigation`
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:311-340`), but the
  exact moisture is already public (`get_fields`,
  `src/farmbench/tools/registry/observe.ts:394`), so the sensor does not change
  what the agent can know.
- **Trial -> seed choice**: the estimate is readable, but the settled decision
  has no engine consumer (stage 5).

## What works

- At least one paid path demonstrably gates a settled action (spray) and one
  paid path has a positive expected payback (subscription fee waiver).
- No purchase path is a pure no-op: each mutates state and changes a readable
  signal.

## What is missing

- The paid scouting visit is not the only way to reach the spray gate (IR-01).
- The trial decision stops at the agent (IR-02).

Runtime: **not re-probed**.
