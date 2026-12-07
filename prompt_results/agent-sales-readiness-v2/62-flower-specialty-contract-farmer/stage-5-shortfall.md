# Stage 5 - Shortfall

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works** for quantity shortfall; **partial** because a missed slot with full quantity is free.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Shortfall rate from terms | `shortfallPenaltyCentsPerUnit` | `src/farmbench/engine/specialty-contracts.ts:1106` | source-verified |
| Shortfall units from committed quantity | `committedQuantity - quantity` | `src/farmbench/tools/registry/markets-specialty.ts:1390` | source-verified |
| Penalty subtracted from payable | `Math.max(0, ipBase - oversupply - shortfall)` | `src/farmbench/tools/registry/markets-specialty.ts:1403` | source-verified |
| Penalty observable in result | `shortfallQuantity`, `shortfallPenaltyCents` | `src/farmbench/tools/registry/markets-specialty.ts:1613` | source-verified |
| Caller cannot set the rate | no rate input is read; `discountCents` is zeroed for florist | `src/farmbench/tools/registry/markets-specialty.ts:1331` | source-verified |
| Committed quantity is optional | stored only when positive at signing | `src/farmbench/tools/registry/markets-specialty.ts:513` | source-verified |

## Trace

When the signed contract records `committedQuantity`, a settlement for fewer bunches computes the missing units, prices them at the published per-bunch rate and reduces the posted cash. The reduction is shown in the response.

## What works

Shortfall is a real cash haircut sourced from engine terms, not a notice.

## What is broken

If the agent signs without a quantity, or delivers the full quantity on the wrong day, no shortfall or slot penalty applies (the latter overlaps F62-1).

## Fix

Require `committedQuantity` for a recurring florist contract (or default it to the booked quantity) and combine the shortfall with the slot-late penalty from F62-1. Regression: a 90-of-100-bunch delivery posts 10 x 15 c less than a 100-bunch delivery; a 100-bunch delivery on the wrong day is not treated as fully conforming.
