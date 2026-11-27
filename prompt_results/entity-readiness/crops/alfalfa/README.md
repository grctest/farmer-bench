# Alfalfa (alfalfa) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the perennial identity, per-cut GDD, null N fields, stand-age decay, forage grading, rain/wet-bale damage and hay storage decay all have live callers. Material mismatches remain between the prompt's advertised magnitudes (-8%/yr, 20,000c/t) and current source (-12%/yr, 15,000c/t).

**Economic viability:** not established. No fixed-seed run; the 6 t/ac x 15,000c/t (source) or 20,000c/t (prompt) reference is a paper gross. Four-cut, stand-age and rain/wet-bale paths move source value downward, but no realised season was executed.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-alf' (not executed), ruleset standard, opening scenario pH-correct empty field with perennial stand possible, horizon 365 days with multi-year stand continuation. Findings formed source-first; no prior audit used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil | Partially functional | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition: good and bad | Fully functional (source) | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate | Partially functional | [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) |
| 5 | Management practices | Partially functional | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | Fully functional (source) | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | Partially functional | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing | Partially functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and quality grading | Fully functional (source) | [stage-09-harvest-execution-and-quality-grading.md](stage-09-harvest-execution-and-quality-grading.md) |
| 10 | Sale economics by quality grade | Partially functional | [stage-10-sale-economics-by-quality-grade.md](stage-10-sale-economics-by-quality-grade.md) |
| 11 | Storage: hay moisture and combustion | Fully functional (source) | [stage-11-storage-and-spoilage.md](stage-11-storage-and-spoilage.md) |
| 12 | Unsellable and failed output | Partially functional | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) |
| 13 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| AF-01 | Medium | Stand-age decay is 12%/year, not the advertised 8%/year |
| AF-02 | Medium | Base price is 15,000c/t in source, 20,000c/t in the prompt |
| AF-03 | Low | `final_planting_day` 250 is a non-RMA provisional literal, not an insurance deadline |

## Scope and limits

Scope is alfalfa plus its forage cutter, hired baler, hay store and the +2% quality/-0.05 weed seam to the following crop. Livestock, bees, orchard, greenhouse and processing are out of scope.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
