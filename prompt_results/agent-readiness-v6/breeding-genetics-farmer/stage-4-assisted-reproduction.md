# Stage 4 - Assisted reproduction (sync, AI, embryo transfer)

Verdict: **Partially functional** - High donor-stamp defect. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `schedule_sync_protocol`, `transfer_embryo` in `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; AI via `manage_livestock action=breed method=ai`. |
| Reachable | pass | Requires breedable/open herd, semen/tank, cash; protocol ids validated. |
| Executed | pass | `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` and `#transferEmbryo` record protocols/transfers; `#advanceReproductionNight` is the live Night caller; success is a seeded draw (`EMBRYO_TRANSFER_SUCCESS`). |
| Effective | **fail** | On success `transferEmbryo` writes `embryoDonorGenetics: stamp` (line 444) on the recipient. `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (line 1409) reads that stamp for every calving and overwrites the calf's `epds`, `damId` and `inbreedingCoefficient` with the donor's. Nothing ever clears the stamp: a grep over `src/farmbench/engine` finds only the type field, the write, and the read. Every later calf from that herd is labelled as a donor calf. |
| Observable / recoverable | pass | Transfer records (`ET-...`) list succeeded/failed; a failed transfer leaves the herd unmodified. |
| Settled / durable | pass | Transfer cost posts once; record ids embed a global sequence. |
| Repeatable / economical | **fail** | Repeating transfers compounds the mislabeled genetics; there is no recovery action. |

## Trace

- Tools: `schedule_sync_protocol`, `transfer_embryo {donorHerdId, recipientHerdId}`, `breed {method:'ai'}`.
- Registration: `advancedReproductionToolEntries`.
- Handler: registry invokes engine functions.
- Engine mutation: protocols/transfers on `herd.advancedReproduction`; `embryoDonorGenetics` on success.
- Night caller: `advanceReproductionNight`.
- Persisted state/invariants: bounded transfer/protocol records; herd stamp unvalidated.
- Observation/alert: `advancedReproductionAlerts` (enabling tool `get_advanced_reproduction_status`).
- Ledger/NAV: transfer fee debit.
- Exact symbols: `transferEmbryo`, `scheduleSyncProtocol`, `advanceReproductionNight`, `donorGeneticsStamp`, `writeHerdCalvingGenetics`, `embryoDonorGenetics`.

## Notes

F-BG-09 in findings-and-fixes.md. Fix belongs at the calving consumer: clear the stamp after the first donor calf (or key it to the scheduled birth id) in `writeHerdCalvingGenetics` or `advanceHerdGestation`.
