# soybean — Soybeans

Individual-entity agentic-readiness audit, fully re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified (direct reads); runtime not re-probed |
| Current finding count | 2 |
| Prompt | `prompts/plan-prompt/` (persona record below) |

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

## Top findings (current, source-verified)

- SB-02 (Low): waterStressFactor has no production caller; live Ky path is etDeficitYieldFactor
- SB-03 (Low): seven provenance entries are estimate/fs25_reference with confidence low

## Now-fixed / no longer reproduce

- SB-01 (was High): storage_sensitive mirror now covers soybean — **RESOLVED** at current source.

## Now-fixed items (previously reported, still resolved)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- The 40 lb/ac legume N credit and +2% rotation quality are consumed by live code: `crop-completion-harvest.ts:558` and `crop-quality.ts#refinedRotationQualityFactor` (`:582`) via `agronomy.ts:1503`; canola-only exclusion at `crop-quality.ts:571-578`.
- The 0.5 bu/ac soybean shatter rule is live in `calibrated-weather.ts#soybeanShatterBushelsPerAcre:471-479` consumed at `crop-completion-harvest.ts:533`; calibrated drydown/EMC is in `calibrated-weather.ts:404-417`.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
