# Verification - macro-coupling farmer

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized;
  lat CLI not installed).

## Verified in source

- `MACRO_COUPLING_BETAS` has real commodity and energy values
  (`src/farmbench/engine/input-market.ts:59-66`).
- `macroCouplingReadout` returns `energyMovePct: 0` literally
  (`input-market.ts:81`).
- `macroAdjustedUnitPriceCents` defaults `energyMovePct` to 0
  (`input-market.ts:123`) and every caller omits it (`:770-774`,
  `src/farmbench/tools/registry/market-input-quote.ts:93-97`,
  `src/farmbench/engine/machinery.ts:1355-1359`).
- `commodityReferenceMovePct` is fed the real corn close and profile base
  (`input-market.ts:762-769`; `src/farmbench/engine/markets.ts:498-577`).
- `FSA_CALIBRATED_REFERENCE_CENTS` is not referenced by any coupling caller
  (only `fsa.ts:103-104`, `programs.ts:286`, `registry/programs.ts:185`).
- `order_input` exposes no caller price; the quote is engine-derived
  (`src/farmbench/tools/registry/inputs.ts:395-418`).

## Could not verify

- Actual cash/NAV delta at seed 42 over 365 days (needs the harness).
- Any energy-leg effect, because the leg is inert by construction.

## Commands / queries used

- `rg "macroAdjustedUnitPriceCents|commodityReferenceMovePct|MACRO_COUPLING_BETAS|macroCouplingReadout" src`
- `rg "FSA_CALIBRATED_REFERENCE_CENTS" src/farmbench`
- Direct reads of `input-market.ts`, `market-input-quote.ts`, `machinery.ts`,
  `markets.ts`, `calibrated-finance.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
