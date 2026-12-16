# Consequence audit 03 - chain reaction and cross-entity propagation

## Scope
How one local failure travels through shared people, equipment, water, soil, air, neighbours, storage and finance into a farm-wide loss. A hop counts only when a persisted field at the source is read by a live consumer at the target.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for next-season cascades). Runtime **not re-probed**; no probe authorized; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
The major coupling paths are real and persisted: herd disease and quarantine into the sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`), wet grain into bins/dryers/buyers (`src/farmbench/engine/drying.ts#effectiveGradeForLot`), machine breakdown into scheduler capacity (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`), water rights/burst pipes into irrigation (`src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`), spray drift into neighbour standing (`src/farmbench/engine/community.ts#recordDriftComplaint`), and storage/finance into NAV (`src/farmbench/engine/scoring.ts#computeNav`). One carrier is broken at herd replacement: the farm-level health episode keeps the retired herd id, so the confirmed-episode hop stops at the swap.

## Technical-support result
Sound in the sampled paths; no crash or unbounded cascade found.

## Economic result
Partially sound: the replacement-herd hop can avoid a quarantine settlement after the 14-day marker window.

## Coverage caveats
Sampled couplings only; no runtime replay.
