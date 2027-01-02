# Sunflower-field farmer — FarmBench entity readiness audit

Report for `prompts/plan-prompt/crops-07-sunflower.md`. Re-derived from
current source on **2026-12-29**. Source-only audit; no runtime dispatcher
probe or test suite was executed (not authorised by the prompt).

## Verdict

**Fully functional (post-implementation).** All 12 original findings
(F-01..F-12) are now implemented and verified; see the Implementation status
section in [findings-and-fixes.md](findings-and-fixes.md). The verdict text
below is retained as the original source-only audit record from 2026-12-29.

Original audit verdict (pre-implementation):

**Partially functional**

- **Technical support:** the sunflower life cycle is implemented end to end
  across all 13 section-3 stages: identity/catalog, soil and rotation,
  nutrient uptake/export, GDD and flowering weather, planting calendar,
  phenology, harvest moisture/grading, storage/Night rot, pound-denominated
  sale pricing and specialty oil discovery. Four stages are fully functional
  (1, 6, 9, 11), eight partially functional (2, 3, 4, 5, 7, 8, 10, 12) and
  one is not verifiable without a run (13). The blocking caveats are captured
  in 12 open findings (F-01..F-12), including three High-severity gaps:
  the oil/FFA specialty gate is prose only (F-01), the shared 15%
  severe-moisture gate skips pound-quantified sunflower lots (F-02), and
  there is no hired-hive/rent-in path for the `fs25_boosted` pollination
  boost (F-03).
- **Economic result:** **not independently measured.** No fixed-seed 365-day
  run was executed. Source-derived arithmetic preserves the lb/ac and ¢/lb
  units (a 2,200 lb/ac ceiling is $550 gross at 25¢/lb, $495 after the 0.9
  final-stand fraction), but profitability and the paid-hive cost/benefit
  test are not established; the hive test is additionally blocked by F-03.
- **Evidence classes:** every material claim is `source-verified`; a few
  existing committed tests were inspected as `committed-artifact` but not
  run. Zero `runtime-probed` claims.

## Probe configuration on record (not executed)

Fixed seed **1**, ruleset **standard**, opening scenario **default starting
farm**, horizon **365 days** (plus a second 365-day season for the rotation
repeatability check). This is recorded for a future authorised probe.

## Evidence snapshot

| Check | Result |
|---|---|
| Prompt source symbol anchors | 51 checked, 0 missing |
| Zero-caller anchor exports | 2 (`weatherYearFor`, `advanceStandDayWithClimate`) |
| `lat.md` reference files | all resolved |
| Open findings | 12 (3 High, 6 Medium, 3 Low) |
| Runtime probes | 0 |

## Findings (short form)

- **High** — F-01 oil/FFA specialty thresholds are docs only; F-02 severe-moisture
  gate is `bu`-only so lb sunflower lots skip it at direct/specialty/elevator
  settlement; F-03 no hired-hive/rent-in path for pollination.
- **Medium** — F-04 `settle_elevator` applies per-bushel drying fee to pounds
  (and is unreachable for lb lots); F-05 Oct 1–Nov 10 harvest window not
  enforced for year-0 crops; F-06 2,500 lb/ac uptake baseline vs 2,200 ceiling;
  F-07 hive need hidden until flowering; F-08 no sunflower N band/split;
  F-12 catalog `seed fill` water peak not mapped in `WATER_STRESS_KY`.
- **Low** — F-09 `sunflower_oil` lacks `allowedCropIds`; F-10 two dead exports;
  F-11 calibrated planting tiers exclude sunflower.

Details, exact file/symbol fixes and positive/negative regression scenarios are
in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [overall stage summary](stages.md)
- [Stage 1 — Identity, catalog and discovery](stage-01-identity.md)
- [Stage 2 — Site and soil](stage-02-site-soil.md)
- [Stage 3 — Nutrition](stage-03-nutrition.md)
- [Stage 4 — Weather and pollination](stage-04-weather.md)
- [Stage 5 — Management practices](stage-05-management.md)
- [Stage 6 — Planting calendar](stage-06-calendar.md)
- [Stage 7 — Growth and monitoring](stage-07-growth.md)
- [Stage 8 — Harvest timing](stage-08-harvest-timing.md)
- [Stage 9 — Harvest execution and grading](stage-09-harvest-execution.md)
- [Stage 10 — Sale economics](stage-10-sale.md)
- [Stage 11 — Storage](stage-11-storage.md)
- [Stage 12 — Unsellable output](stage-12-unsellable.md)
- [Stage 13 — Profit, invariants, repeatability](stage-13-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the section-1 design docs (`lat.md/*.md`, root `README.md`,
  `CHANGELOG.md`) before any prior report; no `plans/` or `deferred/` content
  was used to establish current status.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool`, then handler → engine mutation → scheduler/Night → observation
  → ledger/scoring → invariants for each stage.
- Re-derived every prompt anchor in current source: 51 anchors, none missing.
- Prior caveats re-checked: the 0.9 final-stand haircut is **now applied** to
  sunflower yield; the 2,500 lb/ac nutrient uptake baseline remains (F-06).

