# The macro-coupling farmer — agentic readiness audit

Audit of `prompts/sales-prompts/06-macro-coupling-farmer.md` against the
current `src/` and `lat.md/` tree on 2026-12-28. The lens is narrow: whether
beta pass-through from commodity prices into input quotes is exposed,
reachable, functional and correctly settled through the public tool surface
over a full 365-day season — including the named suspect seam of a hard-coded
zero energy leg.

## Post-implementation verdict (2026-12-31)

**Pass.** All audit findings are implemented and verified: input quotes publish the catalog-derived commodity baseline and registered provenance, macro betas are registered provisional data with a calibration band, the energy betas are explicitly zero with the rationale documented, the observation surfaces the newly harvested lot and buyer terms, bulk quote previews match the ordered tier, and rejected macro keys are named. Regression suite `tests/unit/engine/macro-coupling-readiness.test.ts` passes 6/6. F-09's one-year structural horizon is documented. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

### Original audit verdict (2026-12-28, pre-fix)

**Conditional pass — the commodity-leg coupling is live, observable and
settles real cash and inventory/NAV, but the energy leg is hard-coded to zero
and the calibration baseline is split.**
- Technical support: **7/7** prompt anchors resolve with live caller chains
  (0 zero-caller symbols).
- Runtime-probed (seed 1): `get_input_market` quote, `order_input` settlement,
  delivery into inventory, `sell_spot` rejection and honest sale were all
  exercised; the macro-adjusted price is the price that debits cash.
- 365-day evidence: seeded full-year series (derived), committed 365-day
  reference artifact (seed 1: NAV 12,064,668, profit −23,045,970,
  harvestedCropLots 0) and the season-extreme dispatch probe; the interactive
  day loop is ~8.7 s/day on this machine.
- Material defects: F-01 High (energy leg dead), F-02/F-03/F-04/F-05/F-09
  Medium (calibration split, beta registration, no combined read, hidden
  saleable lot, one-year horizon harvest 0), F-06/F-07/F-08 Low — see
  [findings-and-fixes.md](findings-and-fixes.md).

## Verdict after implementation (2026-12-31)

**Pass.** The audit verdict above is the 2026-12-28 snapshot; every finding
has since been implemented and verified, or, for F-09, resolved by the
documented one-year horizon limit.

- F-01: energy betas are explicitly zero until an energy ticker exists, the
  readout publishes zero and documents it; no dead coefficient is advertised.
- F-02/F-04: `get_input_market` and each quote publish `commodityReference`
  (`crop`, `priceCents`, `basePriceCents`, `movePct`, `basePriceProvenance`)
  naming the catalog corn profile as the baseline.
- F-03: `macro-coupling-betas` has a provisional register row, a source row, a
  calibration band, a default calibration observation, and the manifest
  `input-index-coefficients` requirement is closed.
- F-05/F-06/F-07: saleable lots are ranked before slicing with a dropped
  count; `buyerTerms` publishes from persisted standing even with no
  counterparty rows; `get_input_market` accepts a quantity preview.
- F-08: rejected unknown arguments are named by path and `unsupportedArgs`.
- F-09: the committed one-year reference remains `harvestedCropLots: 0` by
  design; the one-year structural horizon limit is documented in
  `lat.md/validity-evidence.md`.

Evidence: `probes/probe-macro-impl-verify.seed1.out` and the new
`tests/unit/engine/macro-coupling-readiness.test.ts` suite; results in
[verification.md](verification.md).

## Report contents

- [README.md](README.md) — this index
- [verification.md](verification.md) — source anchors, live-caller chains and probe index
- [01-orientation.md](01-orientation.md) — seeing commodity prices and input quotes together
- [02-beta-table.md](02-beta-table.md) — `MACRO_COUPLING_BETAS` and the zeroed energy leg
- [03-reference-move.md](03-reference-move.md) — `commodityReferenceMovePct` from the evening close
- [04-adjusted-quote.md](04-adjusted-quote.md) — `macroAdjustedUnitPriceCents` over the supplier quote
- [05-calibration.md](05-calibration.md) — `FSA_CALIBRATED_REFERENCE_CENTS` vs the coupling baseline
- [06-live-wiring.md](06-live-wiring.md) — live callers for every named helper
- [07-caller-price-rejection.md](07-caller-price-rejection.md) — caller prices rejected, engine quote wins
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed cash, NAV and 365-day evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Evidence classes

- `doc-verified` — root `README.md` and the non-test `lat.md` docs relevant to
  this lens (enterprise-economics, catalog-domains, validity, validity-evidence,
  marketing-channels, machinery-labor, events-markets, simulation,
  tool-catalog, tools, tool-plumbing, tool-domains, state-model,
  season-workflows, finance).
- `source-verified` — symbol present, exported, traced to a live caller.
- `derived` — seeded pure-helper result (365-day evening-close series).
- `runtime-probed` — fixed-seed (`seed 1`) dispatcher runs through the public
  tool surface; scripts and captured output in `probes/`.

## Probe index (seed 1)

| Probe | Result |
|---|---|
| `probes/probe-macro-orientation.seed1.ts` | day 2: corn 462 / base 460 → move 0.43; 73 quotes; no combined read; harvested-lot slice hidden |
| `probes/probe-macro-quote-order.seed1.ts` | day-5 close: corn 475 → move 3.26; fertilizer 56; real orders debit cash 113,010; delivery in inventory |
| `probes/probe-macro-caller-price.seed1.ts` | macro keys rejected `VALIDATION_ERROR`; `priceCents` echoed; `sell_spot` forged price refused; honest sale at 475 |
| `probes/probe-macro-energy-leg.seed1.ts` | 18/18 indexed quotes `energyMovePct: 0`; energy betas non-zero; +10% energy gap quantified |
| `probes/probe-macro-calibration.seed1.ts` | coupling base 460 vs FSA 442; at 475 coupling move 3.26% vs FSA 7.47% |
| `probes/probe-macro-season-series.seed1.ts` | 365 seeds: corn 389–514; move −15.43%..+11.74%; 309 days ≥1% |
| `probes/probe-macro-year-extremes.seed1.ts` | day 117 high (fertilizer 57, real order) and day 230 low (52) from seeded closes |
| `probes/probe-macro-reference-year.seed1.ts` | committed seed-1 365-day scripted year: NAV 12,064,668, profit −23,045,970, harvestedCropLots 0 |

## Method

- Evidence classes are recorded per claim; no `runtime-probed` claim is made
  without a script and captured output in `probes/`.
- Every `src/...ts#symbol` cited was checked for file presence, symbol
  presence, export status and a live caller chain in `src/`.
- Every `lat.md/...` path and heading anchor cited was checked against the
  current documentation tree.
- Probes use the public dispatcher (`createRun` + `createSession` +
  `invokeTool`) and fixed seed `1`; they do not modify `src/`, tests, catalogs,
  config or `lat.md/`.

