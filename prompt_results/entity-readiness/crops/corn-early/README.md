# corn early hybrid — individual-entity readiness audit

Audit target: the single `corn_early` crop (`Corn (early hybrid)`), including its deliberate aliases to `corn` for seed bushel weight, water-stress Ky, stress weights, specialty spread and grain handling. The central question is whether the shorter 1,250-GDD season, 195 bu/ac ceiling and 55% disease rating are genuinely simulated rather than cosmetic.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

The hybrid is a distinct catalog row with its own GDD, window, harvest band and ceiling; 33,500 seeds/ac, 150 lb/ac N, 96% yield, 55% disease and −4% seed premium are source-verified. Its aliases to `corn` are present at the expected call sites. Gaps: it uses full-season corn planting slopes instead of its own earlier optimum; it has a provisional RMA profile despite the non-RMA claim; the −8-day maturity figure is a catalog GDD delta, not a variety RM field; and the storage-sensitive flag still does not propagate.

## Evidence policy and persona record

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Partially functional |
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

Critical 0 · High 1 · Medium 2 · Low 2 (5 total).

## Scope guardrails observed

No audit of livestock, bees, orchard, greenhouse, processing, other crops or household/succession. No source/test/config/`lat.md/`/sibling folder modified.
