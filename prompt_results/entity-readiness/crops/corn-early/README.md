# The corn-early-field farmer — FarmBench individual-entity audit

Audit of the single entity **`corn_early` ("Corn (early hybrid)")** against `prompts/plan-prompt/crops-02-corn-early.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. Source-only pass: no fixed-seed dispatcher probe was executed.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (fixed-seed default; repeat seeds 2/3 not probed) |
| Ruleset | `standard` |
| Observability / detail | `full` / `herd` |
| Opening scenario | default standard opening (two zones per field) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 crop-year days (730 for rotation carry-over claims) |
| Provider | not used |

## Overall verdict

**Functional (all nine findings closed on 2026-01-01).** The original audit
verdict below is kept as the pre-fix record; see
[Implementation status](findings-and-fixes.md#implementation-status-2026-01-01)
for the fix table and the regression tests.

### Updated verdict (2026-01-01)

- **Technical support: Functional.** Every defect the audit flagged is now
  enforced in `src/` and covered by a regression: `corn_early` has a published
  replant trigger (18,000/ac floor, 32,000/ac target, day-145 deadline), an
  `unharvested_corn_early` year-boundary marker, a `get_crop_guide`
  grain-handling profile that resolves to the inherited `corn` profile, steeper
  calibrated late-planting tiers than corn, aligned catalog/engine
  disease-resistance bands, one provenance-confidence resolver that never
  assumes a sourced value, and a documented variety-selected early maturity.
  The dead `weatherYearFor` export is gone; `weatherForStateRead` is the live
  regime-aware resolver. No finding is left partially implemented or deferred.
- **Economic result: not re-probed.** No fixed-seed dispatcher probe was
  authorised or executed. The catalog/scoping arithmetic (195 bu/ac × 460¢/bu
  ceiling, 9,408¢/ac seed vs 9,800¢/ac for `corn-95rm`, 150 lb/ac N) still
  resolves from committed catalog rows; realized P&L, drying bills and grading
  outcomes were not executed.
- **One premise correction (F-05):** the tree intentionally keeps the
  provisional `RMA_CROP_PROFILES.corn_early` (day-155 final planting,
  prevented-planting 0.55). A prior corn-report fix (`CE-04`) added and asserted
  it, so the prompt's "explicitly non-RMA" wording is not supported by the
  current tree; the RMA profile is the single final-planting authority and
  `finalPlantingCoverage` voids after day 155 as published.

### Original audit verdict (2026-12-29, pre-fix)

**Partially functional.**

- **Technical support: Partially functional.** The `corn_early` catalog entity is distinct and reachable end to end — identity, 33,500 seeds/ac, 1,250 GDD (10/30 °C), 195 bu/ac ceiling, Apr 10–May 25 window, Sep 5–Oct 15 harvest, 460¢/bu, 150 lb/ac N, and the aliases to `corn` for 56 lb/bu handling, water-stress Ky, continuous-corn rotation, specialty spread, and grain handling are all source-verified at their live call sites. Three reachable identity-coverage defects remain: `corn_early` has no `REPLANT_TRIGGERS` entry, no `UNHARVESTED_HISTORY_MARKERS` entry, and `get_crop_guide` resolves its grain-handling profile by exact `crop_id`, returning `null` instead of the inherited `corn` profile.
- **Economic result: Not re-probed.** Source-derived only. The catalog/scoping arithmetic (195 bu/ac × 460¢/bu ceiling, 9,408¢/ac seed vs 9,800¢/ac for `corn-95rm`, 150 lb/ac N) resolves from committed catalog rows; realized P&L, drying bills and grading outcomes were not executed.

## Findings summary

| Id | Severity | Summary |
|---|---|---|
| F-01 | High | `REPLANT_TRIGGERS` has no `corn_early` entry — crusted/thinned hybrid stands never set `replantRecommended`; `replantTriggered('corn_early', …)` throws |
| F-02 | Medium | `UNHARVESTED_HISTORY_MARKERS` has no `corn_early` entry — a never-harvested hybrid writes no year-boundary carry-over marker |
| F-03 | Medium | `get_crop_guide` returns `handlingProfile: null`, safe-storage fallback `15.5`, `testWeight: null` for `corn_early` instead of the inherited corn profile |
| F-04 | Low | Live calibrated late-planting tiers for `corn_early` reuse corn's `0.005`/`0.015` despite the steeper legacy slope |
| F-05 | Low | `RMA_CROP_PROFILES.corn_early` contradicts the "non-RMA final planting" intent (provisional RMA profile, day 155) |
| F-06 | Low | Catalog provenance for `corn_early` is `estimate`/`low` across all reviewed fields |
| F-07 | Low | `corn_early_95rm` disease resistance (55%) is below the engine `corn-95rm` (60%) but above the only catalog full-season corn variety (45%) — cross-source mismatch |
| F-08 | Low | The −8-day maturity is variety metadata only; a variety-less `corn_early` planting uses the catalog 1,250 GDD target |
| F-09 | Low | Exported `weather.ts#weatherYearFor` has no caller in `src/` or `tests/` |

See [findings-and-fixes.md](findings-and-fixes.md) for exact symbols, fixes and regression scenarios.

All nine findings are closed in the current tree; the per-finding fix table,
files changed and regression evidence are in
[findings-and-fixes.md § Implementation status](findings-and-fixes.md#implementation-status-2026-01-01),
and the exact commands run are in [verification.md](verification.md#implementation-verification-2026-01-01).

## Evidence classes

- **source-verified** — read from current `src/` symbols and their live call sites.
- **committed-artifact** — read from committed catalog JSON (e.g. `corn_early.json`, `grain-handling.json`, `varieties.json`, `seed_skus.json`) and `lat.md/`.
- **historical** — prior `prompt_results/` reports, used only for comparison, never as proof.
- **runtime-probed** — none. No fixed-seed dispatcher probe was authorised or executed.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-site-and-soil.md](02-site-and-soil.md)
- [03-nutrition.md](03-nutrition.md)
- [04-weather-and-climate.md](04-weather-and-climate.md)
- [05-management-practices.md](05-management-practices.md)
- [06-planting-calendar.md](06-planting-calendar.md)
- [07-growth-and-monitoring.md](07-growth-and-monitoring.md)
- [08-harvest-timing.md](08-harvest-timing.md)
- [09-harvest-execution-and-grading.md](09-harvest-execution-and-grading.md)
- [10-sale-economics.md](10-sale-economics.md)
- [11-storage.md](11-storage.md)
- [12-unsellable-and-failed-output.md](12-unsellable-and-failed-output.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)

## Method

1. Read the required `lat.md/` design docs, root `README.md` and `CHANGELOG.md` (non-test docs only).
2. Re-derived reality from current source: `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState`/`invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/invariants.
3. Verified every `src/...#symbol` anchor named in the prompt exists and, where relevant, is exported and called.
4. Recorded each claim's evidence class and avoided runtime-success claims from source alone.

No source, test, catalog, configuration or `lat.md/` file was modified.