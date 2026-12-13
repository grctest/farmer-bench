# Stage 3 - Best time to engage

Verdict: **Functional.** With a 0-day lag and a 3-day freshness window, the read is useful immediately and visibly expires.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 0-day lag for the paid source | source row (`lagDays: 0`) | source-verified |
| Freshness is 3 days | `ADVICE_FRESHNESS_DAYS`; `expiresAt` (`registry/info-advice.ts:616`) | source-verified |
| Active reads are filtered by freshness | `activeAdviceReads(..., current)` used by the frost gate (`registry-work-orders.ts:683-687`) | source-verified |
| Stale read is refused on reference | `staleRead` -> `STALE_ADVICE` (`registry/info-advice.ts:283-300`) | source-verified |
| Fee, accuracy and alternatives are visible before buying | result fields `costCents`, `accuracy`, `bias`, `sources` (`:390-410`, `:773-775`) | source-verified |
| Request cannot be backdated | clock-derived request date | source-verified |

## Trace

`get_advice` -> read (fee, accuracy, expiry) -> use while fresh -> gate or refusal.

## Notes

- Best practice: buy on the morning of the work window and set the read's expiry before the decision.
