# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show margin, P&L and liquidation landing in cash, receivables, NAV or buyer standing, or is the book cosmetic?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| A committed driver exercises futures | `futures_options_settlement` `src/farmbench/runner/scripted.ts:1116-1133` | committed-artifact | Pass (narrow) |
| The driver exercises maintenance/liquidation | `scripted.ts:1116-1133` (open then immediate close) | source-verified | Fail |
| Reference year baseline exists | `docs/reference/scripted-year-baseline.json` per root `README.md:3` | committed-artifact | Present, not rechecked |
| 365-day margin/P&L/liquidation outcome | - | not re-probed | Not verifiable here |

## Trace

- The only scripted futures flow opens a 100 bu long at delivery day 200 and closes it on the same day. It therefore touches the entry quote and the convergent mark, but never the maintenance call or the liquidation branch.
- No fixed-seed dispatcher probe was authorised by the brief, so I cannot state a cash, receivable or NAV outcome for a full year.
- Source arithmetic (stage 6) shows settlement is balanced whenever those branches run.

## What works

The technical path from tool to ledger exists for open, close, mark, call, cure and liquidation. The book is not cosmetic: entries hit cash, margin, marketing/other income and accounts payable.

## What is broken / not verified

- No committed scenario covers a margin call or a forced liquidation; both are source-only.
- The 365-day economic result (does the farmer end with more or less cash?) is **not verified**.
- Given the entry/mark inconsistency documented in the sibling curve audit, a same-day round trip is not economically neutral even though it is ledger-balanced.

## How to fix

Add a scripted scenario that (a) opens a position, (b) moves the mark through the maintenance floor, (c) deposits a partial cure, (d) lets liquidation fire, and (e) asserts the resulting cash/margin/payable. Publish its NAV in the reference baseline.
