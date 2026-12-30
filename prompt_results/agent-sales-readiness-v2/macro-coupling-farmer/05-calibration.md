# Stage 5 — Calibration baseline

## Operational question

Does `FSA_CALIBRATED_REFERENCE_CENTS` provide a calibrated baseline that the
macro coupling builds on?

## Answer

**No.** The macro coupling does not read `FSA_CALIBRATED_REFERENCE_CENTS`.
Its reference baseline is `state.market.priceProfiles[crop].basePriceCents`,
which is initialised from the catalog crop `base_price` in
`src/farmbench/engine/scenario.ts#buildStartingState` (line 637) and is
tagged `source: "estimate"`, `confidence: "low"` in the crop catalog
(e.g. `src/farmbench/catalog/data/crops/corn.json` lines 94–97).

`FSA_CALIBRATED_REFERENCE_CENTS` lives in
`src/farmbench/engine/calibrated-finance.ts` (line 291) and is consumed only
by the FSA / ARC-PLC program path:

- `src/farmbench/engine/fsa.ts` (reference price for the FSA readout, line 98)
- `src/farmbench/engine/programs.ts#FSA_PLC_REFERENCE_CENTS`
- `src/farmbench/tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS`

No `commodityReferenceMovePct`, `macroAdjustedUnitPriceCents` or
`MACRO_COUPLING_BETAS` call site references it.

## Runtime-probed evidence (seed 1)

`probes/probe-macro-calibration.seed1.ts` / `.out`:

| Crop | Coupling base (`priceProfiles`) | FSA calibrated reference | Delta |
|---|---|---|---|
| corn | 460 | 442 | +4.07% |
| soybean | 1150 | 1071 | +7.38% |
| winter_wheat (wheat profile) | 600 | 635 | −5.51% |
| oats | 400 | 240 | +66.67% |

Demonstrated move at corn 475:

- coupling baseline: `(475 − 460) / 460 = +3.26%`
- FSA baseline: `(475 − 442) / 442 = +7.47%`

So the same physical corn price produces a materially different "commodity
move" depending on which baseline a reviewer assumes. Today the coupling uses
the low-confidence catalog estimate and the calibrated table sits unused on
this path.

## What works

- Both tables exist, are exported, are type-checked and are documented.
- FSA references are live on the program readout/settlement path
  (`tests/unit/engine/v3-finance-wiring.test.ts`,
  `tests/unit/engine/fsa-arc-plc-night.test.ts`), so the gap is specific to
  the macro coupling seam.
- The crop profile base is a real seeded market anchor (the market price
  retains to the same base over the year).

## What is broken or missing

1. **Two calibration authorities, one path.** A macro-coupled agent has no
   way to know the coupling uses the catalog estimate; `basePriceCents` is
   published on the quote but its provenance is `estimate/low`, not the FSA
   calibrated value. This is a calibration ambiguity on the exact seam this
   audit is about.
2. **`FSA_CALIBRATED_REFERENCE_CENTS` covers only four crops** (corn, soybean,
   winter_wheat, oats), so even if wired it cannot anchor all crop profile
   bases (`barley`, `sorghum`, `canola`, `alfalfa`, etc. have no FSA row).
3. **The beta table itself is not calibrated or registered** — see
   [02-beta-table.md](02-beta-table.md) and finding F-03. The manifest still
   lists `input-index-coefficients` as an open calibration requirement.

## How to fix

- Pick one authority. Either (a) document explicitly in
  `lat.md/marketing-channels.md#Product quote` and in the quote payload
  (`basePriceProvenance`) that the coupling baseline is the catalog crop
  profile, and expose `basePriceProvenance` on `get_input_market` (the
  product `basePriceProvenance` is published but the corn profile provenance
  is not), or (b) derive the coupling baseline from a calibrated reference
  table (extend `FSA_CALIBRATED_REFERENCE_CENTS` or add a dedicated calibrated
  input-index baseline) and pass it into `commodityReferenceMovePct`.
- Add a calibration band + provisional register row for the betas so the
  calibration report counts the coupling as covered.

## Evidence

- `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`
- `src/farmbench/engine/fsa.ts` (reference read)
- `src/farmbench/engine/programs.ts#FSA_PLC_REFERENCE_CENTS`
- `src/farmbench/tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS`
- `src/farmbench/engine/scenario.ts#buildStartingState` (market base)
- `src/farmbench/catalog/data/crops/corn.json` (economics provenance)
- `probes/probe-macro-calibration.seed1.ts` / `.out`
- `lat.md/catalog-domains.md` — Products, markets, and finance
- `lat.md/validity.md` — Calibration and performance

