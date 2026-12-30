# Stage 2 — Beta table and the hard-coded zero energy leg

## Operational question

Does `MACRO_COUPLING_BETAS` define real per-input betas, and is the energy leg
hard-coded to zero (the named suspect seam)?

## Verified beta table

`src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS` is a frozen table
with four input price indices:

| Index | Commodity beta | Energy beta | Live energy move | Commodity move applied |
|---|---|---|---|---|
| `fertilizer` | 0.35 | 0.25 | **0** | corn deviation |
| `chemical` | 0.20 | 0.15 | **0** | corn deviation |
| `diesel` | 0.10 | 0.60 | **0** | corn deviation |
| `feed` | 0.45 | 0.05 | **0** | corn deviation |

- Every beta is a real finite number (`source-verified`).
- The energy coefficient is **defined but never applied**: the live
  `macroAdjustedUnitPriceCents` call sites pass only three arguments
  (`commodityMovePct`), so `energyMovePct` defaults to `0`:
  - `src/farmbench/engine/input-market.ts#placeInputOrder` (line 770)
  - `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` (line 91)
  - `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (line 1525)
- The readout helper hard-codes the value:
  `src/farmbench/engine/input-market.ts#macroCouplingReadout` returns
  `energyMovePct: 0` for every index.

## Runtime-probed evidence (seed 1)

`probes/probe-macro-energy-leg.seed1.ts` / `.out`:

- 18/18 indexed live quotes publish `energyMovePct: 0`.
- `betaEnergy` is non-zero on every one of those quotes (0.25 / 0.15 / 0.60 /
  0.05), so the published term is a promise the engine never keeps.
- Quantified gap at a +10% energy move (same corn move 3.26%):
  - fertilizer 55 → 56 live vs 57 with an energy leg (1c);
  - chemical 1850 → 1862 live vs 1890 (28c);
  - diesel 120 → 120 live vs 128 (8c);
  - feed 38 → 39 live vs 39 (0c).

The `market-input-quote` docs are honest about this
(`lat.md/marketing-channels.md`: "Indexed products currently publish
`energyMovePct: 0` because no energy ticker exists"), so the seam is a known
incompleteness rather than a hidden lie — but for a **macro-coupled farmer**
it is the central gap: diesel (energy beta 0.60) and chemical (energy beta
0.15) respond only to the weak corn commodity betas.

## Additional gap (registration)

`MACRO_COUPLING_BETAS` is not in
`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, has no entry in
`src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`, and the product
manifest explicitly still lists `input-index-coefficients` under
`unpriced_requirements` (`src/farmbench/catalog/data/products/manifest.json`).
The comment in `input-market.ts` calls the coefficients "provisional …
pending external review", but no register row, owner, tolerance or band
tracks them. That means provenance/calibration coverage cannot tell a
reviewer that the four numbers are unverified.

## What works

- The random/deterministic structure is clean: betas are pure constants and
  the helper `macroAdjustedUnitPriceCents` applies
  `base * (1 + (betaCommodity * commodityMovePct + betaEnergy *
  energyMovePct) / 100)`, floors at 1 cent and throws on non-finite moves.
- Unindexed products (`price_index: null`) pass through unchanged, and unknown
  indices pass through unchanged (`tests/unit/engine/input-macro-stockout.test.ts`).
- The quote readout publishes the exact beta terms used, so an agent can
  reproduce the math.

## How to fix

1. Introduce an energy reference series (e.g. a seeded `energy` index or a
   diesel ticker close in `MarketState`) and pass its percentage move as the
   fourth argument at the three call sites; publish the real `energyMovePct`
   from `macroCouplingReadout`.
2. Alternatively, if no energy ticker is in scope, set the `energy` betas to
   `0` and delete the `betaEnergy`/`energyMovePct` promise from the readout
   (or keep the field but publish `energyMovePct: null` with
   `energyLegWired: false`), so the published term is never misleading.
3. Register the coefficients in `PROVISIONAL_REGISTER` with owner and
   tolerance and add a calibration band (or cite the manifest requirement).

## Evidence

- `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS`
- `src/farmbench/engine/input-market.ts#macroCouplingReadout`
- `src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents`
- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`
- `probes/probe-macro-energy-leg.seed1.ts` / `.out`
- `lat.md/marketing-channels.md` — Product quote
- `lat.md/machinery-labor.md` — Inputs and upkeep

