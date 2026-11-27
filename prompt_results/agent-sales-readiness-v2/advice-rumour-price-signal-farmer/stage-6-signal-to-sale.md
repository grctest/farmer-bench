# Stage 6 — Signal-to-sale

WORKS for paid advice: the named advisory-only seam is fixed..

## What works

- `sell_spot` resolves `signalRef` via `adviceSaleDecision` before any cash moves, rejecting `UNKNOWN_ID`/`STALE_ADVICE` (`markets-tool-sell-spot.ts:129-155`).
- `adviceSalePriceMultiplier` applies a fresh persisted `price` topic signal with a ±100 bps cap; non-price topics return 1 (`market-advice.ts:438-455`); the applied factor is used at `:558-575` and echoed in the ledger memo (`:148-155`).

## What is broken or missing for an AI agent

- Only the `price` topic moves cash; yield/basis/HTA/options/supply_shock/buyer_reputation signals are advisory at sale time despite being grounded in engine truth (`market-advice.ts:213-284`).
- Rumour items are not accepted as a `signalRef`, so the rumour half of the lens remains cosmetic.

## How to fix

- Add bounded decision bridges for the other grounded topics, or document them as advisory; keep caller values out of settlement.

## Evidence

- Source-verified: `markets-tool-sell-spot.ts:129-155,558-575`; `market-advice.ts:37-45,213-284,400-455`; `market-system.ts` night call is via `finance-system.ts:146`.
- Runtime-probed: signal value 550 vs engine price 500 → multiplier 1.01 (cap hit).

Lens: Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

Persona: Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.
