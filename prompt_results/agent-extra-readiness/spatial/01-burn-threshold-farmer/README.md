# Burn-threshold farmer — agent-readiness audit

**Lens:** per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage.
**Persona:** an AI agent playing a seeded 365-day season through the public tool registry, applying
fertilizer/spray via work orders and comparing a half-field, high-rate pass against the legacy
whole-field result at the same total rate. No live model provider was invoked.

**Verdict: READY-WITH-GAPS (correct math, weak settlement wiring and weak observability).**
The N/P/K and spray burn curves are one shared authority (`burnFactorsForSoil`,
`spatial-nutrients-spray-health.ts#burnFactorsForSoil`) used by both the scalar field path
(`crop-nutrients.ts#applyCropNutrientUptake`) and the live per-cell grid kernel
(`spatial/kernels.ts#nutrientCellTick`); burns are evaluated per cell and untouched cells stay at
neutral quality 1, so no mean-dilution occurs. The zone/cell application helpers **are** reached
from tool-driven work orders through the scheduler's D/E zone-complete commit. What is broken for
the agent: the realized **zoned** harvest settlement never applies the closed per-cell quality,
the partial-coverage rate cap is inert in production, and the agent cannot see per-cell burn state
or the burn receipt through any tool.

## Evidence labels

- **source-verified** — read in this checkout; every finding carries a file/symbol pair and its live-caller chain.
- **committed-artifact** — read from a checked-in doc/test/catalog file.
- **runtime-probed** — none. Per operator instruction the fixed-seed dispatcher probe and all tests were **not** run; runtime behavior was not re-probed. All conclusions are static file/symbol evidence.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Whole-field soil scalars + zone rows + grid geometry visible; per-cell nutrient/spray/qDay not. |
| 2 | Threshold table | [02-threshold-table.md](02-threshold-table.md) | Constants are one authority (P/K deliberately recalibrated); table is dashboard-only. |
| 3 | Burn evaluation | [03-burn-evaluation.md](03-burn-evaluation.md) | Per-cell burn fires at the same locked thresholds; no field-mean dilution. |
| 4 | Partial coverage | [04-partial-coverage.md](04-partial-coverage.md) | No-dilution holds via zone isolation; documented rate cap is inert at commit (fraction = 1). |
| 5 | Live callers | [05-live-callers.md](05-live-callers.md) | `burnFactorsForSoil` has live tool-driven callers; `spatialNutrientSprayThresholdTable` has only a dashboard caller; several doc-named helpers are dead. |
| 6 | Ruleset gating | [06-ruleset-gating.md](06-ruleset-gating.md) | Grid requires grid ref + zones (present on every default field); gating absent from agent-facing tool descriptions. |
| 7 | Damage settlement | [07-damage-settlement.md](07-damage-settlement.md) | Burn lowers `qDay`/growing-book NAV; zoned harvest realization ignores it. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Burn receipt and half-field parity exist in state/dashboard, not on the agent tool surface. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Resolved since prior audit

The prior report in this folder (dated 2026-12-16) was treated as a historical lead only. Verified
resolved or superseded in the current source:

- **Half-field parity test now exists** (prior F5): `tests/unit/engine/zone-commit-grid-delta.test.ts`
  pins "a half-field fertilizer pass lifts and burns the worked strip only" plus the burn receipt.
- **Threshold table test strengthened** (prior F3): `tests/unit/engine/spatial-nutrients-spray-health.test.ts`
  now pins the constants and asserts the table values contain them.
- **Zone/cell application helpers are live** (supersedes the suspected dead seam): `crop-zone-commit.ts`
  calls `applyFertilizerToZones`/`applySprayToZones`/`applyManureToZones`/`applyLimeToZones` from the
  scheduler's D/E commit; grid deltas write zone-commit truth (including spray deposit) into cell rasters.
- **`sprayDepositCell` is not advisory-only in current code**: `grid-tick.ts#applyGridTickToState` calls it
  and `crop-zone-commit.ts#writeZonePlots` seeds the deposit raster from spray work orders. The
  lat.md sentence claiming no live caller is now stale.
- Still open and re-verified: no per-cell/burn-receipt agent readout (prior F2); zone cell listing
  misattributes all field cells to the requested zone (prior F1); grid gating missing from tool
  descriptions (prior F4).
