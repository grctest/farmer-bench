# Stage 2 - Colony reservation

Does an accepted contract reserve living colonies onto the field and free them on
cancellation - or is a record without a colony move a finding?

**Stage verdict: functional with one Low seam trap** (PS-01).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Reservation read | `activePollinationContractColonyIds(contracts, yearIndex, day)` returns colonies of accepted contracts inside `[startDay, endDay]` (`src/farmbench/engine/bees.ts:761`) | source-verified | pass |
| Reservation effect | reserved colonies are excluded from the farm honey pool at harvest (`harvestApiaryHoney` `rentedColonyIds`) and from `effectiveHives` in agronomy callers (`agronomy.ts:1260`) | source-verified | pass |
| Field credit | `rentedHivesForField` credits rented colonies to the seamed field at flowering and harvest (`bees.ts:793`; `agronomy.ts:1367`, `crop-completion-harvest.ts:1199`) | source-verified | pass |
| Acceptance reserves | `accept_contract` filters live healthy unreserved colonies and takes up to `hiveCount`; fewer returns `NO_LIVING_COLONIES` | source-verified | pass |
| Seam stamping | for an offer with `fieldId`, seams are written/repointed to the field for each selected colony at acceptance | source-verified | pass |
| No field on calendar offers | calendar-fallback offers have no `fieldId`, so acceptance writes no seam; settlement delivery requires `seam?.fieldId` and a flowering stand (`bees.ts:1691`), so such a contract can only settle as a booking fee unless the agent manually places the colony on a field | source-verified | **PS-01** |
| Sale/disposal guard | `isColonyReservedForPollination` refuses `sell_hive`/`dispose_colony` with `CONTRACT_REVIEW_REQUIRED` and names `manage_bees action=cancel_contract` (`bees.ts:2037,2101`) | source-verified | pass |
| Cancellation releases | `cancel_contract` removes the contract and filters its colonies out of `apiarySeams`, refunds the deposit once | source-verified | pass |
| Winter loss reconcile | lost colonies cancel accepted contracts, release seams, refund once and emit `APIARY_CONTRACT_CANCELLED` (`createApiarySystem`; `reconcileApiaryContractsAfterColonyLoss`) | source-verified | pass |
| Observable | `inspect_contracts`, `bloomOverlapDays` on the contract view (`observe-views.ts:3859`) | source-verified | pass |
| Invariants | `assertApiaryContracts` requires accepted contracts to name live colonies (`invariants-livestock.ts:553`) | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=accept_contract|cancel_contract`.
- Engine: `activePollinationContractColonyIds`, `isColonyReservedForPollination`,
  `effectiveHives`, `rentedHivesForField`, `reconcileApiaryContractsAfterColonyLoss`,
  `sellHiveColony`, `disposeColony` (`src/farmbench/engine/bees.ts`).
- Night/tick: `bloomOverlapDays` increments when the contracted field is flowering
  (`bees.ts:1568`); settlement at `day >= endDay` in the Night phase.
- Persisted state: `apiaryContracts[].colonyIds`, `apiarySeams[].fieldId`.

## PS-01 (Low) summary

A calendar-fallback offer can be accepted without any field seam, reserving colonies
out of honey for the window while delivery (and thus full fee) is impossible unless
the agent separately places a colony on a flowering field. See
`findings-and-fixes.md#PS-01`.
