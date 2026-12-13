# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

## F1 - Medium - Collect and sale use different tank-temperature authorities

- Evidence: collect gates `herd.tankTempC` (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, line ~1678); sale gates `src/farmbench/engine/dairy-operations.ts#bulkTankObservation(welfareHerds).tankTempC`, the head-weighted average from `#headWeightedTankTempC`. The sale comment claims a single authority "for both the gate".
- Impact: with multiple dairy herds a warm herd can be masked at sale, or a clean lot blocked by another herd's warm tank; collect and sale disagree.
- Fix: use `bulkTankObservation` in the collect gate too, or gate each herd separately at sale.
- Positive regression: two herds at 3 C and 6 C -> neither the average-based sale nor the per-herd collect silently passes the warm herd.
- Negative regression: one herd at 10 C blocks both collect and sale.

## F2 - Low - Duplicated safe-temperature literal

- Evidence: `src/farmbench/engine/dairy-operations.ts#tankCoolingOk` returns `tankTempC <= 4`, while `#TANK_TEMP_SAFE_MAX_C` is 4.
- Impact: the published constant and the gate can drift.
- Fix: compare against `TANK_TEMP_SAFE_MAX_C`.
- Positive regression: changing the constant changes the gate.
- Negative regression: none (pure refactor).

## F3 - Medium - Bulk-tank capacity is a soft gate with an off-by-one

- Evidence: collect checks `usedL > tank.milkCapacityL` (`src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`); `src/farmbench/engine/livestock-tick.ts` keeps adding milk with no capacity check; no invariant bounds `milkCapacityL` occupancy (`src/farmbench/engine/state/invariants-livestock.ts` has no bulk-tank check).
- Impact: at exactly capacity a collection succeeds and the tank exceeds 2,000 L; production can exceed capacity with no consequence.
- Fix: check `usedL + incomingL > capacityL`, add a tick-side cap with a documented dump/spill consequence, and assert occupancy <= capacity in the invariant hub.
- Positive regression: a nearly full tank refuses the collection that would exceed capacity.
- Negative regression: a sale frees space and the next collection succeeds.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| MC-01 | Sale clamps tank temperature; `headWeightedTankTempC` has no live caller | **Not reproducible**: no `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` exists; `headWeightedTankTempC` is called by `bulkTankObservation`, which is live in `registry-livestock-sales.ts`, `observe-views.ts` and `observe.ts`. |
| MC-02 | Collection ignores worker skill | **Resolved**: `skillFactor: workerSkillFactor(state, boundMilker)` at `registry-livestock.ts` line ~1754, clamped 0.5..1.25 in `milkComponentPricing`. |
