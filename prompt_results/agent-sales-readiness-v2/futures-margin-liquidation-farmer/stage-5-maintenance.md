# Stage 5 — Maintenance

PARTIAL: call fires and liquidates, but threshold is spot-based..

## What works

- `futuresMaintenanceFloorCents` = notional × 6% × standing factor, widened for a low broker score (`market-system.ts:968-977`); `enforceFuturesMaintenance` liquidates when `margin + unrealized < floor`, posts balanced entries, removes the position and emits `MARGIN_LIQUIDATION` (`:980-1033`).
- It is wired on every Night (`:328`).

## What is broken or missing for an AI agent

- P&L used for the call is spot-based (`market-system.ts:988-994`), while the displayed unrealized is deferred-mark-based; a position can be called or spared for the wrong reason.
- `COUNTERPARTY.processor` score is read for the floor; if reputation state is absent the helper throws on `.processor` access in an isolated call (probe limitation of bare fixtures, not a live-run defect).

## How to fix

- Resolve the mark once per Night and reuse it in `markFuturesToMarket`, `settleExpiredFutures` and `enforceFuturesMaintenance`.

## Evidence

- Source-verified: `market-system.ts:968-1033,327-328`; `markets.ts:109-111`.

Lens: Initial and maintenance margin, mark-to-market P&L and forced liquidation must post balanced cash.

Persona: Seed-1 agent opening a hedged futures position, posting initial margin, watching mark-to-market P&L and surviving or suffering a maintenance call.
