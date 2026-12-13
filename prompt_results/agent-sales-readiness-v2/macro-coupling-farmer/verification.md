# Verification - macro-coupling farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `MACRO_COUPLING_BETAS` has real commodity and energy values
  (`src/farmbench/engine/input-market.ts:59-66`); the catalog manifest declares
  both `energy` and `commodity` correlation
  (`src/farmbench/catalog/data/products/manifest.json`).
- `macroCouplingReadout` returns `energyMovePct: 0` literally
  (`input-market.ts:81`).
- `macroAdjustedUnitPriceCents` defaults `energyMovePct` to 0 (`:123`); all
  three callers omit it (`:770-774`,
  `src/farmbench/tools/registry/market-input-quote.ts:91-95`,
  `src/farmbench/engine/machinery.ts:1518-1522`).
- `commodityReferenceMovePct` reads the live corn close and profile base
  (`input-market.ts:762-769`; `markets.ts:651-653`), and the close comes from
  the evening `stepMarketPrices` (`markets.ts:574-647`), recorded by
  `recordMarketClose` (`markets.ts:79-95`, caller `market-system.ts:516-522`).
- `FSA_CALIBRATED_REFERENCE_CENTS` is not referenced by any coupling caller
  (only `fsa.ts:103-104`, `programs.ts:283`, `registry/programs.ts:191`).
- `order_input` exposes no caller price; the dispatcher echoes source-derived
  price args (`src/farmbench/runner/dispatcher.ts:162-188`,
  `src/farmbench/tools/input-schema-fallbacks.ts:783-813`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- Actual cash/NAV delta at seed 1 over 365 days (needs the harness).
- Any energy-leg effect, because the leg is inert by construction.

## Commands / queries used

- `grep -rn "MACRO_COUPLING_BETAS|commodityReferenceMovePct|macroAdjustedUnitPriceCents|energyMovePct" src`
- `grep -rn "FSA_CALIBRATED_REFERENCE_CENTS" src`
- Direct reads of `input-market.ts`, `market-input-quote.ts`, `machinery.ts`,
  `markets.ts`, `calibrated-finance.ts`, `fsa.ts`, `programs.ts`,
  `inputs.ts`, `market-input-read.ts`, `dispatcher.ts`,
  `input-schema-fallbacks.ts`, plus the product catalog JSON.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
