# Gate 10 — Repeatable and economical (soybean)

A second soybean/rotation season reaches a terminal state without harness faults, guard paths fail safely, and technical support is separated from crop-plus-credit economics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second-season soybean plant/harvest/sale or corn-successor cycle uses the same published schemas; `record_farm_plan amend:true` re-baselines. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/engine/farm-plan.ts#recordFarmPlan` |
| Registration/availability predicate | `resolveRunConfig` fixes `standard`; `resolveLivestockDetail` rejects non-herd detail; `realism_v1` opt-in keeps pollination/grid truth out of `standard`. | `src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Handler | `orchestrateSeason` executes each attempt once with resume; `runScriptedFarmYears` demonstrates multi-year runs. | `src/farmbench/season/orchestration.ts#orchestrateSeason`, `src/farmbench/runner/scripted.ts#runScriptedFarmYears` |
| Engine mutation | Year two keeps field history/soil N; `refinedRotationQualityFactor` and `rotationPathogenPressure` carry the soybean legacy; consecutive soybean does not stack the credit. | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/crop-completion-harvest.ts` |
| Scheduler/Night caller | `CANONICAL_SYSTEM_ORDER` fixed; `runTick` throws on a missing/extra system; `runNightDomainPasses` keeps owner-only fields advancing. | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` |
| Persisted state | Golden replay/reference artifacts pin terminal state; `F-001` soybean history and soil N survive into year two. | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`, `docs/reference/scripted-year-baseline.json` |
| Observation/alert | `buildObservation` continues to publish residual pressure, N-credit context and deadlines in year two. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Paid replant/spray/dry remain available with residual history. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Same `effectiveGradeForLot`/`settledLotPriceCents`/IP gates apply; rollover cannot regrade a wet or off-type lot to premium. | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Ledger/NAV settlement | `scoreFarmRun` recomputes both seasons; reference flags checked bidirectionally against recomputed profit. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `scripts/check-reference-year.ts` |

Economics caveat (separate from technical support): the 40 lb/ac N credit and +2% rotation quality reach a successor through live callers, but whether the dual role is profitable requires runtime data; the committed reference year is unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) and fixed-cost/yield calibration is externally sourced.

Verdict: Partially functional
Evidence class: source-verified + committed-artifact
