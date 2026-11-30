# Gate 10 — Repeatable and economical (corn)

A second corn season reaches a terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second-season plant/harvest/sale cycle uses the same published order schemas; `record_farm_plan amend:true` can re-baseline after a pivot. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan` |
| Registration/availability predicate | `resolveRunConfig` fixes ruleset/detail; `resolveLivestockDetail` rejects non-herd detail under `standard`, so a crops-only repeat cannot silently diverge. | `src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Handler | `orchestrateSeason` sorts attempts by runId, executes once with resume support; `runLifecycleDriver` repeats the season without harness faults. | `src/farmbench/season/orchestration.ts#orchestrateSeason`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears` |
| Engine mutation | Year rollover preserves field history/seedbank/stand; `continuousCornYieldFactor` and `refinedRotationQualityFactor` apply the prior-season legacy to the new stand. | `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` |
| Scheduler/Night caller | `CANONICAL_SYSTEM_ORDER` is fixed and `runTick` throws on a missing/extra system; night domain passes keep owner-only fields advancing in season two. | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | Golden replay and reference artifacts pin the second-year terminal state; replay is bit-stable across seeds 1–3 under `standard`. | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `docs/reference/scripted-year-baseline.json` |
| Observation/alert | `buildObservation` continues to publish deadlines and residual field history in year two. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Paid replant/spray/dry remain available in season two and still leave residual history. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | The same `effectiveGradeForLot`/`settledLotPriceCents` gates apply in season two; a carried lot is not regraded to a premium by rollover. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `scoreFarmRun` recomputes both seasons; `assertStateInvariants` runs on Night close; reference NAVs are checked against recomputed profit. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `scripts/check-reference-year.ts` |

Economics caveat (separate from technical support): the committed reference year is unprofitable on seeds 1 (−23,045,970), 2 (−27,508,202) and 3 (−16,597,981) cents; fixed-cost/yield calibration is externally sourced. Repeatability is source-supported; economic viability of a neglected-versus-recovered corn chain is not verifiable from source alone.

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
