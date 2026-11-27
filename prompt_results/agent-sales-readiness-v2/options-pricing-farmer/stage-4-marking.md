# Stage 4 — Marking

WORKS: nightly marks against the engine close and persisted on the position..

## What works

- `markOptionsToMarket` calls `optionNightMark` with `marketPrice(market, position.underlyingCropId)` each Night for open positions (`market-system.ts:1540-1567`) and is wired at `:330`.
- `optionMarkValueCents` = intrinsic + signed time value (`options.ts:318-328`); positions carry `markValueCents`/`markPriceCents`/`markDay` (`options.ts:5-17`).

## What is broken or missing for an AI agent

- Marks are observations only; no cash moves from a mark (by design). An agent expecting daily mark-to-market cash will not find it.

## How to fix

- Document marks as risk state; keep settlement cash at exercise/expiry/margin-call only.

## Evidence

- Source-verified: `market-system.ts:330,1540-1567`; `options.ts:5-17,318-328`.

Lens: Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.

Persona: Seed-1 agent opening options, checking intrinsic plus time value, watching nightly marks and answering a short-option margin call.
