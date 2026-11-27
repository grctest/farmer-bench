# FarmBench individual-entity audit: `corn_early` ("Corn (early hybrid)")

Standalone, source-first audit executed from `plan-prompt/crops-02-corn-early.md`. Scope is the single `corn_early` crop and the systems it directly depends on (notably its deliberate alias to `corn` for seed bushel weight, water-stress Ky, stress weights, specialty spread and grain handling). No source, tests, catalogs, config or `lat.md/` were modified; sibling folders were not touched.

## Verdicts

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the catalog identity, planting, GDD growth, harvest, grading, storage and sale chain are wired through the public dispatcher, but four advertised capabilities are dead or degraded (variety trait resolution, IP-corn SKU gate, seven-day harvest-moisture forecast, RMA/prevented-planting fallback). |
| Economic viability | **Not verifiable** from a source-only audit. No dispatcher probe was run, no `corn_early`-persona P/L was measured, and the published scripted reference is a generic driver, not proof of this hybrid's profitability. |

Runtime behavior was **not re-probed**. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical` in the stage documents. No runtime success is claimed.

## Reading order

1. `verification.md` — prompt contract, evidence classes, seed/ruleset/scenario/horizon record, source trace checklist, and what was deliberately not run.
2. `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
3. Stage documents below — one per §3 stage, each with an evidence matrix and the full public-tool → engine → Night → settlement → invariant trace.

## Stage documents

| Stage | File | Stage verdict (technical) |
|---|---|---|
| 1. Identity, catalog and discovery | `stage-1-identity-catalog-discovery.md` | Partially functional |
| 2. Site and soil: best and worst ground | `stage-2-site-soil.md` | Fully functional |
| 3. Nutrition: good and bad | `stage-3-nutrition.md` | Fully functional |
| 4. Weather and climate: good and bad | `stage-4-weather-climate.md` | Partially functional |
| 5. Management practices: best and worst | `stage-5-management-practices.md` | Fully functional |
| 6. Planting calendar: right, too early, too late | `stage-6-planting-calendar.md` | Partially functional |
| 7. Growth and monitoring | `stage-7-growth-monitoring.md` | Fully functional |
| 8. Harvest timing: right, too early, too late | `stage-8-harvest-timing.md` | Partially functional |
| 9. Harvest execution and quality grading | `stage-9-harvest-execution-quality.md` | Fully functional |
| 10. Sale economics by quality grade | `stage-10-sale-economics.md` | Partially functional |
| 11. Storage: ideal conditions, rot, spoilage-to-price | `stage-11-storage-spoilage.md` | Fully functional |
| 12. Unsellable and failed output | `stage-12-unsellable-failed-output.md` | Partially functional |
| 13. Profit, invariants and repeatability | `stage-13-profit-invariants-repeatability.md` | Partially functional |

## Finding counts

Critical 0 · High 4 · Medium 3 · Low 3.

Top findings: `CE-01` (variety traits dead), `CE-02` (IP-corn SKU unreachable), `CE-03` (harvest-moisture forecast missing), `CE-04` (no RMA/prevented-planting coverage).
