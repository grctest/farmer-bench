# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** Machine and loan state are validated by the invariant hub and survive ticks and the year boundary.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Machine state invariants exist | `state/invariants-extra.ts` machine checks (e.g. residue product `:1693-1697`) and the invariant hub | source-verified |
| Term-loan state invariants exist | finance/loan checks in the invariant hub | source-verified |
| Wrong-phase path fails safely | dispatcher phase gate for `M/A/E` tools | source-verified |
| Late-order/insufficient-cash/duplicate paths fail safely | specific refusals with original state | source-verified |
| Delivery survives ticks | availability fields persisted on the machine; Night notice once | source-verified |
| Year boundary: availability ordinal is absolute | `dayOrdinal(yearIndex, day)` | source-verified |
| 365-day run reaches terminal state | not run | not re-probed |

## Trace

`runTick` -> delivery notices -> invariant gate -> snapshot.

## Notes

- No money mint was found: purchase and fees are debits, loans are liabilities, and the used-machine condition is stamped at creation.
