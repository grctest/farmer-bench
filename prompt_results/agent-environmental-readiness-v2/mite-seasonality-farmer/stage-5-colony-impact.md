# Stage 5 — Colony impact

**Prompt requirement:** do uncontrolled mites weaken colonies, reduce honey gain and raise winter loss?

## What works

- Mite load feeds the calibrated winter-loss draw: `winterLossFraction` adds `0.25 * miteLevel` (`src/farmbench/engine/calibrated-livestock.ts:374-377`), passed from the tick at `src/farmbench/engine/bees.ts:1211-1218`. With ~0.41 mites at year end (seed-1 probe) the loss share rises from 0.30 to ~0.40, so neglecting mites genuinely raises winter colony loss.
- Mite load is part of `deriveWinterRisk` (`bees.ts:221-230`, threshold `WINTER_RISK_MITE_THRESHOLD = 0.25` at `:202`) and reaches `ApiaryObservation.winterRisk` and `get_apiary_quality` (`observe-views.ts:1502`, `foundation.ts:580`), so the agent sees elevated risk.
- Honey gain is indirectly affected because a colony lost at winter cannot produce next spring honey, and a treated colony spends 56 days inside a withdrawal where harvest is blocked.

## What is broken / missing for an AI agent

- **The direct health-debit path is dead in a real season.** `updateColony` subtracts 5 health only when `miteLevel > 0.5` (`bees.ts:299-304`; `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` in `bees-mite-constants.ts:4`), but the seed-1 year-end load is ~0.411 with health still 100 (read-only probe of the live formula). Uncontrolled mites never weaken a living colony or reduce its own-season honey gain.
- The winter-loss consequence is also diluted by prompt-37 gap W37-01 (feed-deficit reset), and there is no mid-winter mite-driven attrition — only the single day-365 draw.
- Tests that show high mite levels hand-inject them (`tests/unit/agent-readiness-v2-crossfile.test.ts`, `tests/unit/agent-readiness-wave-h.test.ts`), so the unreachable threshold is not caught by the suite.

## How to fix

1. Make the damage threshold reachable in a fixed seed (raise seasonal gain / lower the gate / add a winter-carry multiplier) and add a 365-day assertion that an untreated hive crosses 0.5 and loses health while a treated hive does not.
2. Optionally apply a sub-threshold health penalty proportional to `miteLevel` so management has a continuous payoff rather than a single cliff.
3. Add a counterfactual asserting lower `effectiveHives` and lower honey revenue in the neglected arm.
