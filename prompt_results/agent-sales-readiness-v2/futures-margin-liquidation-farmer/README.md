# Futures margin, mark-to-market and liquidation farmer

Lens: initial/maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash through the public tool surface over a 365-day season.

- **Overall verdict: Partially functional**
- **Technical support result: Partially functional.** Margin debit, nightly marks, maintenance calls, forced liquidation and balanced settlement all have live callers, but the observation floor disagrees with the enforced floor and a recovered call leaves a stale deadline.
- **Economic result: Unsound at the margin.** Settlement postings balance, but a same-day round trip on a deferred contract transfers value between the entry quote and the convergent mark (see the sibling `futures-curve-farmer` audit); no runtime probe was authorised, so no 365-day cash outcome is claimed.

Fixed evidence setup: seed 42, current ruleset (single mode), opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was run; runtime behaviour is marked **not re-probed**.

## Enhancement pass

- **Original verdict -> enhanced verdict: Partially functional -> Partially functional.**
- Re-verified against current source (no probe): 7 confirmed, 0 corrected, 0 invalidated,
  2 new (both Low: futures position-id collisions after a close, and a self-inconsistent
  observation row that mixes a live mark with last Night's unrealized P&L).

## Stage documents

| Stage | Document | Short verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Tools and balances exposed; observation floor stale |
| 2 Position shape | [stage-2-position-shape.md](stage-2-position-shape.md) | Fields present and read by settlement |
| 3 Initial margin | [stage-3-initial-margin.md](stage-3-initial-margin.md) | Real 8% cash debit |
| 4 Mark-to-market | [stage-4-mark-to-market.md](stage-4-mark-to-market.md) | State-only nightly mark, documented |
| 5 Maintenance | [stage-5-maintenance.md](stage-5-maintenance.md) | Real call and liquidation; stale deadline |
| 6 Cash balance | [stage-6-cash-balance.md](stage-6-cash-balance.md) | Balanced postings |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine prices used; no ignored-arg echo |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Source path sound; year outcome not verifiable |

## Other files

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and regression scenarios
- [verification.md](verification.md) - what was verified, what could not be, queries used, evidence summary

## Primary source anchors

- `src/farmbench/engine/markets.ts#FuturesPosition`, `#FUTURES_INITIAL_MARGIN_RATE`, `#FUTURES_MAINTENANCE_MARGIN_RATE`
- `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `#enforceFuturesMaintenance`, `#depositFuturesMargin`
- `src/farmbench/tools/registry/markets.ts#buy_futures`, `#close_position`
- `src/farmbench/engine/observe-views.ts` (marketPositions slice)
