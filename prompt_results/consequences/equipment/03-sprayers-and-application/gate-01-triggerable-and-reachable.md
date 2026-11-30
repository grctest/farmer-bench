# Gate 1 — Triggerable and reachable (sprayers and application)

Every omission, delay, contamination, drift, REI, failure and spill for both sprayers is reachable through public spray, configuration, hygiene, maintenance or Night paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Spray work-order creation plus field-work dispatch path | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/registry/field-work.ts` dispatch |
| Registration/availability | Label legality checked with buffer/REI context before application | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (committed-artifact) |
| Handler | Tank-mix incompatibility refused before mixing | `src/farmbench/engine/application-constraints.ts#tankMixIncompatible` (committed-artifact), `#firstTankMixConflict` (committed-artifact) |
| Engine mutation | Spray application settles efficacy, drift and residue per order | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `#applySprayWorkOrderCore` (local) |
| Scheduler/Night caller | Night fire/spill settlement plus calibration consequences | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#settleMachineSpills` (local) |
| Persisted state | Per-machine hygiene registration isolates residue state | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`, `#recordSprayResidue` |
| Observation/alert | Hygiene alerts surface residue/contamination per machine | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` (committed-artifact), `#hygieneFor` |
| Recovery action | Hygiene tool entries expose clean/rinsate/notify/inventory/dispose | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` |
| Buyer/disposal gate | Wrong tractor/attachment pairing refused with explicit code | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (`IMPLEMENT_INCOMPATIBLE`) |
| Ledger/NAV settlement | Spray effects post through ledger/scoring | `src/farmbench/engine/crop-completion.ts#applySprayWorkOrder` (completion caller), `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
