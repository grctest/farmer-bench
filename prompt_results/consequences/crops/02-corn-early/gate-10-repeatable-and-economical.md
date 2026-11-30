# Gate 10 — Repeatable and economical (corn_early)

A second hybrid season reaches a terminal state without harness faults, guard paths fail safely, and technical support is separated from the frost-escape economics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second-season hybrid plant/harvest/IP-sale cycle uses the same published schemas; `record_farm_plan amend:true` re-baselines after a pivot. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan` |
| Registration/availability predicate | `resolveRunConfig` fixes `standard`; `resolveLivestockDetail` rejects non-herd detail; `realism_v1` is opt-in so frost-pocket truth cannot leak into a `standard` repeat. | `src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Handler | `orchestrateSeason` executes each attempt once with resume; `runScriptedFarmYears` demonstrates a multi-year driver. | `src/farmbench/season/orchestration.ts#orchestrateSeason`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears` |
| Engine mutation | Year two keeps hybrid identity/history; `continuousCornYieldFactor` and `refinedRotationQualityFactor` carry the hybrid legacy, but `calibratedPlantingCropForCrop` still applies the corn curve. | `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop` |
| Scheduler/Night caller | `CANONICAL_SYSTEM_ORDER` fixed; `runTick` throws on a missing/extra system; `runNightDomainPasses` keeps owner-only fields advancing. | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | Golden replay/reference artifacts pin terminal state; `F-001` hybrid history survives into year two. | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `docs/reference/scripted-year-baseline.json` |
| Observation/alert | `buildObservation` continues to publish residual pressure and deadlines in year two. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Paid replant/spray/dry remain available; the wet-clock alias gap persists into year two. | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Buyer/disposal gate | Same `effectiveGradeForLot`/`settledLotPriceCents`/IP gates apply; rollover cannot regrade a wet hybrid lot to premium. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Ledger/NAV settlement | `scoreFarmRun` recomputes both seasons; reference flags checked bidirectionally against recomputed profit. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `scripts/check-reference-year.ts` |

Economics caveat (separate from technical support): the frost escape is a calendar fact (Sep 5–Oct 15 versus corn's Sep 20–Nov 10) and the seed is 4% cheaper (9,408 vs 9,800¢/ac), but the 195 bu/ac ceiling and 0.55 disease resistance are a real trade-off. Whether that trade-off pays under a `realism_v1` frost pocket requires a runtime counterfactual not executed here; the reference year is unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) and fixed-cost/yield calibration is externally sourced.

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
