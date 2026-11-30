# Gate 6 — Observable and actionable (honey bees)

The agent sees starvation, mites, queen failure, dearth, spray drift, taint and winter risk before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_apiary_quality`, `manage_bees action=inspect/forage/standing/grade/extraction_plan`, `get_herd_status` and `get_apiary_quality` are registered and schema-exported. | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`; `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | `get_apiary_quality` filters by `colonyId` and reads only persisted colonies; read-only name rule applies in `toolViewFor`. | `src/farmbench/tools/registry.ts#toolViewFor`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Handler | `apiaryQuality` derives grade via `honeyGradeFromHiveState`, standing via `buyerStanding`, readiness via `splitGate`, winter risk via `deriveWinterRisk`, water via `colonyWaterObservation`, forage via `forageIndex` and drift via `driftExposureForPlacement`. | `src/farmbench/tools/registry/foundation.ts#apiaryQuality`; `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState`, `#buyerStanding`, `#driftExposureForPlacement` |
| Engine mutation | `miteDynamics.treatmentWindowOpen` is computed from `miteLevel > 0.3` and withdrawal expiry; `honeyWithdrawalActive` compares persisted tick to clock. | `src/farmbench/tools/registry/foundation.ts#apiaryQuality` |
| Scheduler/Night caller | `buildObservation` and `buildObservationTail` merge `apiaryAlerts` after the Night apiary run. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-views.ts#buildObservationTail`; `src/farmbench/engine/bees.ts#apiaryAlerts` |
| Persisted state | Readouts come from `ColonyState`, `ApiaryState`, contracts and standing; no hidden mite/grade counter. | `src/farmbench/engine/bees.ts#ColonyState`, `#ApiaryState`; `src/farmbench/engine/apiary-quality.ts#buyerStanding` |
| Observation/alert | `get_apiary_quality` returns `enablingTool: 'manage_bees action=split'` only when ready; `apiaryAlerts` supplies action deadlines and affected ids. | `src/farmbench/tools/registry/foundation.ts#apiaryQuality`; `src/farmbench/engine/bees.ts#apiaryAlerts` |
| Recovery action | Observation points to feed, treat within withdrawal, requeen, split, reposition, `clean_storage` and harvest-after-withdrawal, each charged. | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed`, `#manageBeesTreat`, `#manageBeesCleanStorage` |
| Buyer/disposal gate | The same readout publishes grade, standing and withdrawal, so the agent knows whether honey will be refused before attempting sale. | `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `#buyerChannelGate`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` |
| Ledger/NAV settlement | `computeNav` publishes the grade adjustment; `POLLINATION_BOOKING_FEE_SHARE` explains booking-only settlement for undelivered contracts. | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` |

MISSING — `apiaryObservationProjection` at `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` has no live caller; `get_apiary_quality` computes its readout inline instead. Observation is still live, so this is helper drift, not an observability gap. Recorded as finding BE-02.

Verdict: Fully functional (projection-helper drift recorded as BE-02)
Evidence class: source-verified
