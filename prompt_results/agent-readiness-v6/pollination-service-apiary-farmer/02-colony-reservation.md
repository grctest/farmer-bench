# 02 — Colony reservation

Stage question: does `activePollinationContractColonyIds` reserve living colonies
onto the field and free them on cancellation? **Functional for fielded offers;
calendar-fallback offers reserve nothing (F100-06).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Reservation set | `activePollinationContractColonyIds` = accepted contracts, matching `yearIndex`, `startDay ≤ day ≤ endDay`, flat-mapped `colonyIds` (`bees.ts:748-764`) | source-verified |
| Offer capacity | `maxHives` counts population>0, health>0, not reserved for the offer year (`registry-apiary-contracts.ts:163-176`); accept re-checks `OVER_CAPACITY`, then slices living unreserved colonies and requires exact `hiveCount` else `NO_LIVING_COLONIES` (`:393-423`) | source-verified |
| Field binding | Accept stamps/upserts `apiarySeams[{colonyId, fieldId}]` for every reserved colony when the offer carries `fieldId` (`:475-489`); seams returned in result data (`:531`) | source-verified |
| Farm-out exclusion | Agronomy excludes rented colonies from the on-farm pool (`agronomy.ts:1184` `effectiveHives(state.apiary, rentedColonyIds)`) and adds rented credit only to the contracted field (`bees.ts:802-828`) | source-verified |
| Cancellation release | Cancel removes the contract and filters seams for its colonies (`registry-apiary-contracts.ts:297-308`); committed test BP-05 asserts colonies freed and invariants pass (`contractors-beekeeper-pollination-contract.test.ts:338-355`) — but on a deposit-free fixture (see F100-03) | source-verified + committed-artifact |
| Invariant | `assertApiaryContracts` rejects duplicate/unknown/overlapping accepted colonies (`invariants-livestock.ts:548-614`) | source-verified |

## Trace

`manage_bees action=accept_contract` → fresh offers recomputed → colony slice →
contract persisted with `direction:'rent-out'`, `status:'accepted'`,
`feePosted:true` (`registry-apiary-contracts.ts:451-474`) → seams stamped →
daily apiary tick (`createApiarySystem`, registered `systems.ts:186`) reads the
reservation set for flowering/harvest credit and honey-pool exclusion.
Cancel is allowed only while `status==='accepted'`, same year, `day < endDay`
(`:276-296`); late cancel returns `POLLINATION_WINDOW_ELAPSED` non-destructively.

## Gaps

1. Calendar-fallback offers have no `fieldId`: the seam loop `continue`s
   (`:479`), so those colonies are reserved by contract id only and can never
   be *delivered* (settlement requires a seam field). Booking-fee only — F100-06.
2. Cancellation releases colonies but keeps the booking deposit with no
   reversal, tombstone or standing hit — repeatable, see F100-03 (Critical).
