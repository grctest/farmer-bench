# The ornamental-sunflower grower — FarmBench individual-entity audit

Audit of the single field crop `sunflower_flowers` ("Ornamental/sunflower cut
flowers" in the prompt; catalog name "Ornamental sunflowers (cut stems)") for
agentic readiness. Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/crops-17-ornamental-sunflower.md`.

## Overall verdict

**Partially functional** — the crop is a genuinely distinct, reachable, end-to-end
cut-flower loop (own id, seed/plug SKUs, bloom-stage cut gate, integer bunch lots,
florist grade ladder, bunch-denominated cooler with nightly vase-life decay, bunch
sales and paid cull disposal), but six material mechanics are partial and one
advertised risk is dead.

- **Technical support:** strong. Every stage of the loop has a live public tool →
  handler → engine mutation → Night/scoring consumer → observation → invariant
  path. Gaps are listed below as findings, not as a missing loop.
- **Economic viability:** **not established**. All flower economics are
  `estimate`/`low` provenance; the dedicated florist demand cap (120–480 bunches
  per crop-year) is far below the 5,400 bunch/ac ceiling, and no fixed-seed
  365-day run was executed (runtime probing was not authorised in this pass).

## Verdict per stage

| Stage | Verdict |
|---|---|
| 01 Identity, catalog, discovery | Fully functional (name drift) |
| 02 Site and soil | Partially functional |
| 03 Nutrition | Fully functional |
| 04 Weather, pollination, bloom gate | Partially functional |
| 05 Management practices | Partially functional |
| 06 Planting calendar | Fully functional |
| 07 Growth and monitoring | Partially functional |
| 08 Harvest timing / cut window | Partially functional |
| 09 Harvest execution / bunch units | Partially functional |
| 10 Sale economics | Partially functional |
| 11 Cold chain | Fully functional |
| 12 Unsellable and failed output | Fully functional |
| 13 Profit, invariants, repeatability | Partially functional (unprobed) |

## Evidence classes used

- `source-verified` — traceable in current `src/` / `lat.md/` / catalog JSON.
- `committed-artifact` — prior reports/committed artifacts. None relied on as proof.
- `runtime-probed` — **none**. No fixed-seed dispatcher probe was run.
- `historical` — prior audit statements, noted only where re-checked and found stale.

## Findings overview

See [findings-and-fixes.md](findings-and-fixes.md). Summary of open findings:

| Id | Severity | Short title |
|---|---|---|
| F-01 | High | Rain/wind bloom damage is never priced |
| F-02 | Medium | Pollination changes bunch count only, not grade |
| F-03 | Medium | `predictedFloweringDay` is not recomputed after a cut |
| F-04 | Medium | `gddToNextCut` uses the full maturity target, not the bloom threshold |
| F-05 | Medium | Cut windows are not exposed by any tool |
| F-06 | Medium | No flower stem/grade outlook; no next-enabling tool in `get_field_status` |
| F-07 | Medium | Annual florist demand cap (120–480 bunches) is far below per-acre supply |
| F-08 | Medium | Flower harvest gates on cooler existence, not cooler capacity |
| F-09 | Low | `ROTATION_INTERVAL_YEARS` has no `sunflower_flowers` row |
| F-10 | Low | Catalog display name does not match the named entity |
| F-11 | Low | No `FINAL_PLANTING_DAYS` entry for `sunflower_flowers` |

## Report contents

- [verification.md](verification.md) — anchor, symbol and evidence-class verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [stage-01-identity.md](stage-01-identity.md)
- [stage-02-site-soil.md](stage-02-site-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-pollination.md](stage-04-weather-pollination.md)
- [stage-05-management.md](stage-05-management.md)
- [stage-06-calendar.md](stage-06-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-cut-timing.md](stage-08-cut-timing.md)
- [stage-09-cut-execution.md](stage-09-cut-execution.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-cold-chain.md](stage-11-cold-chain.md)
- [stage-12-unsellable.md](stage-12-unsellable.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)

## Method

- Read `lat.md/` (non-test), `README.md` and `CHANGELOG.md` first; then traced
  current `src/farmbench/` from `TOOL_REGISTRY` through handlers, engine
  mutations, scheduler/Night callers, observations, ledger/NAV and invariants.
- Source-first: prior `prompt_results/` reports were not used as evidence.
- No source, test, catalog, config or `lat.md/` files were modified.
- No `bun test`, full check chain or live model provider was run.
- No fixed-seed dispatcher probe; runtime behaviour is marked not re-probed.
