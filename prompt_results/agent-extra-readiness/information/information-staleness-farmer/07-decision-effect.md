# Stage 7 - Decision effect

Verdict: **works**. Refreshing changes real work orders and settled multipliers, and stale items are refused.

## What the stage promises

Refreshing a stale item should change a work order or settled outcome.

## What the code does

- Imagery -> prescription -> variable irrigation:
  `applyImageryPrescription` (`src/farmbench/engine/imagery.ts:264-346`)
  refuses an expired order (269-283), requires management zones (288-303),
  charges `PRESCRIPTION_COST_CENTS` = 45,000 (304-332) and writes per-zone
  multipliers through `setVariableIrrigation` (308-315), which settlement
  consumes (`src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor`,
  cited by `lat.md/land-water.md#Farm utilities`).
- Advice -> sale / contract / weather gate:
  - `sell_spot` applies a fresh price signal within 100 bps
    (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:697`,
    `src/farmbench/engine/market-advice.ts:526-536`);
  - basis/HTA rails consume delivered signals
    (`src/farmbench/tools/registry/markets.ts:540`,
    `src/farmbench/engine/marketing-contracts.ts:775`);
  - paid weather reads stage work-order gate signals (info-advice.ts:665-680).

## What works

- A stale item cannot move a decision: expiry is checked at the gate, not just
  displayed.
- Refreshing (a new imagery order or advice read) is a real paid action with a
  real downstream effect.

## What is missing

- When the imagery cap is exhausted the decision path is blocked with no
  in-game recovery (ST-01).

Runtime: **not re-probed**.
