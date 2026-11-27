# Cover mix (cover_mix) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the unsellable-by-design loop is coherently wired. `cover_mix` is the only `interseed_allowed` crop, the three species populations load, `plant_intercrop`/`graze_cover_crop`/`terminate_intercrop` are real handlers, and termination requires a bound `terminate_cover` work order before biomass N and residue reach soil. `harvestToInventory` throws UNSELLABLE_CROP for `cover_crop` handling or null base price. No sale path can mint cash from a null-price crop. Gaps: the 5,000c/ac service credit has no dedicated posting caller found, and grazing is gated behind the livestock domain.

**Economic viability:** not established at runtime. The economic loop is the 5,000c/ac service credit plus biomass-driven 38 lb/ac N, +2% quality and -0.05 weed pressure on the successor; no fixed-seed season was executed and no service-credit posting caller was located in source.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-cm', ruleset standard, opening scenario field needing N and weed suppression, horizon 365 days, interseed then terminate in spring. No dispatcher probe run; no prior audit used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil | Fully functional (source) | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition: N credit and P/K | Fully functional (source) | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate | Partially functional | [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) |
| 5 | Management: interseed, graze, terminate | Fully functional (source) | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | Partially functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | Partially functional | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) |
| 8 | Harvest means termination | Fully functional (source) | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and 'grading' | Fully functional (source) | [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md) |
| 10 | Sale economics: no sale | Fully functional (source) | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Storage: residue, no grain bin | Fully functional (source) | [stage-11-storage-residue.md](stage-11-storage-residue.md) |
| 12 | Unsellable and failed output | Fully functional (source) | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) |
| 13 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| CM-01 | High | No live caller found for the 5,000c/ac soil-service credit |
| CM-02 | Medium | Grazing seam is domain-gated behind livestock |
| CM-03 | Low | Soil-temperature gate is 4 C while the GDD base is 0 C |

## Scope and limits

Scope is cover_mix and the termination/grazing seams plus the following crop that receives N/quality/weed effects. Livestock is only a capacity input for grazing. No source, test, config or lat.md modified.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
