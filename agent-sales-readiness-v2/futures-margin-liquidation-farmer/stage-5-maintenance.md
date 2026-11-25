# Stage 5 — Maintenance

A maintenance breach must trigger a margin call and a forced close at the right threshold, with cash staying balanced. Forced liquidation is live and balanced, but the published warning signal and the enforcement rule disagree on both the mark and the notional used for the floor.

## What works

- `FUTURES_MAINTENANCE_MARGIN_RATE = 0.06` (`src/farmbench/engine/markets.ts:78-79`) is deliberately below the 8% initial deposit so an ordinary adverse move can reach a call (the v1 0.04 threshold was unreachable).
- `enforceFuturesMaintenance` (`src/farmbench/engine/market-system.ts:829-883`) runs on the live night tick (`:253`), computes equity = margin + unrealized, compares with `floor = notional × 0.06` (`:845-847`), and force-liquidates by posting `futuresSettlementEntries`, resyncing cash, removing the position and emitting `MARGIN_LIQUIDATION` (`:849-880`).
- `settleExpiredFutures` (`:1066-1121`) settles positions at expiry with a convergence mark and a `uniqueNoticeId`-wrapped `FUTURES_EXPIRY_SETTLED` notice. [[lat.md/events-markets#Contracts and futures]]

## What is broken or missing for an AI agent

- **Warning/enforcement mismatch:** the observation sets `marginCallRisk` from `futuresMarkPriceCents` and a floor based on **entry** notional (`src/farmbench/engine/observe-views.ts:405-422`), while enforcement recomputes from **spot** and **mark** notional (`market-system.ts:837-847`). The two thresholds diverge, so the agent can be warned when no call occurs or liquidated with no warning.
- There is no proactive `MARGIN_CALL_WARNING` alert with `enablingTool:'close_position'`; the only notice (`MARGIN_LIQUIDATION`) is emitted *after* the position is removed (`market-system.ts:869-879`).
- The liquidation notice id is a raw `NOTICE-MARGIN-${position.id}` (`:873`), unlike other nightly notices it is not passed through `uniqueNoticeId`, so duplicate ids can occur.
- The enforcement comment still says "below 4% of notional" (`market-system.ts:825-828`) while the constant is 6%.

## How to fix

Use one `marginEquity`/`maintenanceFloor` helper for observation, warning and liquidation (same mark, same notional); emit a state-derived `MARGIN_CALL_WARNING` alert with `enablingTool:'close_position'` before the floor is breached; wrap the liquidation notice id in `uniqueNoticeId`; fix the stale comment.

## Evidence

- `src/farmbench/engine/observe-views.ts:405-422`; `src/farmbench/engine/market-system.ts:825-828,837-847,849-880`; `src/farmbench/engine/markets.ts:78-79`.
- `src/farmbench/core/ids.ts` `uniqueNoticeId` used elsewhere in the same file at `market-system.ts:1106-1109` but not at `:873`.
- Probe unavailable; mismatch verified by direct read of both computations.
