# Stage 4 - Assisted reproduction

Persona books synchronisation, timed AI and embryo transfer. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `schedule_sync_protocol` | `src/farmbench/tools/registry/advanced-reproduction.ts:18-45` -> `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (`158-228`) | livestock-only; M/A/E |
| `transfer_embryo` | `advanced-reproduction.ts:46-87` -> `#transferEmbryo` (`361-481`) | livestock-only; M/A/E |
| `manage_livestock action=breed method=ai` | see [03-breeding-windows.md](./03-breeding-windows.md) | alternative AI path |
| Timed AI Night | `#advanceReproductionNight` (`231-333`), called from `src/farmbench/engine/labor-system.ts:545` | live Night caller |
| Protocols | `#SYNC_PROTOCOLS` (`52-71`): ovsynch 10 d / 32,000c / 1.05; presynch 14 d / 26,000c / 1.0; co_synch 7 d / 38,000c / 1.1 |
| Transfer | `EMBRYO_TRANSFER_COST_CENTS` 250,000 (`77`), `EMBRYO_TRANSFER_SUCCESS` 0.5 (`80`) |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | protocol ids are a closed table; unknown id -> `UNKNOWN_PRODUCT` | pass | `isSyncProtocolId` (`83-85`), handler (`31-33`) | source-verified |
| Reachable | herd exists, breedable species, breeding-ready, one open protocol at a time, record cap, cash | pass | `scheduleSyncProtocol` (`164-187`) | source-verified |
| Executed | protocol record persisted with computed AI date; cost posted once | pass | `188-227` | source-verified |
| Effective | timed AI resolves at/after the AI day with a seeded draw and protocol efficacy | pass | `advanceReproductionNight` (`266-298`) | source-verified |
| Effective | caller's sire/semen/heat choice reaches the timed AI | **fail** - the protocol record stores none of them and the Night caller passes no insemination input, so `args: {}` resolves `semenSku: standard`, `heatDetection: synchronized` (F-BG-05) | `scheduleSyncProtocol` (`194-203`), `syncProtocolConception` (`livestock-genetics.ts:886-924`), `labor-system.ts:545` | source-verified |
| Effective | duplicate protocol records prevented | pass by one-open rule and monotone id suffix | `182-184,188` | source-verified |
| Reachable (ET) | donor != recipient, compatible species, recipient open | pass | `transferEmbryo` (`368-393`) | source-verified |
| Reachable (ET) | recipient age/condition breeding readiness | **fail** - not checked (F-BG-10) | `transferEmbryo` (`388-393`) | source-verified |
| Effective (ET) | seeded success, recipient bred, donor stamp persisted | pass | `402-450` | source-verified |
| Effective (ET) | donor stamp has correct lifetime | **fail** - `embryoDonorGenetics` is set on success and never cleared, so every later calf from the herd inherits it (F-BG-09) | `443`, `livestock-cohorts.ts:1414-1441` | source-verified |
| Observable | pending AI alerts with enabling tool | pass | `advancedReproductionAlerts` (`484-527`) | source-verified |
| Observable | protocol due date described accurately | **fail** - tool says "resolves on the next Night" but the engine waits `daysToAi` (F-BG-11, Low) | `advanced-reproduction.ts:26` | source-verified |
| Settled | protocol fee and ET fee post to veterinary/cash | pass | `137-155,204-209,421-426` | source-verified |
| Durable | records on herd `advancedReproduction`; bounded by `FOUNDATION_BOUNDS.maxSyncProtocols` | pass | `178-181` | source-verified |

## Trace

1. **Schedule.** Validates the protocol, herd, species, readiness, record cap and cash; computes `aiOrdinal` from the calendar month/day plus `daysToAi`, splits it into `aiYearIndex`/`aiDay`; persists `{id: SYNC-herd-Yyear-n, protocolId, startedYearIndex, startedDay, aiYearIndex, aiDay, completed:false, succeeded:false}`; posts the fee.
2. **Night.** For each incomplete protocol: if the herd is no longer breedable the protocol is closed unsuccessful; otherwise once the absolute AI day is reached, it reads AI-day weather, calls `syncProtocolConception({args:{}, tMaxC})` for the probability, draws `uniform(seed,'breeding.conception', aiDay, coordinate(...))`, and marks the protocol completed with `succeeded`. On success while the herd is still open it sets `breeding = {status:'bred', daysBred:0, species}`.
3. **Transfer.** Validates ids, species compatibility and open recipient, checks cash, draws `uniform(seed,'breeding.conception', day, coordinate('embryo_transfer', donor:recipient)) < 0.5`, builds a donor stamp by summing the donor's ledger EPDs (F-BG-13) and resolving inbreeding, posts 250,000c, records the transfer, and on success sets the recipient bred plus `embryoDonorGenetics`, and books a forecast parturition row (clamped to day 365 without advancing the year, F-BG-12).
4. **Calving interaction.** `writeHerdCalvingGenetics` reads `herd.embryoDonorGenetics` as the dam EPD source and rewrites each offspring record's EPDs, `damId` and inbreeding coefficient (F-BG-09).
5. **Ledger/NAV.** Fees hit `veterinary`/`cash`; the offspring record is genetics-ledger state, not NAV.

## Notes

- The sync path charges no semen fee and does not draw the nitrogen tank (the direct AI path does).
- `stillOpen` (candidate bred in the meantime) suppresses the bred write but the protocol is still marked `succeeded: true`, so status can report success without a pregnancy.
