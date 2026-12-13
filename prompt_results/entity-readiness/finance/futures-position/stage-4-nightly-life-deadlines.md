# Stage 4 - Nightly life and deadlines

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Night caller chain

`createMarketSystem` runs in the night block of the market system:
`settleExpiredFutures -> markFuturesToMarket -> enforceFuturesMaintenance`
(`src/farmbench/engine/market-system.ts`, night branch of the market step). The market
system itself is called from the tick system, so the futures lifecycle has a live scheduler
caller, not a helper without a caller.

## Nightly behaviour

1. **Expiry** - `settleExpiredFutures`: positions with
   `expiryYearIndex < yearIndex` or same year and `day >= expiryDay` are settled through
   `futuresSettlementEntries`, a `FUTURES_EXPIRY_SETTLED` notice is appended, and the
   positions are removed. The mark on expiry equals spot (convergence), so P&L is the final
   market move. A legacy ornamental position gets a named rejection notice and no fabricated
   mark (see FUT-08 for the margin consequence).
2. **Mark** - `markFuturesToMarket` persists `markCents`, `unrealizedCents`, mark date and a
   `marginFloorCents` field (see FUT-09).
3. **Maintenance** - `enforceFuturesMaintenance`:
   - equity = `marginCents + unrealized`; floor = `futuresMaintenanceFloorCents` (mark notional
     x 6% x standing factor).
   - If equity < floor and no call exists: sets `marginCallDeadlineDay = day + 3`
     (`FUTURES_MARGIN_CURE_DAYS = 3`), `marginCallYearIndex`, and appends a `MARGIN_CALL`
     notice naming `deposit_futures_margin`.
   - If a call exists and `day >= deadline` (same year) or the year changed: forced
     liquidation - posts `futuresSettlementEntries(margin, unrealized)`, removes the position,
     appends `MARGIN_LIQUIDATION`.

## Deadlines

- Cure window: 3 nights (`FUTURES_MARGIN_CURE_DAYS`).
- Expiry: persisted per position and published by `namedDeadlines` as
  `futures:expiry:<id>` with absolute-ordinal-aware `daysUntil`
  (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `#daysUntilYearDay`), enabling
  tool `close_position`. The prompt's FUT-02 cross-year expiry fix is present.
- A missed deadline is non-destructive to the ledger: the position is settled through the
  same balanced helper, and the account simply loses the position. Cash is not driven
  negative.

## Findings in this stage

- FUT-06 (Medium): a margin call deadline is never cleared when the mark recovers above the
  floor; a stale deadline can liquidate on a later dip without a fresh cure window. Also
  `day + 3` may exceed 365, publishing an impossible day in the notice text.
- FUT-07 (Medium): forced liquidation does not record a counterparty default, and the
  maintenance floor reads processor standing rather than a broker standing.
- FUT-08 (Low): the legacy ornamental expiry branch removes the position without releasing
  its margin.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Night chain calls futures passes | `market-system.ts` night branch | source-verified |
| Cure window is 3 nights | `#FUTURES_MARGIN_CURE_DAYS` | source-verified |
| Expiry deadline is observed with enabling tool | `observe-alerts.ts#namedDeadlines` | source-verified |
| Liquidation uses balanced settlement | `#enforceFuturesMaintenance` -> `#futuresSettlementEntries` | source-verified |
| Deadline not cleared on recovery | `enforceFuturesMaintenance` `continue` branch | source-verified |

## Verdict

Partially functional: the nightly life runs with a specific deadline and a non-destructive
missed-deadline path, but cure-state cleanup and standing consequences are incomplete.
