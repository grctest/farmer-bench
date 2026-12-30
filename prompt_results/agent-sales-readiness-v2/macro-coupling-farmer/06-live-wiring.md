# Stage 6 — Live wiring of the coupling

## Operational question

Is the input-market quote path actually called during the season, not just an
exported helper?

## Ring-by-ring caller audit

Every helper the prompt names has a live caller reachable from the public tool
registry:

| Helper | Live caller chain (source-verified) |
|---|---|
| `input-market.ts#MACRO_COUPLING_BETAS` | `macroAdjustedUnitPriceCents` ← `inputMarketQuote` ← `get_input_market`; and ← `placeInputOrder` ← `order_input`; and ← `dieselQuoteCentsPerL` ← `refuel` / scheduler work-order fuel cost / observation |
| `input-market.ts#commodityReferenceMovePct` | `markets.ts#get_input_market` handler; `input-market.ts#placeInputOrder`; `machinery.ts#dieselQuoteCentsPerL` |
| `input-market.ts#macroAdjustedUnitPriceCents` | `market-input-quote.ts#inputMarketQuote`; `input-market.ts#placeInputOrder`; `machinery.ts#dieselQuoteCentsPerL` |
| `input-market.ts#macroCouplingReadout` | `inputMarketQuote` (quote payload) and `placeInputOrder` (order payload) |
| `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS` | `engine/fsa.ts`, `engine/programs.ts#FSA_PLC_REFERENCE_CENTS`, `tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS` — **not** the coupling path |
| `markets.ts#marketPrice` | `engine/fsa.ts`, `engine/programs.ts`, `engine/marketing-contracts.ts`, `engine/lease-engine.ts`, `tools/registry/markets.ts` and 70+ other callers; the coupling reads `state.market.pricesCents` directly, which is the same close `marketPrice` returns |
| `observe.ts#buildObservation` | `tools/registry/observe.ts#get_observation`; `runner/delegation.ts`; `_elysia/app/src/sessions/observation.ts`; `validity/performance.ts` |
| `observe-views.ts#buildSalesObservationSlices` | `buildObservation` → `get_observation.sales` |
| `tools/input-schema-fallbacks.ts` | `registry.ts` fallback schema assembly for permissive tools; `runner/tool-validation.ts#validateToolArgs` boundary |

## Live wiring detail

### Input-market quote path (the read surface)

`get_input_market` → `markets.ts#marketsToolEntries` (order 74) →
`inputMarketQuote(state, product, suppliers, activeShocks, commodityMove)`
→ `macroAdjustedUnitPriceCents(...)` and `macroCouplingReadout(...)`.
The handler derives `commodityMove` from `state.market` once and passes it to
all 73 catalog products. `tests/unit/engine/enh-input-market-honesty.test.ts`
asserts the same path returns the exact authority quote.

### Order path (the settlement surface)

`order_input` → `inputs.ts#inputsToolEntries` (order 51) →
`placeInputOrder(...)` → `commodityReferenceMovePct` →
`macroAdjustedUnitPriceCents` → seeded supplier shock → supplier standing
multiplier → bulk discount → ledger posting. There is no other order writer
(`rg "placeInputOrder\(" src` returns only the tool handler), so every input
purchase passes through the coupling.

### Work-order fuel path (the operating surface)

`dieselQuoteCentsPerL` is called from:

- `src/farmbench/engine/scheduler/index.ts` (work-order fuel cost posting)
- `src/farmbench/tools/registry/inputs.ts` (yard refuel)
- `src/farmbench/tools/registry/machinery-logistics.ts` (fuel logistics)
- `src/farmbench/engine/observe.ts` (`fuel.quoteCentsPerL` in observation)

So the macro leg reaches fuel burned by actual field operations, not only the
input order board.

### Observation path

`buildObservation` calls `buildSalesObservationSlices` and populates `sales`.
The `sales` slice's `saleableLots[].netQuoteCentsPerUnit` comes from the live
market close plus buyer standing, not from the input board; that is correct —
the coupling is an input-price mechanic, not a produce-price mechanic.

## Runtime-probed evidence (seed 1)

- `probes/probe-macro-quote-order.seed1.out`: at day-6 morning the live
  dispatcher quote and a real `order_input` both show `commodityMovePct:
  3.26` and `unitPriceCents: 56`; cash falls by the exact order cost.
- `probes/probe-macro-energy-leg.seed1.out`: 18 indexed products expose the
  live `betaCommodity`/`betaEnergy` fields and `energyMovePct: 0`.
- `probes/probe-macro-season-series.seed1.out`: the same live helpers over 365
  seeded evening closes move fertilizer 52–57 and chemical 1793–1893.

## What is broken or missing

1. **No dead helper on this seam.** Unlike some audit targets, every named
   macro helper has a live caller; the defect is the zeroed energy argument,
   not an unwired function.
2. **The diesel path is only weakly observable** because the commodity beta is
   0.1 and the energy beta is never applied (see stage 2), so work-order fuel
   costs barely move with macro signals.
3. **`get_input_market` shares `commodityMove` computed once per call** — this
   is correct, but the handler has no way to pass a caller-supplied move; any
   such arg is rejected by the fallback schema (verified in
   `probe-macro-caller-price.seed1.out`).

## How to fix

- Wire the energy move through `get_input_market` → `inputMarketQuote` →
  `macroAdjustedUnitPriceCents` and through `dieselQuoteCentsPerL` and
  `placeInputOrder`, so the one diesel authority is energy-aware too.
- Keep the single `commodityReferenceMovePct` helper; do not fork a second
  calculation on the quote read.

## Evidence

- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market`)
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`)
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`
- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`
- `src/farmbench/engine/scheduler/index.ts` (fuel cost posting)
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
- `probes/probe-macro-quote-order.seed1.ts` / `.out`
- `probes/probe-macro-energy-leg.seed1.ts` / `.out`
- `probes/probe-macro-season-series.seed1.ts` / `.out`
- `lat.md/tool-catalog.md` — Markets and logistics; Observation and memory
- `lat.md/validity-evidence.md` — Authority evidence

