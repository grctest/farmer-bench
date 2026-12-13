# Stage 4 - Standstill and quarantine

Do `manage_livestock action=report_disease`/`reportable_disease`/`disease_order`, `standstill_status` and the Night disease clock block movement and sales, reject non-destructively, and recover observably?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Report | `manage_livestock action=report_disease` (aliases) | `orderStandstill(herd, {pathogen, standstillDays, severity})`: calibrated reportable pathogens are state-owned and cannot be shortened; non-reportable notifiable keep caller defaults; caller `standstillDays` echoed as ignored for reportable | `herd.disease {pathogen, severity, daysRemaining, quarantined}` | notice | `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | source-verified |
| Clock | Night disease pass | `daysRemaining` decrements; quarantine ages out | - | `standstillStatus` | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | source-verified |
| Status | `manage_livestock action=standstill_status` | `standstillStatus(herd)` | - | `{active, pathogen, daysRemaining, reportable, movementBlocked}` | - | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` | source-verified |
| Movement block | movement permit, all sales | quarantine blocks; only the HPAI `unreported` path can commit, and it is priced | - | `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK` | - | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Duration | - | `REPORTABLE_STANDSTILL_DAYS` = 30 | - | - | - | `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` | source-verified |
| Recovery | - | standstill expires by the clock; treatment/depopulation paths in other tools | - | status returns inactive | - | `#standstillStatus` | source-verified |

## Assessment

Orders block movement and sales through the shared checks, the caller cannot shorten a calibrated reportable standstill, and the status read exposes the clock. `unreported:true` is handled as a priced violation (fine + exposure), not a legal bypass. No finding at this stage.
