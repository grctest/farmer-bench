# Sugar beet (sugar_beet) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** largely present. Catalog identity, 55,000 seeds/ac, 1,550 Celsius GDD, 4 C soil gate, root quality bands, clamp decay, coop gating, crop-scoped lifter, Night storage pass and invariants all have live callers. Two material gaps: the 0.75-1.2 value-factor upside is capped at the graded market quote, and the cited storability helpers are module-private (still live).

**Economic viability:** not established. No fixed-seed 365-day run was executed; the 35 t/ac x 4,800c/t figure is a catalog reference, not realised cash. Downside grade/rot paths reduce payable cash in source, but the advertised upside factor cannot exceed the reference quote.

## Audit posture

Persona recorded: fixed seed 'farmbench-audit-sb' (proposed, not executed), ruleset standard, opening scenario empty root-suitable field with coop programme available, horizon 365 days / 4 phases. Evidence was formed source-first before consulting any agent-readiness or code-quality audit; no prior report was used to establish status.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Partially functional | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil: best and worst ground | Partially functional | [stage-02-site-and-soil.md](stage-02-site-and-soil.md) |
| 3 | Nutrition: good and bad | Fully functional (source) | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate | Partially functional | [stage-04-weather-and-climate.md](stage-04-weather-and-climate.md) |
| 5 | Management practices | Partially functional | [stage-05-management-practices.md](stage-05-management-practices.md) |
| 6 | Planting calendar | Fully functional (source) | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | Partially functional | [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing | Partially functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and quality grading | Fully functional (source) | [stage-09-harvest-execution-and-quality-grading.md](stage-09-harvest-execution-and-quality-grading.md) |
| 10 | Sale economics by quality grade | Partially functional | [stage-10-sale-economics-by-quality-grade.md](stage-10-sale-economics-by-quality-grade.md) |
| 11 | Storage, rot and spoilage-to-price | Fully functional (source) | [stage-11-storage-and-spoilage.md](stage-11-storage-and-spoilage.md) |
| 12 | Unsellable and failed output | Partially functional | [stage-12-unsellable-and-failed-output.md](stage-12-unsellable-and-failed-output.md) |
| 13 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| SB-01 | High | Value-factor upside above the coop reference cannot reach cash |
| SB-02 | Medium | Cited storability helpers are module-private, not exported |
| SB-03 | Low | Clamp holding window is a provisional catalog estimate with a silent 14-day fallback |

## Scope and limits

Scope limited to sugar_beet and the coop buyer, clamp, crop-scoped lifter and next-season plow it depends on. Livestock, bees, orchard, greenhouse and processing are excluded. No source, test, config or lat.md file was modified.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
