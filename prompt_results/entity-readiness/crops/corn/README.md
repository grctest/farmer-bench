# corn (field) — individual-entity readiness audit

Audit target: the single `corn` field crop (`Corn (field)`): catalog identity and seed, ground, nutrients, weather, practices, harvest window, grade pricing, storage rot and unsellable-lot fallback. Nothing outside corn is in scope except a machine, a hired sprayer/combine, a buyer or a bin that corn needs.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

Catalog values, GDD, 148 lb/ac N, 220 bu/ac ceiling, 460¢/bu spot, 5/10/15% continuous-corn penalty, all stress curves, header/combine gates, graded settlement and Night storage rot are source-verified. The one material break is that the catalog `storage_sensitive` flag never reaches the engine mirror, so the advertised faster rot/grade aging is not applied to corn.

## Evidence policy and persona record

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Fully functional |
| 2. Site and soil: best and worst ground | [stage-02-site-soil.md](stage-02-site-soil.md) | Fully functional |
| 3. Nutrition: good and bad | [stage-03-nutrition.md](stage-03-nutrition.md) | Fully functional |
| 4. Weather and climate: good and bad | [stage-04-weather-climate.md](stage-04-weather-climate.md) | Fully functional |
| 5. Management practices: best and worst | [stage-05-management-practices.md](stage-05-management-practices.md) | Fully functional |
| 6. Planting calendar: right, too early, too late | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Fully functional |
| 7. Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Fully functional |
| 8. Harvest timing: right, too early, too late | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Fully functional |
| 9. Harvest execution and quality grading | [stage-09-harvest-execution-quality.md](stage-09-harvest-execution-quality.md) | Fully functional |
| 10. Sale economics by quality grade | [stage-10-sale-economics-grades.md](stage-10-sale-economics-grades.md) | Fully functional |
| 11. Storage: ideal conditions, rot by condition, spoilage-to-price | [stage-11-storage-spoilage-price.md](stage-11-storage-spoilage-price.md) | Partially functional |
| 12. Unsellable and failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Fully functional |
| 13. Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Not verifiable |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, symbols opened, and what was not verified.

## Finding counts

Critical 0 · High 1 · Medium 0 · Low 1 (2 total).

## Scope guardrails observed

No audit of livestock, bees, orchard, greenhouse, processing, other crops or household/succession. No source/test/config/`lat.md/`/sibling folder modified.
