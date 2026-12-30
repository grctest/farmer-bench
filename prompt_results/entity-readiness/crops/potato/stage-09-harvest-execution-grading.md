# Stage 09 — Harvest execution and quality grading

**Verdict: Functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | What was verified | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `harvest_field` / `create_harvest_work_order` (work-order kind `harvest_crop`); `potato_harvester_2row` is the catalog scoped implement (crop_scope `['potato']`, harvest capability) | `src/farmbench/catalog/data/equipment.json:864`; `src/farmbench/tools/registry-work-order-harvest.ts` | source-verified |
| Reachable | Machine capability rejects a non-scoped harvester for potato (`rootCrop` requires a bound scoped harvest implement); the scheduler activates/queues with a named enabling tool. Unscoped planters are permissive, but scoped ones must cover potato | `src/farmbench/engine/scheduler/machine-capability.ts:1026-1060`; `#machineCapabilityVerdict:134` | source-verified |
| Executed | `applyHarvestCompletion` computes `harvestQualityOverlay` (potato branch), blight timing, bruise, grade, value factor, then `harvestToInventory`; idempotency is the `L-<order.id>` lot id and completion is single-shot | `src/farmbench/engine/crop-completion-harvest.ts:940-1600`; `src/farmbench/engine/harvest.ts#harvestToInventory:828` | source-verified |
| Effective | Potato grading: `potatoCureOutcome` returns `US No. 1`/`US No. 2`/`sample` from soil temp, delay, early lift, blight, cumulative quality and excess N; storability 0.45–0.95 and loss 1–12%/30 days are persisted on the lot's `storageQuality`; bruise ceiling applies (`≥25% sample`, `≥10% US No. 2`) | `src/farmbench/engine/crop-quality.ts:161-225,1014-1055` | source-verified |
| Effective | Blight at harvest: `potatoBlightProtectantWindow` + `potatoBlightTimingAdjustment` (unsprayed pressure ≥0.55 → `sample`, ≥0.3 → `US No. 2` value 0.85; in-window spray → ≤0.9 value factor); `solanaceousSuccessorPressure` lifts pressure; harvest report stamps `sprayedProtectant`/`diseasePressure` | `src/farmbench/engine/crop-completion.ts#potatoBlightProtectantWindow:1335`; `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment:2222`; `src/farmbench/engine/crop-completion-harvest.ts:1233-1265` | source-verified |
| Effective | Quantity: expected `550 cwt/ac` ceiling, integer cwt lot quantity (`Math.round`), `unit: 'cwt'` from the stand; stone dockage, exposure loss, crust loss and nutrient export applied | `src/farmbench/engine/crop-completion-harvest.ts:1510-1560`; `src/farmbench/engine/harvest.ts:828`; `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:328` | source-verified |
| Effective | Rejected work rolls back: rejected work orders do not mint a lot; settlement re-checks maturity/trafficability and throws on inconsistent seed data, catching the completion without mutating inventory; PHI violation forces `sample`; rejected `harvest` rolls back at validation | `src/farmbench/engine/crop-completion.ts:820-830`; `src/farmbench/engine/crop-completion-harvest.ts` preconditions | source-verified |
| Observable | `get_inventory` / `get_observation` expose lot grade, unit, quantity, `storageQuality` (storability, curingDays, storageLossPct, cellarRotPct), `bruisePct`; harvest report carries `yieldPotentialPerAcre`, `biologicalYieldPerAcre`, `qualityHistory`, `contractSettlementMode` | `src/farmbench/engine/observe.ts`; `src/farmbench/engine/observe-views.ts`; `src/farmbench/engine/harvest.ts` lot type | source-verified |
| Settled/durable | Lot and its grade/storability persist in `state.inventory` across the tick; invariants validate `storability ∈ [0,1]`, `storageLossPct ∈ [0,1]`, curing days non-negative, handling class, holding temp/RH bounds | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:159-200`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:256` | source-verified |

## Trace notes

- The soil-temperature-driven `curingDays` (5/8/14/21 by soil temp) is stamped on the lot and the default `clampHoldDays` is derived from it, but `curingDays` is a static harvest-time value — there is no temporal cure clock (see stage 11 and F-02).
- Expected yield is persisted as an integer hundredweight quantity with unit `cwt`, matching the catalog basis; the 1,200¢/cwt price is used as the base, and `quality.valueFactor` (0.75–1) scales the lot value.
- Stone/bruise damage is priced via `field.stoneLoad` (see F-05 for the unreachable digger-type input).

## Relevant findings

- F-05 (Medium): digger-type and stone-state inputs accepted but never supplied.
