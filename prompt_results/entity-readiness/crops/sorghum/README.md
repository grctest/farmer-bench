# sorghum — Sorghum (millet)

Individual-entity agentic-readiness audit, fully re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified (direct reads); runtime not re-probed |
| Current finding count | 3 |
| Prompt | `prompts/plan-prompt/` (persona record below) |

## Stage documents

- [Stage 1 — Identity, catalog and discovery](stage-01-identity-catalog-discovery.md)
- [Stage 2 — Site and soil: best and worst ground](stage-02-site-and-soil.md)
- [Stage 3 — Nutrition: good and bad](stage-03-nutrition.md)
- [Stage 4 — Weather and climate: good and bad](stage-04-weather-and-climate.md)
- [Stage 5 — Management practices: best and worst](stage-05-management-practices.md)
- [Stage 6 — Planting calendar: right, too early, too late](stage-06-planting-calendar.md)
- [Stage 7 — Growth and monitoring](stage-07-growth-and-monitoring.md)
- [Stage 8 — Harvest timing: right, too early, too late](stage-08-harvest-timing.md)
- [Stage 9 — Harvest execution and quality grading](stage-09-harvest-execution-grading.md)
- [Stage 10 — Sale economics by quality grade](stage-10-sale-economics.md)
- [Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price](stage-11-storage-spoilage-price.md)
- [Stage 12 — Unsellable and failed output](stage-12-unsellable-failed-output.md)
- [Stage 13 — Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md)

## Consolidated results

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions, now-fixed items
- [verification.md](verification.md) — seven gates, symbols opened, evidence-class ledger, what was not verified

## Top findings (current, source-verified)

- F-SOR-02 (Medium): top sorghum lot at 56 lb/bu can only grade US No.2
- F-SOR-03 (Low): Jul 5 maturity before frost is source-plausible but not probed
- F-SOR-04 (Low): waterStressFactor and lodgingLossFactor have no production caller

## Now-fixed / no longer reproduce

- F-SOR-01 (was High): explicit shallow sorghum Ky replaces the fallback premise — **RESOLVED** at current source.

## Now-fixed items (previously reported, still resolved)

- F-SOR-01 resolved: explicit shallow Ky (`yield.ts:197-200`) replaces the missing-entry premise.
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Sorghum grain-handling profile (56 lb/bu, 13-14% ideal, 13-13.5% safe, 18% severe) is present and clamped in `grainTestWeightBand`.
- `ip_sorghum` resolves to an approved SKU (`specialty-contracts.ts:757`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
