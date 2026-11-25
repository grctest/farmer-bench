# Stage 4 — Standstill and quarantine

## Stage verdict

Partially functional. Disease reporting, standstill status and the Night disease clock are wired; orders block movement and sales with specific non-destructive codes, and `unreported:true` is a priced violation path rather than a legal bypass (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=report_disease`/`reportable_disease`/`disease_order`, `standstill_status` and the Night disease clock: orders block movement/sales, rejection is non-destructive and recovery is observable.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Action aliases at `src/farmbench/tools/livestock/registry-livestock-followups.ts:1043-1047`, phase `M/A/E` (`manage_livestock`). | source-verified |
| Provider schema / fallback / aliases | Fallback admits `pathogen`, `severity`, `standstillDays`, `indemnityRate`, `unreported`, `herdId`; aliases mirror snake_case. | source-verified |
| Dispatcher validation | `validateToolArgs`; invalid pathogen/severity returns `VALIDATION_ERROR`. | source-verified |
| Handler | `reportDiseaseFollowup` writes `herd.disease` with quarantine/standstill; `standstillFollowup` reports `standstillStatus`. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `#orderStandstill`, `#standstillStatus`; `src/farmbench/engine/livestock-disease.ts#herdQuarantined`, `#advanceHerdDisease`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` standstill branch (:140-187). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances disease clocks nightly (`advancePredationNight` also writes exposure). | source-verified |
| Persisted state / invariants | `herd.disease` seam; `assertLivestock` and `assertStateInvariants`. | source-verified |
| Observation | `get_herd_status.standstill`, `get_observation` quarantine alerts, `standstill_status`. | source-verified |
| Ledger / NAV / scoring | Indemnity/depopulation payouts are ledger-backed; blocked sales post nothing; unreported evasion fine bounded. | source-verified |

## Positive path

Reporting a reportable pathogen sets a quarantined standstill; movement permits and all sale outlets return `STANDSTILL_BLOCK`/`QUARANTINE_BLOCK` until the order expires, then a certificate unblocks them.

## Negative / guard path

`unreported:true` under high-path AI commits the move but posts a violation/fine; other standstills are refused even when `unreported` is set; rejection leaves state unchanged apart from the fine.

## Citations

`src/farmbench/tools/livestock/registry-livestock-followups.ts:1043-1047`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#standstillStatus`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (:140-187); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

## Stage findings

- No new standstill/quarantine wiring defect confirmed; MV-02 affects certificate labels at stages 2/6, not order enforcement.
