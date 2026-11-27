# winter wheat — individual-entity readiness audit

Audit target: the single `winter_wheat` crop: the only vernalized crop, the only crop with a `year_offset=1` harvest, and a `straw_yielding` byproduct. Scope includes the autumn establishment / spring vernalization / next-summer harvest sequence and the Day-365 boundary; nothing else is in scope except a straw buyer and a bin.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

Catalog identity, 1.35M seeds/ac, 0/25 °C with 1,650 °C-days, `vernalization=true`, 80 bu/ac, 600¢/bu, 90 lb/ac N, the 1.0/1.3 small-grain Ky, Feekes-timed Fusarium logic, straw-byproduct lot and cross-year stand persistence are source-verified. The loop is nevertheless broken for the prompt's 365-day horizon: the harvest lands on absolute run days ~551-566, observability itself emits `requiresMultiYear` / `season --days 730`, and no cross-year harvest-window gate exists. Vernalization scales GDD rather than acting as a hard flowering gate.

## Evidence policy and persona record

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity, catalog and discovery | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | Fully functional |
| 2. Site and soil: best and worst ground | [stage-02-site-soil.md](stage-02-site-soil.md) | Fully functional |
| 3. Nutrition: good and bad | [stage-03-nutrition.md](stage-03-nutrition.md) | Fully functional |
| 4. Weather and climate: good and bad | [stage-04-weather-climate.md](stage-04-weather-climate.md) | Partially functional |
| 5. Management practices: best and worst | [stage-05-management-practices.md](stage-05-management-practices.md) | Fully functional |
| 6. Planting calendar: right, too early, too late | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | Fully functional |
| 7. Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | Fully functional |
| 8. Harvest timing: right, too early, too late | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | Partially functional |
| 9. Harvest execution and quality grading | [stage-09-harvest-execution-quality.md](stage-09-harvest-execution-quality.md) | Fully functional |
| 10. Sale economics by quality grade | [stage-10-sale-economics-grades.md](stage-10-sale-economics-grades.md) | Fully functional |
| 11. Storage: ideal conditions, rot by condition, spoilage-to-price | [stage-11-storage-spoilage-price.md](stage-11-storage-spoilage-price.md) | Partially functional |
| 12. Unsellable and failed output | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Partially functional |
| 13. Profit, invariants and repeatability | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Not functional |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, symbols opened, and what was not verified.

## Finding counts

Critical 1 · High 1 · Medium 1 · Low 1 (4 total).

## Scope guardrails observed

Scope kept to winter wheat and the straw channel. A source-derived proof that the harvest falls outside the horizon is treated as a valid Critical finding without a runtime probe. No source/test/config/`lat.md/`/sibling folder modified.
