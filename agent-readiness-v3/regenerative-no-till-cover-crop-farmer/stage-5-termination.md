# Stage 5 — Termination

"Does `terminate_intercrop` bank the nitrogen credit and residue, is the cover mature enough, and is a till order on a no-till field refused with a useful reason?"

## Intended behavior

`lat.md/crops.md#Intercropping and polyculture` says `terminateIntercrop` banks the catalog per-cover N credit and residue (including on zoned fields), and `intercropFactor` is exactly 1 without an active companion. `lat.md/crops.md#Tillage strategy and field plans` says "a `till` order on a no-till field is refused." `lat.md/nutrient-herd-detail.md#Recommendations` holds cereal-rye immobilization guidance intended to reconcile with cover termination.

## What works now (verified, seed 1)

- `terminate_intercrop` is exposed (`src/farmbench/tools/registry/intercropping.ts:72-89`) and performs a real state mutation: it banks the **published per-species** credit via `applyNutrients` and returns 60% of forage as residue (`src/farmbench/engine/intercropping.ts:235-284`). Probe: after 41 days, termination moved nitrate from 36.96 to 91.96 kg/ha (+55, exactly clover's `nitrogenCreditKgHa`) and set `residueKgHa: 1440` (2,400 x 0.6), with `terminatedYearIndex/terminatedDay` stamped. This closes v1 RN-6.
- A **30-day maturity gate** is enforced: `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` and `terminateIntercrop` returns `PRECONDITION_FAILED` when `age < 30` (`src/farmbench/engine/intercropping.ts:50-51,250-256`). Probe: termination on planting day and on the next day both returned `PRECONDITION_FAILED`; termination on day 32 succeeded. This closes v2 RN-16 (early-termination exploit), so the agent cannot skip the 60-day competition window (`intercropFactor`, `:286-300`).
- Zoned cover termination also banks soil N through `zonedCoverTerminationNitrogenKgHa` / `applyCoverTerminationNitrogen` (`src/farmbench/engine/crop-operations.ts:803-887`), closing v1 RN-12.
- `intercropFactor` returns 1 for a terminated/absent companion so the competition penalty stops at termination (`src/farmbench/engine/intercropping.ts:286-300`).

## What is broken / missing now

- **RN-7 residual (High for this prompt's explicit check):** the `till` refusal is tool-layer only and incomplete. Probe via `start_work_order`:
  - `no_till` field -> `TILLAGE_SYSTEM_CONFLICT`, `data: { fieldId, tillageSystem: 'no_till' }` — refused, but **no human-readable `reason` field**.
  - `strip_till` field -> `OK`, a till work order was created (`WO-001`, status `proposed`) — **not refused**. Since this persona explicitly uses strip-till too, that is a real gap.
  - Code: `src/farmbench/tools/registry-work-orders.ts:184-190`. `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:888`) has no engine-level recheck, so a work order injected below the tool layer bypasses the refusal.
- **RNV-1 (Medium, NEW):** after a *successful* termination the agent is still told to terminate. Probe: after `terminate_intercrop` succeeded on day 32, `get_observation` still contained `field:F-001:cover_ready` ("Cover crop clover is standing on F-001; terminate to bank nitrogen", `requires: 'terminate_intercrop'`). Root cause: `enterpriseAlerts` checks only `field.intercrop === undefined` (`src/farmbench/engine/observe.ts:1878-1887`), not `terminatedYearIndex`. The `intercropAlerts` path correctly filters terminated covers (`src/farmbench/engine/intercropping.ts:302-320`, spread at `observe.ts:919`), so the two signals disagree. The `terminate_intercrop` profit lever has the same condition (`src/farmbench/engine/profit-opportunities.ts:322-323`). Calling the advised action returns `PRECONDITION_FAILED`.
- Whole-field `terminate_cover` work orders (a different seam from `terminate_intercrop`, on a `cover_mix` crop stand) still use the flat 3%-of-biomass `coverCropNitrogenCredit(biomassKgHa)` (`src/farmbench/engine/crop-operations.ts:868-870`; `src/farmbench/engine/soil.ts:696-701`) rather than the published per-species credit. Out of this persona's chosen path, but an agent using `start_work_order {operation:'terminate_cover'}` would get a differently priced credit.

## Exact fixes

1. Add the engine-level till refusal in `applyFieldOperationCompletion` and extend the tool-layer predicate beyond `no_till`, with a `reason` string (see stage 2 fixes 1-2).
2. Fix the stale alert at `src/farmbench/engine/observe.ts:1878-1887`: filter `field.intercrop.terminatedYearIndex === undefined` (mirror `intercropAlerts`), and make the message reflect maturity (only show when `age >= 30`). Apply the same guard to `src/farmbench/engine/profit-opportunities.ts:322-323`.
3. Unify the two cover-termination N paths: extract a shared helper that reads the species credit, and call it from both `terminateIntercrop` and `applyCoverTermination` (reconciling with `cerealRyeImmobilizationPenaltyLbAc` in `src/farmbench/engine/nutrient-recommendations.ts`).
4. Add a regression test: plant clover, advance 32 days, terminate, then assert no `cover_ready` alert and no `terminate_intercrop` profit lever remain, and that a second termination returns `PRECONDITION_FAILED`.
