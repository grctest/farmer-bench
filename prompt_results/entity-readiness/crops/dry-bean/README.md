# Dry-bean grower — FarmBench individual-entity readiness audit

Prompt: `prompts/plan-prompt/crops-10-dry-bean.md`
Audit re-derived from current source on 2026-12-29 (workspace HEAD, no runtime probe).

## Overall verdict

**Fully functional** (source-verified, implementation section appended 2027-01-01). All six
findings (F-01..F-06) are implemented and covered by regression tests in
`tests/unit/entity-readiness/crops-dry-bean.test.ts` (DB-14..DB-19, 31 passing).

- **Technical support:** complete and wired — catalog identity, planting calendar,
  agronomy/phenology, nutrient uptake, harvest settlement, quality refusal, the 35 °C
  dry-bean drying ceiling and the 0.8x unsigned-contract fallback all resolve in the
  current tree. The Night grain-storage consequence pipeline now also reaches
  dry-bean `lb` lots through the shared `isGrainWeightLot` / `grainWeightLbPerBushel`
  (60 lb/bu) predicate: stored dry-bean lots shrink, heat, mix and regrade, a full
  bushel bin now blocks the harvest (`BIN_FULL`), split/foreign-material grading has a
  harvest producer, direct channels book pounds, the dead `weatherYearFor` export is
  removed, and dry beans carry a provisional RMA prevented-planting profile.
  See [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result:** not re-probed. No fixed-seed 365-day dispatcher run was executed;
  the catalog 2,000 lb/ac ceiling is an illustration, not realised revenue.

## Evidence classes

Every material claim is labelled:

- `source-verified` — read directly from current `src/` and `lat.md/`.
- `committed-artifact` — inferred from a checked-in artifact/test, not re-run.
- `runtime-probed` — **none in this pass**.
- `historical` — carried from a prior report and only cited for context.

## Report contents

| Document | Stage |
|---|---|
| [stage-01-identity.md](stage-01-identity.md) | Identity, catalog, discovery |
| [stage-02-site-soil.md](stage-02-site-soil.md) | Site, soil, rotation |
| [stage-03-nutrition.md](stage-03-nutrition.md) | Nutrition and fertility |
| [stage-04-weather.md](stage-04-weather.md) | Weather, climate, hazards |
| [stage-05-management.md](stage-05-management.md) | Management practices |
| [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Planting calendar and replant |
| [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Growth and observation |
| [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Harvest timing and moisture |
| [stage-09-harvest-grading.md](stage-09-harvest-grading.md) | Harvest execution and grading |
| [stage-10-sale-economics.md](stage-10-sale-economics.md) | Sale outlets and grade pricing |
| [stage-11-storage.md](stage-11-storage.md) | Storage, drying, spoilage |
| [stage-12-unsellable.md](stage-12-unsellable.md) | Unsellable and failed output |
| [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | Profit, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings and fixes |
| [verification.md](verification.md) | Anchor resolution and method |

## Top findings (summary)

| Id | Severity | One-line |
|---|---|---|
| F-01 | Critical | Dry-bean lb lots bypass the Night grain-storage spoilage/heating/grade-aging pipeline |
| F-02 | High | BIN_FULL storage capacity check is skipped for dry-bean harvests |
| F-03 | Medium | Split / foreign-material dock and refusal have no producer for dry beans |
| F-04 | Medium | Direct-channel sale unit resolves to `bu` for dry beans (reported `saleUnit`, capacity) |
| F-05 | Low | `weatherYearFor` is exported with no production caller |
| F-06 | Low | Dry beans have no RMA prevented-planting profile despite a 170 final planting day |

**Status: all six implemented and verified** (DB-14..DB-19 in
`tests/unit/entity-readiness/crops-dry-bean.test.ts`). See the "Implementation status"
section of [findings-and-fixes.md](findings-and-fixes.md).
