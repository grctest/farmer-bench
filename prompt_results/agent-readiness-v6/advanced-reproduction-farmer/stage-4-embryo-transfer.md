# Stage 4 — Embryo transfer

Public tool: `transfer_embryo`. Evidence class: **source-verified** only.

## Verdict

**Partially functional.**

- `transferEmbryo` enforces distinct herds, both breedable, species-class
  equality, recipient `open`, recipient age/condition readiness
  (`isBreedingReady`), a global transfer cap, and cash ≥ 250,000 cents.
- It pays `veterinary`/`cash`, rolls `breeding.conception` at
  `EMBRYO_TRANSFER_SUCCESS` (0.5), stamps `embryoDonorGenetics`, writes a unique
  `ET-<year>-<day>-<recipient>-<global+1>` record on the **recipient only**, and
  (on success) a due-date `parturition` forecast row with correct year rollover.
- **Defects:** (a) the donor-genetics stamp is cleared at Night calving without
  ever being applied to the calf on the default `individual` Night path (AR-03);
  (b) the cap is a global lifetime 8-transfer cap with no pruning, and the
  donor gets no transfer record / no donor-use gate (AR-04).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — registration & phase | Pass | `advancedReproductionToolEntries` 94.91, `domain:'livestock'`, `phase:'M/A/E'` | source-verified |
| Exposed — schema alias parity | Pass | provider schema and handler both admit `donorHerdId`/`donor_id`/`donorId`/`donor_herd_id`, `recipientHerdId`/`recipient_id`/`recipientId`/`recipient_herd_id`; `TOOL_ARG_ALIASES` maps `donorId→donorHerdId`, `recipientId→recipientHerdId` | source-verified |
| Reachable — distinct owned herds | Pass | rejects `donorHerdId === recipientHerdId` (`VALIDATION_ERROR`); both resolved in `state.livestock` (`UNKNOWN_HERD`) | source-verified |
| Reachable — compatible species | Pass | both `breedable` and same class; `feedlot` → `FEEDLOT_NOT_BREEDABLE`, others `WRONG_SPECIES` | source-verified |
| Reachable — recipient open & ready | Pass | `recipient.breeding.status !== 'open'` → `BREEDING_NOT_READY`; `isBreedingReady(recipient)` added | source-verified |
| Reachable — cost & cash | Pass | `cashCents < EMBRYO_TRANSFER_COST_CENTS (250,000)` → `INSUFFICIENT_FUNDS` | source-verified |
| Executed — seeded success | Pass | `uniform(seed,'breeding.conception', clock.day, rngPhaseCoordinate(year,'night','embryo_transfer',donor:recipient), 0) < 0.5` | source-verified |
| Executed — unique id & records | Pass | `ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}`; record appended to recipient `transfers` | source-verified |
| Executed — forecast row rollover | Pass | `dueOrdinal = clock.day + gestationDays`; `dueYearOffset`; `dueDay` in 1..365; `dueYearIndex = clock.yearIndex + dueYearOffset` (the prompt's "clamped to day 365" note is stale) | source-verified |
| Effective — recipient mutation | Pass | on success: `breeding:{status:'bred',daysBred:0,species}` + `embryoDonorGenetics` | source-verified |
| Effective — donor accounting | **Fail** | donor receives no record and no use gate; donor may be open/bred/lactating; no flush or embryo inventory | source-verified |
| Effective — offspring inheritance | **Fail** | Night path: `advanceHerdGestation` clears `embryoDonorGenetics`; detail tick `calveAnimals` does not receive donor EPDs; only manual `manage_livestock action=calving` calls `writeHerdCalvingGenetics` | source-verified |
| Repeatable | **Fail** | `FOUNDATION_BOUNDS.maxEmbryoTransfers = 8` counted globally (`globalTransfers`) with no pruning; no per-herd transfer bound in `invariants-extra.ts` | source-verified |
| Observable | Partial | status lists recipient transfers; donor side empty; no alert for failed transfer | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `transfer_embryo` (`donor_herd_id`/`donorHerdId`/`donor_id`/`donorId`, `recipient_herd_id`/`recipientHerdId`/`recipient_id`/`recipientId`) |
| Exact schema | closed provider schema; both donor/recipient spellings; **no `required`** (AR-07) |
| Registered | `advancedReproductionToolEntries`; `LIVESTOCK_ONLY_TOOLS`; `M/A/E` |
| Handler | `transfer_embryo` in `tools/registry/advanced-reproduction.ts` |
| Engine | `engine/advanced-reproduction.ts#transferEmbryo`, `#donorGeneticsStamp`, `#EMBRYO_TRANSFER_COST_CENTS` (250,000), `#EMBRYO_TRANSFER_SUCCESS` (0.5) |
| Engine mutation | recipient `breeding`, `embryoDonorGenetics`, `advancedReproduction.transfers`; `scheduled` adds `BREED-ET-…` `forecastOnly:true` |
| Scheduler/Night caller | gestation via `livestock-tick.ts#advanceHerdForTick` → `advanceHerdGestation` |
| Persisted state | recipient `transfers` (bounded only by global cap), `scheduled` forecast row, `finance.cashCents`, `ledger` |
| Observation/alert | calving alert from scheduled `parturition` row (`observe-alerts.ts`); status tool |
| Ledger/NAV | debit `veterinary` / credit `cash`, 250,000 c; no donor-side posting |
| Source symbols | `transferEmbryo`, `EMBRYO_TRANSFER_SUCCESS`, `EMBRYO_TRANSFER_COST_CENTS`, `donorGeneticsStamp`, `writeHerdCalvingGenetics`, `livestock-detail-tick.ts#calveAnimals` |

## Resolved / re-checked

- Unique transfer id is present.
- `transfer_embryo` recipient age/condition check is present (`isBreedingReady`).
- Forecast `dueDay` year rollover is present.
- Donor/recipient schema aliases are present.

