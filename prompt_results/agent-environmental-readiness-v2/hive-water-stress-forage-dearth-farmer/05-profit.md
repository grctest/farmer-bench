# Stage 5 - Profit

Does a fixed-seed hot dry period show a real honey and colony-health loss versus a watered
counterfactual?

**Verdict: REAL HONEY LOSS REACHABLE; HEALTH LOSS WEAK; NO PRE-BUILT COUNTERFACTUAL.**

## Mechanism

On the same seed and day, a colony with no water draws nothing, gets
`nectarFactor = 0.5` (`src/farmbench/engine/bees.ts`, lines 129-139), and therefore adds
half the honey kilograms that a watered colony adds (`updateColony`, lines 436-441). Honey
kilograms are valued in NAV (`src/farmbench/engine/scoring.ts`, lines 839-876) and graded
by `honeyGradeFromHiveState` (`src/farmbench/engine/apiary-quality.ts`, lines 691-709).
The health leg is mostly cancelled by the +1/tick recovery (HWS-01), and grade only reacts
below 70 health (health penalty line 702), so the measurable profit loss is the honey
kilogram leg, about half the seasonal nectar gain while dry.

Water cost is 2 cents/L with a 300 L cap; at 4 L/day a full tank lasts 75 days for 600
cents. Whether watering pays depends on the honey price per kilogram and the nectar flow,
which is exactly the tradeoff the agent should be able to measure.

## Why it is not pre-built

The harness has no apiary water lens and no arm that fixes a hot-dry period. Because
watering is an agent action, a replay of the same seed with and without `manage_bees
action=water` is a legitimate counterfactual, but it must be driven manually; there is no
report that pairs the two arms or publishes the delta. This is HWS-06.

## Caveats

- The exact honey kilogram and cash delta depends on colony size, bloom, placement and
  market day and is **not re-probed**.
- Because demand is flat (HWS-04), a "hot dry period" does not itself raise water draw;
  the loss comes from the dearth nectar multiplier and the empty reserve, not from
  heat-driven thirst.
- `updateColony` recovers health every tick, so a colony can stay near full health while
  dehydrated, which understates the welfare signal in the profit readout.

## References

- `lat.md/enterprise-economics.md#Apiary quality` (honey grade and value).
- `lat.md/scoring.md`.
