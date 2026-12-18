# Stage 2 - What it actually does versus what it only records

**Gate (Executed/Effective):** accepting a contract rents living colonies onto the contracted field through apiary seams and changes pollination outcome - it is not merely a contract record. The handler must bind specific colony ids, place them on the field, and `activePollinationContractColonyIds` must reflect the change.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Acceptance binds specific colony ids | `accept_contract` slices live, healthy, unreserved colonies to `hiveCount` and persists them as `contract.colonyIds` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:436-451`, `:481-504`) | source-verified |
| Acceptance places them on the field | For every colony id it upserts `apiarySeams[].fieldId = offer.fieldId` (`registry-apiary-contracts.ts:505-519`); an existing seam is patched, otherwise one is appended | source-verified |
| Calendar offers place nothing | Calendar/nectar offers carry no `fieldId` (`registry-apiary-contracts.ts:194-207`) and the seam loop `continue`s when `offer.fieldId === undefined` (`:508-509`), so acceptance records a contract with no placement | source-verified |
| Contract commitment is readable | `activePollinationContractColonyIds` returns ids of accepted contracts for the year inside `[startDay, endDay]` (`src/farmbench/engine/bees.ts:748-765`) | source-verified |
| On-farm pool excludes rented colonies | The agronomy tick computes `effectiveHives(state.apiary, rentedColonyIds)` (`src/farmbench/engine/agronomy.ts:1286-1291`; `src/farmbench/engine/bees.ts:780-795`) | source-verified |
| Contracted field receives the service | `rentedHivesForField` adds health-weighted hives only when the colony seam points at that field (`src/farmbench/engine/bees.ts:803-829`); it feeds the flowering-tick factor (`src/farmbench/engine/agronomy.ts:1393-1412`) and the harvest factor (`src/farmbench/engine/crop-completion-harvest.ts:225-249`) | source-verified |
| Pollination outcome changes | The factor enters `dailyQuality` (`src/farmbench/engine/agronomy.ts:2054`) and harvest valuation (`src/farmbench/engine/crop-completion-harvest.ts:1323-1329`); `pollinationFactor` spans `1 +/- 0.15 * sensitivity` (`src/farmbench/engine/bees.ts:688-713`) | source-verified |
| Rented colonies stop producing honey while rented | `nectarFlow` is zero for a rented colony inside the window (`src/farmbench/engine/bees.ts:1291-1304`); honey harvest excludes them (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:93-100`) | source-verified |
| Colonies are not physically moved | Apiary entries have no field coordinate; placement is the seam only. `plan_move`/`place` can rewrite the seam later (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:158-249`) | source-verified |
| A contract record alone is not a service | A contract whose offer has no field, or whose seam is moved away, still settles (booking-only at 25%) instead of delivering pollination (`src/farmbench/engine/bees.ts:1712-1736`, `:1805-1809`) | source-verified |
| The farm both delivers and is paid | Acceptance hard-codes `direction: 'rent-out'` (`registry-apiary-contracts.ts:491`); settlement books the fee as farm revenue (`src/farmbench/engine/bees.ts:1819-1824`, `:1920-1935`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract` with `offerId`, `hiveCount`, optional `fieldId`/`cropId` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:346-350`).
- **Registration and availability predicate:** single `manage_bees` entry, domain `apiary`, phase `M/A/E`, no state predicate (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- **Handler:** `manageApiaryContracts` -> `accept_contract` branch (`registry-apiary-contracts.ts:346-578`).
- **Engine mutation:** `state.apiaryContracts` gains one contract; `state.apiarySeams` gains/patches one seam per colony (field offers only); `state.ledger` gains the 25% deposit posting; `state.finance.cashCents` is re-derived from the ledger (`:520-563`).
- **Scheduler/Night caller:** `createApiarySystem` runs every phase in canonical order after agronomy and settles at Night (`src/farmbench/engine/tick.ts:26-43`; `src/farmbench/engine/bees.ts:1051-2048`).
- **Persisted state and invariants:** `apiaryContracts`, `apiarySeams`, ledger, cash; `assertApiaryContracts` (`src/farmbench/engine/state/invariants.ts:165`) and `assertApiarySeams` (`src/farmbench/engine/state/invariants-foundation.ts:42`).
- **Observation/alert:** per-colony `bloomOverlapDays`, `deliveryBasis`, `settlementRisk` after settlement (`src/farmbench/engine/observe-views.ts:4472-4489`); no booking/settlement alert.
- **Ledger/NAV settlement:** deposit at acceptance (`registry-apiary-contracts.ts:520-540`), final leg at `endDay` Night under `pollinationSettlementOnceKey` (`src/farmbench/engine/bees.ts:1910-1951`); cash and apiary value enter NAV (`src/farmbench/engine/scoring.ts:805-808`, `:838-857`).
- **Exact source symbols:** `manageApiaryContracts`, `pollinationOffers`, `activePollinationContractColonyIds`, `rentedHivesForField`, `effectiveHives`, `pollinationFactor`, `createApiarySystem`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** For a field offer the contract is more than a record: it reserves named colonies, seames them to the target field, removes them from the farm-wide pool, suppresses their honey, and changes the pollination factor at both the flowering tick and harvest. For a calendar offer it is only a record (plus a honey suppression) because no field is ever bound. The service is also delivered to the farm's own field while the fee is booked as farm income, so the "rented from the neighbour" reading in the prompt is not what the code does. See BEE-C1, BEE-H3, BEE-H4 and BEE-H1.
