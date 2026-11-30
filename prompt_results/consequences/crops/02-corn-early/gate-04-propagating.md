# Gate 4 — Propagating (corn_early)

Hybrid failure reaches neighbouring corn, shared capacity, bins, the `ip_corn` buyer and liabilities through real callers; aliases must not erase the propagation path.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A hybrid plant/spray order consumes the same shared planter, sprayer, operator and bin resources; specialty-contract tools expose `ip_corn` identity documents. | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` |
| Registration/availability predicate | Capacity derives from fleet/payroll via `capacityResourcesForState`; specialty buyer gate visible only when a contract exists. | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `applyCropWorkOrderCompletion` writes hybrid field state; `applySprayWorkOrder` and `applyFieldOperationCompletion` write shared field effects. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` |
| Engine mutation | `pests.ts` groups include `corn_early` alongside `corn` for `advancePestPressure`/`diseaseInfectionPressure`, so disease pressure is shared; `continuousCornYieldFactor` and `rotationPathogenPressure` reach the next hybrid or corn crop. | `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/yield.ts#continuousCornYieldFactor`, `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | Night agronomy advances both crop ids' pressure; specialty settlement reads identity documents at delivery. | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Persisted state | Shared pressure, seedbank, machine condition, bin lots and `ip_corn` contract/document records persist. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Observation/alert | `pestObservationAlerts` and `noticeEnablingTool` surface neighbour/disease and identity-document deadlines. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Corrective spray, rotation away from corn, and identity cleanout logs are paid actions changing shared state. | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` |
| Buyer/disposal gate | `ip_corn` requires approved seed SKU, isolation, cleanout and an off-type sample inside `OFF_TYPE_TOLERANCE_PCT` 0.02; `isApprovedSeedSku` normalizes `seed-corn_early → seed-corn`. | `src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` |
| Ledger/NAV settlement | Premium/failed IP settlement posts through `identityPreservedSettlementCents`; shared-machine and complaint costs post once. | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Gaps: `MISSING — runtime confirmation that a hybrid off-type lot is actually rejected by [[src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates]] after [[src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku]] normalizes the early SKU to seed-corn` (both gates are source-verified; the combined behaviour is not probed). `MISSING — distinct hybrid continuous-corn accounting`: `continuousCornYieldFactor` is keyed on `corn` seasons and the hybrid's contribution to that count is not separately verified in this source-only audit.

Verdict: Partially functional
Evidence class: source-verified
