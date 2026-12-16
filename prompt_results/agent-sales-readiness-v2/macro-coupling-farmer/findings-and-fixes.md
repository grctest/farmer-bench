# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Energy leg is inert; diesel's 0.6 energy beta never prices

- **Where:** `src/farmbench/engine/input-market.ts#macroCouplingReadout`
  (hard-codes `energyMovePct: 0`), `#macroAdjustedUnitPriceCents` (energy term
  with default 0), `#commodityReferenceMovePct` docstring ("energy leg has no
  on-farm ticker yet"). Callers: `#placeInputOrder`,
  `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`,
  `src/farmbench/tools/registry/markets.ts` (board),
  `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`.
- **Observed:** every caller passes three arguments, so `energyMovePct` is
  always 0. The beta table advertises energy sensitivities (diesel 0.6) that
  cannot affect any quote; the readout even publishes the beta beside a
  hard-coded zero move.
- **Fix:** add an energy reference (e.g. diesel catalog base vs close, or a
  `power-system`/fuel price index) and pass `energyMovePct` at the four callers;
  or delete the energy betas and the readout field until the ticker exists so
  the table cannot imply dead sensitivity. Keep default hashes by gating on an
  explicit run-config flag if the change must be opt-in.

## F2 (Low) — FSA calibrated reference is not the coupling baseline

- **Where:** `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`
  (consumers `engine/fsa.ts`, `engine/programs.ts`) versus
  `src/farmbench/engine/input-market.ts#commodityReferenceMovePct` (denominator
  `market.priceProfiles['corn'].basePriceCents`).
- **Observed:** two corn reference prices exist with no joined check or stated
  relationship.
- **Fix:** document the split in `lat.md/enterprise-economics.md` and add an
  advisory readout comparing them; no settlement change.

## F3 (Low) — Macro betas are provisional literals without a register of their own

- **Where:** `src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS`.
- **Observed:** provenance is a docstring ("provisional pending external
  review"), no source-register row or calibration band.
- **Fix:** register the four beta rows with source and confidence, add a band,
  and expose them through `macroCouplingReadout` (already partially done).

## Non-findings (checked, no defect)

- Commodity move derives from the real evening close and the catalog base.
- The adjusted quote is applied on both read and order paths, after supply
  shocks and before standing/bulk discounts.
- No caller can supply a macro move or an input price.
