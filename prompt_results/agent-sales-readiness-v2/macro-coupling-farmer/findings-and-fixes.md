# Findings and fixes - macro-coupling farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed in this batch), so
no runtime outcome is claimed.

## MC-1 - Energy leg is inert: betas multiply a hard-coded zero (High)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts#macroCouplingReadout`
  (`:69-83`; returns `energyMovePct: 0` at `:81`),
  `#macroAdjustedUnitPriceCents` (`:119-142`; `energyMovePct = 0` default at
  `:123`); callers `src/farmbench/engine/input-market.ts:770-774`,
  `src/farmbench/tools/registry/market-input-quote.ts:91-95`,
  `src/farmbench/engine/machinery.ts:1518-1522`.
- Live-caller chain: `order_input` -> `placeInputOrder` (`src/farmbench/tools/registry/inputs.ts:395`)
  -> `macroAdjustedUnitPriceCents`; `get_input_market` -> `inputMarketQuote`
  (`src/farmbench/tools/registry/markets.ts:2020-2029`); `dieselQuoteCentsPerL`
  <- `observe.ts:248`, `scheduler/index.ts:2061`, `inputs.ts:979`,
  `machinery-logistics.ts:877`.
- Why it matters: the published energy betas (diesel 0.6, fertilizer 0.25,
  chemical 0.15, feed 0.05) never apply. Diesel - the most energy-exposed
  input and the only `diesel`-indexed product
  (`src/farmbench/catalog/data/products/fuel.json:10`) - is half-wired.
- Exact fix: derive an energy move from a published energy reference and pass
  it as the fourth argument at every call site; make `macroCouplingReadout`
  return the applied value (or `null` when unavailable).
- Positive regression:
  `macroAdjustedUnitPriceCents(1000,'diesel',0,10) > macroAdjustedUnitPriceCents(1000,'diesel',0,0)`.
- Negative regression: with `energyMovePct = 0` quotes are unchanged.

## MC-2 - One corn benchmark drives every input index (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:762-769` (always `'corn'`),
  `src/farmbench/tools/registry/markets.ts:2012-2019`,
  `src/farmbench/engine/machinery.ts:1514-1517`; betas at
  `src/farmbench/engine/input-market.ts:59-66`; helper comment declares corn
  the benchmark at `:94-98`.
- Why it matters: feed (commodity beta 0.45) co-moves with corn rather than a
  feed grain, and fertilizer/chemical co-move with corn regardless of their own
  markets. The beta is real but the reference is wrong for most indices.
- Exact fix: map each `priceIndexId` to a reference crop/commodity and use it
  in `commodityReferenceMovePct`, defaulting to corn.
- Positive regression: a soybean-only move changes the feed quote but not the
  fertilizer quote.
- Negative regression: with all crops at base, every move is 0.

## MC-3 - Seasonality is folded into the "commodity move" (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:99-112` compares the close
  with `priceProfiles['corn'].basePriceCents`; the close is generated around
  `basePriceCents * seasonalMarketFactor(day)` at
  `src/farmbench/engine/markets.ts:574-647`, with the factor spanning the
  pre-harvest premium and harvest discount (`:547-572`, constants `:478-484`).
- Why it matters: in a flat market the reported move drifts from ~+4% to ~−10%
  purely with the calendar, so input quotes are systematically inflated before
  harvest and discounted at harvest as if from market news. The agent cannot
  attribute the cost change to a price signal.
- Exact fix: measure deviation against the same-day seasonal target, or
  publish `seasonalFactor` and `marketDeviationPct` separately.
- Positive regression: with `pricesCents` equal to the seasonal target the
  move is 0 on every day.
- Negative regression: unchanged when the seasonal factor is 1.

## MC-4 - Readout hides why the energy term is zero (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts:76-83`.
- Why it matters: `energyMovePct: 0` is indistinguishable from "energy
  reference unavailable"; agents cannot tell a real zero from an unwired leg.
- Exact fix: return `null` plus a reason/status when no energy reference
  exists, and a number once wired.
- Positive regression: readout reports `null` today and a number after MC-1.
- Negative regression: a genuine zero move still reports `0`.

## MC-5 - Coupling anchor vs FSA calibrated reference is undocumented (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/calibrated-finance.ts:281-286`
  (`FSA_CALIBRATED_REFERENCE_CENTS`), used only by
  `src/farmbench/engine/fsa.ts:103-104`, `src/farmbench/engine/programs.ts:283`
  and `src/farmbench/tools/registry/programs.ts:191`; coupling uses
  `src/farmbench/engine/input-market.ts:762-769`.
- Why it matters: two price anchors for the same crop (market profile 500c vs
  FSA 442c) with no published rule for which governs which decision.
- Exact fix: document the anchor choice, or expose both in the readout; do
  not feed the FSA table into the market move (it would be non-zero at
  equilibrium).
- Positive regression: readout exposes both anchors; move stays 0 at
  equilibrium.
- Negative regression: program payments unchanged.

## Counts

Critical 0, High 1, Medium 2, Low 2.
