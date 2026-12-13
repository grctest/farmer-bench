# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (no seeded 365-day run). Technical support: partially functional. Economic viability: not established.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Fixed-seed reconciliation | not performed: the brief forbids running the app or the test suite; no dispatcher probe was authorised | runtime-probed: none |
| Quote -> booking -> locked cost | rate = `min(7000, ceil(2800*(1+1.5*booked^2)/10)*10)`; locked cost = `rate * field.acres` | source-verified: `src/farmbench/engine/commercial-helpers.ts:16-29`; `hire-contractor.ts:600-605` |
| Penalty or honour | settlement posts full locked cost and +2; forfeiture posts 25% and -3 | source-verified: `src/farmbench/engine/coop-system.ts:1240-1271,582-640` |
| Seed and stand outcome | `plant_field` consumes seed and creates the stand; seed expense posts separately | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:1553,1585-1655` |
| NAV | terminal NAV counts cash, inventory and growing crop; profit = terminal - opening | source-verified: `src/farmbench/engine/scoring.ts:800-890,1320-1377` |
| Repeatability: pool reseeding | the pool draw key includes `yearIndex`, so a new year draws a new pool | source-verified: `src/farmbench/engine/contractor-capacity.ts:121-148` |
| Repeatability: standing | persisted in `state.reputation.counterparties['contractor']` and read on every booking | source-verified: `src/farmbench/engine/reputation.ts:131-155`; `hire-contractor.ts:143-152` |
| Repeatability: quote history | quotes are recomputed from seed/week/year; no history is persisted, so there is no quote history to prove | source-verified: `contractor-capacity.ts:311-352` |
| Guard: peak starvation | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek`; no cash | source-verified: `hire-contractor.ts:550-566` |
| Guard: 0% capacity | same rejection; `contractorRate` is never called at 0 | source-verified: `contractor-capacity.ts:354-452` |
| Guard: no seed / cold seedbed | `INSUFFICIENT_INVENTORY` / `COLD_SEEDBED_ZERO_YIELD` | source-verified: `registry-work-order-planting.ts:1394-1410,1553` |
| Guard: wrong phase | dispatcher phase lock | source-verified: `hire-contractor.ts:190-200` |
| Guard: immediate use | `ENABLED_REQUIRED` -> `plant_field` | source-verified: `hire-contractor.ts:250-276` |
| Guard: cancellation | 25% + -3, no stand minted | source-verified: `src/farmbench/tools/registry/machinery.ts:1990-2044`; `coop-system.ts:582-640` |
| Harness fault | no throw was found on the guarded request paths; no run was executed to prove terminal state | source-verified: `commercial-helpers.ts:20-22`; `contractor-capacity.ts:354-365` |

## Notes

- Technical support and economics are reported separately: the booking, enabling and settlement plumbing exists, but no run establishes that the 2,800-7,000c/acre charge buys a stand that pays for itself, and the 25%-after-use path can make the service cheaper than its quote.
- No invariant was violated by the code paths read: bookings are bounded (32), the pool is positive, crew-days are positive integers, and the settlement removes the item exactly once. The open risk is economic, not state corruption.
- One seed cannot establish profitability; the 2,800c reference rate is not evidence either.
