# Barley (spring type) — individual-entity readiness audit

Audit of `prompts/plan-prompt/crops-11-barley.md`, re-derived against the current
`src/` and `lat.md/` tree on 2026-12-29. Source-only pass: no fixed-seed
dispatcher probe, no `bun test`, no live model provider.

## Probe plan (recorded, not executed)

- Seed: `seed-1` (caller-supplied; engine default `'farmbench'` when omitted)
- Ruleset: default run config (realism mode, 1 m grid, live hazards as configured)
- Opening: canonical `buildStartingState` (Story County opening, $100,000 cash)
- Horizon: 365 days / 1,460 ticks
- Fixed-seed probe: NOT run (no operator authorization); all runtime behaviour is
  marked `source-verified` or `committed-artifact`, never `runtime-probed`.

## Verdict

**Partially functional.**

- **Technical support: partially functional.** The full barley loop is present in
  source — catalog identity, seed population, planting calendar, GDD/stage
  advance, N→protein, harvest moisture/drydown, 48 lb/bu lot creation, malting
  grading, settlement pricing, storage spoilage, Night passes, ledger and
  invariants. Four source-verified defects break or mis-price parts of the
  malting path: (F-01) malting moisture is judged on field harvest moisture with
  no dry-to-malting re-grade, (F-02) harvest germination is the planted seed
  lot's germination instead of the harvested grain's, (F-03) the documented
  43 °C malting drying-air ceiling is not enforced, (F-04) pre-plant nitrogen is
  never recorded in `proteinInputs`, so a pre-plant-only N program falls to the
  `feed` 0.7× fallback.
- **Economic result: not verified.** No fixed-seed 365-day run was executed, so
  per-acre barley profitability (malting premium vs feed, N overshoot, moisture
  dock, storage spoilage) is not claimed.

## Evidence summary

| Check | Result |
|---|---|
| Prompt-named source anchors resolved | 87 checked (52 section-4 + 35 helpers), 0 missing files/symbols |
| Zero-caller anchors | 1 (`advanceStandDayWithClimate`, documented test-only) |
| Deprecated wrappers | 1 (`crustingStandFactor`, delegates to `crustingEmergenceLossFraction`) |
| `lat.md` design docs read | 14 listed docs + README + CHANGELOG |
| Material findings | 4 High, 1 Medium, 3 Low |
| Runtime probe | not performed |
| Source / tests / catalogs / `lat.md` modified | none |

## Report contents

- [verification.md](verification.md) — symbol/anchor verification ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-and-soil.md](stage-02-site-and-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)

## Evidence classes used

- `source-verified` — read directly in the current tree (all loop checks, all findings).
- `committed-artifact` — `lat.md/` design docs and `plans/new_info.md` (design intent / discrepancy evidence).
- `runtime-probed` — none.
- `historical` — prior audit "BAR" leads re-checked against current source (F-01, F-02, F-03 confirmed; water-stress advisory finding re-checked as resolved).
