# Stage 4 - Nightly life and deadlines

Verdict: **Pass** (source-verified). Nightly marks, short margin calls and expiry settlement run in the Night chain, with the expiry date published and non-destructive outcomes.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Nightly mark | `src/farmbench/engine/market-system.ts#markOptionsToMarket` from the market Night pass (line 560) | source-verified | Pass |
| Short margin call | `#postOptionMarginCalls` using `#OPTION_MAINTENANCE_MARGIN_RATE = 0.2`, once per shortfall, notice `OPTION_MARGIN_CALL` | source-verified | Pass |
| Expiry settlement | `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` -> `#optionExpired` -> `#settleOptionPosition` -> ledger + margin release | source-verified | Pass |
| Expiry published | `position.expiresYearIndex/expiresDay` in `get_options` | source-verified | Pass |
| Missed/expired outcome non-destructive | expiry settles cash by intrinsic; no penalty or state corruption | source-verified | Pass |
| Second settlement refused | `settle_option` -> `ALREADY_SETTLED` when status is not open | source-verified | Pass |

## Trace

Night order -> market marks -> margin calls -> lifecycle expiry -> ledger -> observation (`optionNightMark` in `observe-views.ts`).

## Gaps

None at this stage. The economic gap of the missing close path is recorded in stage 3.
