# Barley (`barley`) entity-readiness audit

Fresh source-first audit of the one barley field crop ("Barley (spring type)"). This folder replaces the
earlier run; prior reports were used only as leads and every status below was re-derived from current code.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** Identity, soil, weather, planting calendar, growth, harvest
  execution, storage and sale gates are source-live. The dual malting/feed loop is materially incomplete:
  malting moisture is judged on field harvest moisture and is never restored after drying, germination
  comes from the planted seed lot, and the harvest protein record exists only when an in-season N pass was
  applied to a standing barley stand (BAR-01..BAR-03).
- **Economic viability: not established.** No fixed-seed 365-day run was executed. The catalog's
  95 bu/ac × 450¢/bu figure is a stale feed-bid illustration, not realised revenue, and it says nothing
  about the malting premium, protein overshoot, moisture dock or storage spoilage.

## Evidence basis

Source-only audit. No dispatcher probe, no `bun test`, no full check chain and no live model provider were
run (operator rules for the overnight batch). Every material claim is labelled **source-verified**,
**committed-artifact**, **runtime-probed** or **historical**; nothing here claims runtime success. No seed,
ruleset, opening scenario or horizon was exercised because no run was executed; the design scenario the
stages describe is the default `standard` ruleset, the `buildStartingState` opening scenario and a 365-day
horizon.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 4 |

## Deliverables

| Document | Stage |
|---|---|
| [stage-01-identity-catalog-discovery.md](./stage-01-identity-catalog-discovery.md) | 1. Identity, catalog and discovery |
| [stage-02-site-and-soil.md](./stage-02-site-and-soil.md) | 2. Site and soil |
| [stage-03-nutrition.md](./stage-03-nutrition.md) | 3. Nutrition |
| [stage-04-weather-and-climate.md](./stage-04-weather-and-climate.md) | 4. Weather and climate |
| [stage-05-management-practices.md](./stage-05-management-practices.md) | 5. Management practices |
| [stage-06-planting-calendar.md](./stage-06-planting-calendar.md) | 6. Planting calendar |
| [stage-07-growth-and-monitoring.md](./stage-07-growth-and-monitoring.md) | 7. Growth and monitoring |
| [stage-08-harvest-timing.md](./stage-08-harvest-timing.md) | 8. Harvest timing |
| [stage-09-harvest-execution-and-grading.md](./stage-09-harvest-execution-and-grading.md) | 9. Harvest execution and quality grading |
| [stage-10-sale-economics.md](./stage-10-sale-economics.md) | 10. Sale economics by quality grade |
| [stage-11-storage.md](./stage-11-storage.md) | 11. Storage, rot and spoilage-to-price |
| [stage-12-unsellable-output.md](./stage-12-unsellable-output.md) | 12. Unsellable and failed output |
| [stage-13-profit-invariants-repeatability.md](./stage-13-profit-invariants-repeatability.md) | 13. Profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings with exact fixes and regression scenarios |
| [verification.md](./verification.md) | What was checked, how, and what remains unproven |

## Key source files

- `src/farmbench/catalog/data/crops/barley.json`, `src/farmbench/catalog/data/grain-handling.json`
- `src/farmbench/engine/crop-quality.ts`, `crop-nutrients.ts`, `crop-completion-harvest.ts`, `harvest.ts`,
  `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`
- `src/farmbench/engine/timing-curves.ts`, `phenology.ts`, `yield.ts`, `specialty-contracts.ts`
- `tests/unit/entity-readiness/crops-barley.test.ts` (committed-artifact only; not executed here)
