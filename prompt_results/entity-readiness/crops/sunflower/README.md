# FarmBench individual-entity audit: `sunflower` (Sunflowers)

Standalone audit of the `sunflower` crop only, executed from the prompt
`plan-prompt/crops-07-sunflower.md`. This folder is the sole deliverable
location; no source, test, catalog, config or `lat.md/` file was modified, no
sibling audit folder was touched, and no dispatcher probe, `bun test`, full
check chain or live provider was run.

## Audit frame (recorded persona)

| Item | Value | Evidence class |
|---|---|---|
| Seed | 3 (published-profitable reference seed) | committed-artifact |
| Ruleset | `standard` (default) | source-verified |
| Opening scenario | `createRun` default farm; agent plants one field to `sunflower` via public tools | source-verified |
| Horizon | one crop year, days 1–365; final day 365 / phase night | source-verified |
| Runtime dispatcher probe | **not re-probed** (not authorized); no runtime success claimed | not re-probed |

Source-derived arithmetic can prove an impossibility (e.g. a lot that can
never enter a bin). It cannot prove that a dispatcher path succeeds. Every
material claim below is labelled **source-verified** (read from current
`src/`), **committed-artifact** (dated baseline/catalog evidence), or
**historical** (prior `lat.md/` audit prose), and no runtime success is
claimed.

## Verdicts

- **Overall: Partially functional.** Identity, planting, GDD growth,
  pollination, harvest-in-lb and the graded spot sale are wired end to end;
  the oilseed storage/spoilage, specialty-oil and several crop-specific
  stress gates are dead for this crop.
- **Technical support: Partially functional.** Core production loop is
  source-verified; four advertised mechanics have no live caller for
  `sunflower` (see SF-01 … SF-06).
- **Economic viability: Not verifiable.** No fixed-seed runtime season was
  authorized. Generic reference profitability is not crop profitability, and
  two source-verified unit gaps (SF-01/SF-02) let a sunflower lot bypass
  shrink, drying-fee and spoilage costs that bushel crops pay.

## Finding counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 1 | SF-01 |
| High | 5 | SF-02, SF-03, SF-04, SF-05, SF-06 |
| Medium | 5 | SF-07, SF-08, SF-09, SF-10, SF-11 |
| Low | 3 | SF-12, SF-13, SF-14 |
| **Total** | **14** | |

## Stage documents (§3, one per stage)

1. [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
2. [stage-2-site-and-soil.md](stage-2-site-and-soil.md)
3. [stage-3-nutrition.md](stage-3-nutrition.md)
4. [stage-4-weather-and-climate.md](stage-4-weather-and-climate.md)
5. [stage-5-management-practices.md](stage-5-management-practices.md)
6. [stage-6-planting-calendar.md](stage-6-planting-calendar.md)
7. [stage-7-growth-and-monitoring.md](stage-7-growth-and-monitoring.md)
8. [stage-8-harvest-timing.md](stage-8-harvest-timing.md)
9. [stage-9-harvest-execution-grading.md](stage-9-harvest-execution-grading.md)
10. [stage-10-sale-economics.md](stage-10-sale-economics.md)
11. [stage-11-storage-spoilage-price.md](stage-11-storage-spoilage-price.md)
12. [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md)
13. [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact
  symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — what was read, what was checked, gate
  coverage and evidence-class accounting.

## Trace conventions

Every stage doc carries an evidence matrix and the complete trace:
registration (`TOOL_REGISTRY`) → provider visibility / schema export →
`availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
`invokeTool` → handler → engine mutation → scheduler/Night caller → persisted
state and invariants → observation/alert → ledger/NAV settlement, with exact
`file:line` symbols and an evidence class per row. A helper, constant or notice
with no live caller is recorded as such and is not counted as a loop.
