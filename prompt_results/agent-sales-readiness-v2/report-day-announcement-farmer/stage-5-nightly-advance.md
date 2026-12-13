# Stage 5 - Nightly advance

Question: does `advanceMarketRhythmNight` have a live caller during the 365-day loop, or is rhythm state optional and off by default?

## Verdict

Fully functional. The function is called on every Night tick from the finance system composer, and the seam is present in agent sessions. It is optional for raw runs by design.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Live caller | `engine/finance-system.ts:199` `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` in the Night pass | source-verified | Pass |
| Runs in the 365-day loop | `createFinanceSystem` is a canonical TickSystem; the composer returns early outside the Night phase | source-verified | Pass |
| Seam present in agent runs | `dispatcher.ts#createSession:403` | source-verified | Pass |
| No-op without the seam | `market-rhythm.ts:200` | source-verified | Pass (documented) |
| Same-day idempotent | `appliedReports` guard (202-206) | source-verified | Pass |
| Ordering vs evening close | Markets system steps the evening close earlier in the canonical order; rhythm runs later in the Night finance chain | source-verified | Pass (post-close timing: F02-2) |
| Persists the bumped quotes and base | `market-rhythm.ts:217-237` multiplies `pricesCents` **and** `basePricesCents`, then records the close | source-verified | Pass (F02-1 resolved) |
| Bounded notices | `appendBoundedMarketNotices` (108-133) with a 24-notice/day cap | source-verified | Pass |

## Trace

At the Night tick that closes a report day, the finance composer calls `advanceMarketRhythmNight` after the market system has already written that day's evening close. The function finds due, unapplied reports, draws their bps, scales both the quoted prices and the unshocked base prices for the affected crops, records a close, and appends one stable notice per report. Since the base price now carries the step, the next evening close mean-reverts from the bumped level instead of erasing it - this is the fix for the older "discarded by the next close" finding. Without the rhythm seam the call returns the state unchanged.

## Findings

- **F02-2 (Low)** - the report is applied after the report day's close, so the effect is first tradable the next day. See [findings-and-fixes.md](./findings-and-fixes.md#f02-2).
