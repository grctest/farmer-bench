# Stage 5 — Calibration

CONFIRMED GAP: FSA reference is real but used by programs, not coupling..

## What works

- `FSA_CALIBRATED_REFERENCE_CENTS` publishes corn 442, soybean 1071, winter_wheat 635, oats 240 (`calibrated-finance.ts:281-286`) and is consumed by `fsa.ts:77-78`, `programs.ts:127` and the programs tool (`tools/registry/programs.ts:147`).

## What is broken or missing for an AI agent

- No coupling path imports it (`input-market.ts`, `market-input-quote.ts`, `machinery.ts`, `markets.ts` have no reference to it). The macro baseline is `priceProfiles.corn.basePriceCents` — catalog 460c in live runs, 500c fallback otherwise. FSA 442c is a different baseline by 18–58c.

## How to fix

- State which baseline governs coupling, expose it in the quote, and add a calibration band tying the macro reference to the published FSA number if that is the intent.

## Evidence

- Source-verified: `calibrated-finance.ts:281-286`; callers `fsa.ts:77-78`, `programs.ts:127`, `tools/registry/programs.ts:147`; absence confirmed by recursive symbol search in `src/`.
- Runtime-probed: FSA corn = 442; `DEFAULT_PRICE_PROFILES.corn.basePriceCents` = 500.

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
