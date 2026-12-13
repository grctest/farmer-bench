# Stage 4 - Delivery

What accepted jobs and contractor bookings actually execute: field effects, qualified resources, wear/fuel postings, timeliness and Night callers. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Accepted job field effect | On a clean acceptance, `customJobFieldEffect` maps the offer service to a contractor service, books capacity, builds a work order and applies field-operation completion synchronously | `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (`:137-201`), called at `:428-431` | source-verified | Pass (ordered operation preserved - prior F26-01 fixed) |
| Field lookup | The effect looks up a field by `candidate.id === offer.clientId || candidate.parcelId === offer.clientId`; published offers always carry `clientId = neighbour:<id>`, and the adjacent standing path strips that prefix (`:364`) while this lookup does not | `custom-job-market.ts:149-155` vs `:364` | source-verified | F26-A (Low) |
| Capacity binding | `bookContractor` must succeed before the order is created; a refused booking returns no work order and just the remaining capacity | `custom-job-market.ts:158-172`; `contractor-capacity.ts#bookContractor` | source-verified | Pass |
| Work order execution | The created order is completed through `applyFieldOperationCompletion`, so the field effect (not just the cash) is applied when it resolves | `custom-job-market.ts:189-193`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified | Pass |
| Future contractor bookings | `contractor_booking` scheduled items are settled by Night through `settleDueContractorBookings`; bookings may defer or default rather than being silently dropped | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (`:967`); `src/farmbench/engine/labor-system.ts:563`; `src/farmbench/engine/finance/obligations-night.ts:58` | source-verified | Pass |
| Booking deferral | Deferral counters are persisted per booking id; an unpaid booking shifts rather than expiring | `coop-system.ts:949,987` | source-verified | Pass |
| Timeliness | `daysLate` and `completed` reduce net revenue and apply standing hits; liability is bounded by revenue | `custom-job-market.ts:365-426` | source-verified | Pass |
| Wear/fuel | Custom work uses the standard machinery wear/fuel paths through field-operation completion | `applyFieldOperationCompletion`; `machinery.ts#applyMachineWear` | source-verified | Pass |
| Rejections | A failed cleanup still records the accepted id once; no duplicate work order is created | `custom-job-market.ts:462-496` | source-verified | Pass |

## Notes

- The field effect is applied synchronously at acceptance; the contractor-booking path is the asynchronous one, with a proven Night caller.
- F26-A: the prefixed lookup means the field effect resolves only if a field id or parcel id literally equals `neighbour:<id>`. The prefix-stripping standing path nearby shows the intended canonical id is the unprefixed neighbour id. Exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
