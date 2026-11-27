# Stage 4 — Arrival discipline

## Stage verdict

Partially functional. Purchases append a movement record that drives a six-day arrival standstill and the authoritative sale gate; quarantine/withdrawal/certificate prerequisites are identical across outlets, but caller-forged certificate labels remain possible (source-verified; runtime not re-probed).

## Scope

Trace purchase movements, six-day arrival standstill, quarantine, withdrawal and movement-certificate prerequisites before resale or processing.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock action=standstill_status`/`movement` via `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`; sale tools M/A/E. | source-verified |
| Provider schema / fallback / aliases | `manage_livestock` admits `certificateId`, `toPremisesId`, `counterpartyId`, `unreported`, `head`/`headCount`; aliases mirror snake_case ids. | source-verified |
| Dispatcher validation | `validateToolArgs`; gate rejections return specific codes via `toolStatusForCode`. | source-verified |
| Handler | `buyLivestock` appends a `kind:'purchase'` movement (:1171-1190); `movementFollowup` issues a certificate (:108-289). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#standstillStatus`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:121-197) checks arrival → quarantine → withdrawal → certificate in order. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` advances disease/reportable clocks Nightly. | source-verified |
| Persisted state / invariants | Movement records bounded at 256 (`HERD_MOVEMENT_CAP`); certificate lookup via `certificateForHerd`; `assertLivestock`. | source-verified |
| Observation | `get_herd_status.standstill`, `get_livestock_movements`, `get_observation` standstill alerts. | source-verified |
| Ledger / NAV / scoring | Unreported evasion posts a bounded fine; blocked sales post nothing. | source-verified |

## Positive path

A bought herd cannot be resold or processed until the standstill expires and a certificate is on file; after release, the gate returns `OK` with a `certificateId`.

## Negative / guard path

Early sale → `STANDSTILL_BLOCK` with `daysRemaining`; quarantine → `QUARANTINE_BLOCK`; withdrawal → `WITHDRAWAL_BLOCKED`; missing certificate → `CERTIFICATE_REQUIRED`; rejection leaves state unchanged apart from a possible evasion fine.

## Citations

`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#certificateForHerd`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1171-1190`.

## Stage findings

- No new source-verified standstill defect for this persona; the caller-forged certificate label belongs to scenario 74 (MV-02) and is not duplicated here.
