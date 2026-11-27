# Stage 5 — Margin call

WORKS: short-option maintenance posts a real cash debit once per shortfall..

## What works

- `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` above the 15–18% posted band; `optionMarginCallCents` returns `max(0, underlying × qty × 20% − posted margin)` for open shorts (`options.ts:330-339,490-509`).
- `postOptionMarginCalls` runs at Night (`:331`), debits `margin`, credits `cash`, increases the position margin so the same shortfall is not charged twice, and emits `OPTION_MARGIN_CALL` (`market-system.ts:1575-1634`).

## What is broken or missing for an AI agent

- Margin calls are charged from cash with no insolvency/bankruptcy check inside this function; a deeply negative cash balance is only handled by the later finance/lending night passes.

## How to fix

- Document the ordering or add an explicit liquidity gate consistent with the futures path.

## Evidence

- Source-verified: `options.ts:330-339,490-509`; `market-system.ts:1575-1634,331`.
- Runtime-probed: short position 10 contracts, strike 500, posted margin 750, underlying 700 → margin call 650 (20% of 7,000 − 750 = 650).

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
