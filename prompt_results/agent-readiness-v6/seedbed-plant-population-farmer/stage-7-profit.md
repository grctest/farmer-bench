# Stage 7 - Profit

Goal: reconcile seed, machine/operator time, fuel/wear, establishment loss, replant, yield and NAV; repeat a planting-to-stand cycle and cross a year boundary. Technical support and economic viability are reported separately.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, no seed-level profit claimed.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Result | Class |
|---|---|---|---|
| Seed purchase | `order_input` -> prepaid/cash (`src/farmbench/engine/input-market.ts:930-1017`) | cash out, inventory in on delivery | source-verified |
| Seed charge | scheduler bind -> seed expense (`src/farmbench/engine/scheduler/index.ts#runScheduler`) | inventory or cash credit, `seed` debit | source-verified |
| Machine time | work-order dispatch posts fuel and wear (`scheduler/index.ts#createSchedulerSystem`) | operating cost | source-verified |
| Establishment loss | `plantingSeedbedFactor`, population factor, frost gate (`crop-completion.ts:1009-1047`) | lower yield potential | source-verified |
| Replant | a second `plant_field replant:true` order | additional seed and machine cost, replacement stand | source-verified |
| Yield | `src/farmbench/engine/yield.ts#yieldPotential`, `#harvestedYield` | harvested quantity | source-verified |
| NAV | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` | stand and cash marks | source-verified |
| Year boundary | absolute-day arithmetic (`src/farmbench/core/calendar.ts#absoluteRunDay`); stands carry planting year | survives rollover | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | stand, inventory and cash shapes validated | source-verified |

## Repeat cycle

Plant -> establish -> harvest/fail -> replant or next crop is structurally repeatable; work orders retire and fields are reusable. No runtime evidence proves a second cycle completes without a harness fault; that is **not re-probed**.

## Economic viability

Source-derived: seed cost (catalog rate × acres × variety premium), machine fuel/wear, establishment losses (downforce floor 0.85, population cap, frost gate), replant duplication, then yield × grade × market. Whether an even stand pays on seed `1` is **not established** and requires an authorized fixed-seed run.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
