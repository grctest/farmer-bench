# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Functional.** Refusals are specific, auction reserve failures have a priced relist, and no path delivers a machine without payment.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Insufficient cash is refused | `buy_machine` cash check (catalog price + options) | source-verified |
| Duplicate order is refused/idempotent | `DUPLICATE_EQUIPMENT`, replay marker (`registry/machinery.ts:926-976`) | source-verified |
| Wrong phase is refused | tool phase gate (`M/A/E`) | source-verified |
| Lead beyond horizon is refused | `LEAD_TIME_EXCEEDS_HORIZON` | source-verified |
| Reserve failure is recorded as not_sold | `machinery-auction.ts` settle branch | source-verified |
| Relist posts the flat fee once | `:448-450` (`feeAlreadyPaid`) | source-verified |
| No delivery without payment | machine is created only after the ledger posting in the buy handler | source-verified |
| Returned/unsold machine keeps its asset and no cash is minted | auction settlement removes the listing, keeps the machine | source-verified |

## Trace

`buy_machine` refusal -> original state. Auction settle -> sold (proceeds net commission/transport) or not_sold -> relist (fee).

## Notes

- No cancellation tool for a pending new-machine order was found; the order is a machine with a future availability. Selling it before delivery is not possible (not delivered). This is a gap worth noting: no order cancellation.
