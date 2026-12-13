# Stage 3 - Best time to engage

Verdict: **Functional.** Advice is free and immediate, and the lead time is visible before an order.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Advice fee is 0 and lag is 0 for the dealer | `PUBLISHED_ADVICE_SOURCES` dealer row | source-verified |
| Freshness is bounded and published | `ADVICE_FRESHNESS_DAYS`; `expiresAt` in the read (`registry/info-advice.ts:612-616`) | source-verified |
| A stale recommendation is refused at purchase | `STALE_ADVICE` (`registry/machinery.ts:1030-1047`) | source-verified |
| Lead time is catalog-derived and returned | `equipmentLeadTimeDays` (`machinery.ts:698-721`); buy data `leadTimeDays` |
| An order that cannot deliver in the year is refused | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:977-993`) | source-verified |
| Delivery queue position is published | `deliveryQueuePosition` in the buy result (`registry/machinery.ts:957-968`) | source-verified |
| Used machines have no lead time | `leadTimeDays = used ? 0 : ...` (`:915`) | source-verified |

## Trace

`get_advice` -> recommendation -> `buy_machine` -> lead time -> availability ordinal -> delivery notice -> usable.

## Notes

- Best practice: ask early enough that the 7-42 day tier lead clears the work window; the tool refuses orders past the year end rather than silently accepting them.
