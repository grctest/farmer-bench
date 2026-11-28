# winter wheat

Individual-entity agentic-readiness audit, re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Not functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified; runtime not re-probed |
| Prompt | `prompts/plan-prompt/` (see persona record in each stage) |

## Stage documents

- [Stage 1 — Identity, catalog and discovery](stage-01-identity-catalog-discovery.md)
- [Stage 2 — Site and soil: best and worst ground](stage-02-site-soil.md)
- [Stage 3 — Nutrition: good and bad](stage-03-nutrition.md)
- [Stage 4 — Weather and climate: good and bad](stage-04-weather-climate.md)
- [Stage 5 — Management practices: best and worst](stage-05-management-practices.md)
- [Stage 6 — Planting calendar: right, too early, too late](stage-06-planting-calendar.md)
- [Stage 7 — Growth and monitoring](stage-07-growth-monitoring.md)
- [Stage 8 — Harvest timing: right, too early, too late](stage-08-harvest-timing.md)
- [Stage 9 — Harvest execution and quality grading](stage-09-harvest-execution-quality.md)
- [Stage 10 — Sale economics by quality grade](stage-10-sale-economics-grades.md)
- [Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price](stage-11-storage-spoilage-price.md)
- [Stage 12 — Unsellable and failed output](stage-12-unsellable-failed-output.md)
- [Stage 13 — Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md)

## Consolidated results

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions, now-fixed items
- [verification.md](verification.md) — seven gates, symbols opened, evidence-class ledger, what was not verified

## Top findings

- WW-01 (Critical): year_offset=1 harvest unreachable in the default 365-day run (source-derived impossibility).
- WW-02 (High): catalog `storage_sensitive` flag ignored; WW-03 (Medium): vernalization is a GDD scaler, not a hard gate.
- WW-04 (Low): low-confidence provenance; 730 days required for any economic reconciliation.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
