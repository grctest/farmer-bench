# Stage 7 — Caller-price rejection

WORKS: caller supplies only a reference id, never a value..

## What works

- `settle_option` ignores caller `underlyingPriceCents`/`exercise` and reports them (`advanced-systems.ts:888-897`); `sell_spot` accepts `signalRef` and resolves it from persisted state (`markets-tool-sell-spot.ts:129-147`).
- `IGNORED_SALE_PRICE_ARGS` covers price aliases (`markets.ts:113-130`).

## What is broken or missing for an AI agent

- `PRICE_ARGS_USED_BY_TOOL` in `input-schema-fallbacks.ts:270-281` lists `open_option`/`settle_option` as genuinely reading `underlyingPriceCents`, but those handlers ignore it — a stale comment that keeps a rejected arg expressible.

## How to fix

- Remove option entries from `PRICE_ARGS_USED_BY_TOOL` and regenerate JSON.

## Evidence

- Source-verified: `advanced-systems.ts:888-897`; `input-schema-fallbacks.ts:270-281,881-899`; `markets.ts:113-130`.

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
