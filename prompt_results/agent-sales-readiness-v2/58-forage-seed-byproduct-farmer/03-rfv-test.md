# Stage 3 — RFV test

Question: does a tested RFV actually change the quote, or is the test an advisory notice?

## What works

- The test is reachable: `manage_forage` documents "test a baled lot with a delayed noisy
  result" (`src/farmbench/tools/registry-work-order-forage.ts:44`) and calls
  `testForageLot` at `:228`.
- The result is delayed and seeded: pending tests resolve on the Night pass after
  `resultDay`, with noise drawn from the `forage` stream
  (`src/farmbench/engine/forage.ts:905-914`).
- The result is applied to state: `applyForageTestResult` revalues the backing inventory
  lot (`valueCents`) and stamps `testedRfv` (`forage.ts:917-937`).
- The quote reads it: `sell_forage` takes `testedRfv ?? 100` and multiplies the catalog
  price by `clamp(rfv/100, 0.6, 1.2)` (`src/farmbench/tools/registry/markets.ts:802`,
  `:816-823`). RFV is therefore not a notice; it is a priced input.

## What is broken for an AI agent

- **The RFV test has non-positive expected value: it can only lower the price.**
  `baseRfv = lot.qualityPct ?? 80` plus at most +8 of noise (`forage.ts:911-913`), while
  `qualityPct` is capped at 100 (`forage.ts:1344`) and typical bale quality is the
  stand quality times base quality (alfalfa base 92, `forage.ts:522`, `:583-594`). The
  untested sale path defaults to `rfv = 100` (`markets.ts:802`). So an untested lot
  settles at factor 1.0, and a tested lot settles at `qualityPct/100 ± 8` — almost always
  below 1.0, after paying the 4,500-cent lab fee. Testing good hay is punished.
- The revaluation and the sale quote both scale by the same factor, so there is no
  double-charge; the defect is the level, not the composition.

## Fix

- Centre the RFV scale so that a normally good lot tests above 100 (e.g. map
  `qualityPct` through a published RFV curve where premium alfalfa is ~150), or make the
  untested default the low end (e.g. 80) so testing has upside as well as downside.
- Publish the curve as a named constant with a calibration band rather than the inline
  `rfv/100` clamp.

Evidence: source-verified (`forage.ts`, `markets.ts`).
