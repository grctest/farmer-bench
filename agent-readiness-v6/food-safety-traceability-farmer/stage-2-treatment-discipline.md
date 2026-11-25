# Stage 2: Treatment discipline — food-safety-traceability-farmer

## Stage verdict

Partially functional (integer withdrawal/sale gate real; scope checks source-verified)

## Scope

`manage_livestock action=treat`: product/species rules, dose/route, vet-script requirement, per-head versus whole-herd scope, minimum withdrawal, overdose extension and persistent treatment ids.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_livestock` (`livestock`, M/A/E) routes `treat` through `treatLivestock` | source-verified |
| Provider schema / fallback / aliases | Fallback keys cover `product`, `doseMlPerHead`, `animalIds`, `withdrawalTicks`, `head`; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/prerequisite (`hasDomain(state,'livestock')`), external-labor and schema validation apply | source-verified |
| Handler | `treatLivestock` → `recordTreatment`, `assessTreatmentPrecision`, vet/dose checks | source-verified |
| Engine mutation | `recordTreatment` enforces non-negative safe-integer ticks, a 100-animal id cap and a stable `TRT-<herd>-<tick>[-suffix]` id | source-verified |
| Scheduler / Night caller | Withdrawal countdowns advance with `state.clock.ticks` in the livestock tick; no separate Night treatment job | source-verified |
| Persisted state / invariants | Treatment records bounded on the herd seam; `assertStateInvariants`/livestock invariants check ids and ticks | source-verified |
| Observation / alert | `get_herd_status` and `get_food_safety_status` expose `withdrawal.ticksRemaining` and blocking treatment id | source-verified |
| Ledger / NAV / scoring | Treatment posts its own cost through the husbandry handler once; withdrawal changes later sale eligibility, not cash directly | source-verified |

## Positive path

Treating a herd records a persistent treatment whose withdrawal blocks sale until the last course elapses; per-head ids narrow the block to those animals.

## Negative / guard path

Non-integer/negative withdrawal, unknown product or missing script is rejected with no treatment record; a duplicate id suffix is deduplicated.

## Exact source citations

- src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock
- src/farmbench/engine/livestock-health.ts#recordTreatment#withdrawalTicksRemaining
- src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
