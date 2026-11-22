# Stage 2 — Beta table

This stage checks the named suspect seam: are the per-input betas real, and is the energy leg hard-coded to zero? The betas themselves are genuine coefficients and the catalog `price_index` keys match them, but the energy coefficients are **never applied** because the sole production caller omits the energy-move argument. Four of the eight coefficients — including diesel's dominant `0.6` energy loading — are inert.

## What works

- `MACRO_COUPLING_BETAS` (`src/farmbench/engine/input-market.ts:36-43`) defines real per-input coefficients: fertilizer `{commodity: 0.35, energy: 0.25}`, chemical `{0.2, 0.15}`, diesel `{0.1, 0.6}`, feed `{0.45, 0.05}`. They are `Readonly` typed and explicitly marked provisional pending Lane A calibration (`:28-35`).
- The lookup key is valid on every audited product: catalog `price_index` values are `fertilizer` (`src/farmbench/catalog/data/products/fertilizer.json:10,22,34`), `diesel` (`fuel.json:10`), `chemical` (`crop_protection.json:10,20,30,40,50`) and `feed` (`feed.json:13,28`). So `MACRO_COUPLING_BETAS[priceIndexId]` (`input-market.ts:90`) resolves rather than falling through to the `undefined` pass-through at `:91`. [[lat.md/catalog-domains#Products, markets, and finance]]
- `macroAdjustedUnitPriceCents` genuinely reads the table (`:90`) and folds both legs into the quote (`:92-97`) *when* both moves are supplied — the helper itself is correct.

## What is broken or missing for an AI agent

- **F-01 — energy leg hard-coded to zero.** `macroAdjustedUnitPriceCents` declares `energyMovePct = 0` as a default (`input-market.ts:83`). Its only production caller invokes it with three arguments — `macroAdjustedUnitPriceCents(shockQuotedCents, product.price_index ?? null, commodityMove)` (`input-market.ts:624-628`) — so `betas.energy * energyMovePct` is always `0`. The source comment at `:54-58` confirms "the energy leg has no on-farm ticker yet and prices at 0 (Lane A follow-up)". Consequences for this persona: diesel's `0.6` energy beta, fertilizer's `0.25`, chemical's `0.15` and feed's `0.05` can never move a quote; only the commodity leg is live. [[lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep]]
- The energy coefficients are therefore **advertised-but-dead data**, not merely uncalibrated: a provider reading `MACRO_COUPLING_BETAS` would reasonably expect an energy rally to move diesel 6× as much as the commodity leg, and it does not.
- No test reference to `macroAdjustedUnitPriceCents` was found in the audited tree (the symbol appears only in `input-market.ts`, `prompts/64-65`, and [[lat.md/machinery-labor]]); there is no regression asserting that either leg reaches a cash-posted cost. The environment EIO fault may hide additional files, so this is recorded as a coverage gap, not proof of total absence.

## How to fix

1. Add a seeded energy reference (a dedicated `energy` RNG stream in `src/farmbench/core/rng.ts`, analogous to the `markets` stream used at `input-market.ts:562-565,634-640`) and compute an `energyMovePct` from it each order day.
2. Pass that value as the fourth argument at `input-market.ts:624-628` so `betas.energy` actually multiplies a non-zero move; add a fixed-seed test that an energy-only move changes the diesel quote and the `cash` posting in `placeInputOrder`.
3. If the energy ticker is intentionally deferred, **remove the energy coefficients from the published table** and correct the doc comment at `:54-58` so the tool surface does not advertise a leg that cannot fire. [[lat.md/validity#Calibration and performance]]

## Evidence

`input-market.ts:28-43,54-58,79-102,624-628`; catalog `price_index` keys in `products/{fertilizer,fuel,crop_protection,feed}.json`; no energy-move caller anywhere in `src/` (all `energyMovePct` occurrences are the parameter declaration, the finite check, the formula and the default at `input-market.ts:83,86,95`). Runtime seeded probe unavailable (environment EIO), see folder README.
