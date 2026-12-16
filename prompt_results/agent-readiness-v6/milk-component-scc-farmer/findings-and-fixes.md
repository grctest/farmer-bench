# Findings and fixes

## MC-01b (prior MC-01 residual) — Medium — Two milk-temperature authorities
- **Owner:** collect gate in `src/farmbench/tools/livestock/registry-livestock.ts` (bound herd `tankTempC`) vs sale gate `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` built on `#bulkTankObservation`/`#headWeightedTankTempC` (488/507).
- **Evidence (source-verified):** `bulkTankObservation` averages all dairy herds weighted by head; the collect path reads only the bound herd's `tankTempC`. With two herds the authorities can disagree.
- **Impact:** an agent can collect milk that the sale gate later dumps (or be blocked from collecting milk the sale gate would accept), so cold-chain decisions are unpredictable.
- **Fix:** make `headWeightedTankTempC` the single gate for both collect and sale (or make collect settle the bound herd's own lot temperature and sale price the same lot). Publish the basis in both readouts.
- **Positive regression:** two herds at 3 °C and 8 °C → collect refusal and sale dump share agree (same weighted temp).
- **Negative regression:** one herd → both paths identical to today.

## MC-02b (prior MC-02 residual) — Medium — Soft bulk-tank capacity gate
- **Owner:** `src/farmbench/tools/livestock/registry-livestock.ts:1552-1572`, `src/farmbench/engine/dairy-operations.ts#bulkTankOccupancyLitres` (550), `BULK_TANK_CAPACITY_L` (524).
- **Evidence (source-verified):** the check is `usedL > tank.milkCapacityL`, so exactly-full passes and the next collect overfills; the check lives only in the handler; `src/farmbench/engine/state/invariants-livestock.ts` has no milk-occupancy rule.
- **Fix:** compare `usedL + requiredL > capacity` (or `>=` for the collect's incremental volume), and add an invariant asserting unsold milk litres ≤ sum of tank capacities when a tank seam exists.
- **Positive regression:** a collect that would exceed capacity is refused with `TANK_FULL`.
- **Negative regression:** after selling, the same collect succeeds.

## Resolved / not reproduced (re-verified in current source)
- **MC-01:** the sale path no longer clamps `milkTankTempC`; `headWeightedTankTempC` is live through `bulkTankObservation`.
- **MC-02:** `workerSkillFactor(state, boundMilker)` is passed at `registry-livestock.ts:1740` into `milkComponentPricing`, clamped 0.5..1.25 at `dairy-operations.ts:1417-1428`.
