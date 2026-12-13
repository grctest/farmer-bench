# Stage 3 - Engine price curve

Trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive
a real quote?

## What works

- `defaultCullPriceCentsPerHead`
  (`src/farmbench/engine/livestock-breeding.ts:148-171`) prices weight (herd
  average or species default) × per-kg price (caller-capped or species default)
  with a condition-score factor through `cullValueCents` (`:90-100`). Live
  callers include `liveSaleListedPriceCentsPerHead`
  (`src/farmbench/tools/livestock/registry-livestock.ts:2547-2585`), the
  observation cull slice (`src/farmbench/engine/observe-views.ts:1126-1147`),
  `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:1048`) and the
  processor cull quote (`src/farmbench/engine/livestock-processing.ts:1080`).
- `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1439-1490`)
  applies class multipliers (prime 1, open cow 0.72, dairy 0.6, aged sow 0.4,
  spent hen 0.25, lame ewe 0.55) and a 5%/month lateness slide capped at 50%.
- On `manage_livestock action=sell` the curve **is** the settlement price:
  `curve = cullPriceCurve(...)` then `settledCullPrice` then welfare/procedure
  multipliers (`registry-livestock.ts:2781-2810`).

## What is broken or missing

- **`cull_livestock` bypasses the curve.** Its price is
  `defaultCullPriceCentsPerHead(...)` with no `cullPriceCurve`, no months-late
  discount and no cull-class multiplier
  (`src/farmbench/tools/registry/animal-care.ts:1048-1075`); the cull class is
  computed only for an advisory (`:1105-1125`). The same animal pays the full
  prime base there but 0.6x (dairy) on `sell`.
- **The base per-kg table is an engine literal**, not catalog-backed:
  `DEFAULT_CULL_PRICE_CENTS_PER_KG` (`livestock-breeding.ts:131-140`) has no
  provisional register row or calibration band.
- **`cullQuoteForHerd` ignores its `_state` argument** except for the clock
  (`registry-livestock.ts:2588-2620`), so it cannot reflect market context.
- **The curve's lateness source is self-reported only** (caller can worsen,
  never improve - `registry-livestock.ts:2765-2775`), with no verified date.

## How to fix

1. Call `cullPriceCurve` in `cull_livestock` too (or route it through
   `sellLivestock`).
2. Move `DEFAULT_CULL_PRICE_CENTS_PER_KG` into the catalog or provisional
   register with calibration bands.
3. Make `cullQuoteForHerd` use the market/state it is passed.
