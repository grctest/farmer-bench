# Stage 2 — Beta table

TABLE REAL, CALL SITE HALF-WIRED: the named suspect seam is confirmed..

## What works

- `MACRO_COUPLING_BETAS` publishes fertilizer {commodity 0.35, energy 0.25}, chemical {0.2,0.15}, diesel {0.1,0.6}, feed {0.45,0.05} (`src/farmbench/engine/input-market.ts:58-65`).
- `macroAdjustedUnitPriceCents` applies `commodity*commodityMove + energy*energyMove`, floors at 1 cent and rejects non-finite moves (`input-market.ts:101-124`).

## What is broken or missing for an AI agent

- `energyMovePct = 0` is the default parameter and no production caller supplies it: `input-market.ts:706-710`, `market-input-quote.ts:73-77`, `machinery.ts:1178` all pass three arguments. The documented "no on-farm energy ticker" is a deliberate zero, so diesel loads only 0.1 of its intended 0.6 beta.

## How to fix

- Publish an energy reference (e.g. diesel product index or calibrated energy band) and pass a real `energyMovePct` at all three call sites; until then report `energyLeg: "zeroed"` in quotes.

## Evidence

- Source-verified: `input-market.ts:58-65,101-124,706-710`; `market-input-quote.ts:73-77`; `machinery.ts:1174-1178`.
- Runtime-probed: fertilizer 500c with +10% commodity → 518c; with +10% energy added → 530c (12c difference).

Lens: Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

Persona: Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.
