# sunflower — Sunflowers

Individual-entity agentic-readiness audit, fully re-run against current `src/` and `lat.md/`.

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |
| Evidence | source-verified (direct reads); runtime not re-probed |
| Current finding count | 4 |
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

- F-SUN-01 (Medium): oilseed grade ceiling uses 15.5% grain default
- F-SUN-02 (Medium): no sunflower Ky mapping; drought passes through unchanged
- F-SUN-03 (Medium): top oilseed lot at 32 lb/bu can only grade US No.2

## Now-fixed items (previously reported, still resolved)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The prompt's `MULCH_BONUS_CROPS` caution is resolved: the set is in `timing-curves.ts:1066-1075` and consumed at `crop-completion.ts:834`.
- Pollination is `fs25_boosted` with live callers: `bees.ts#POLLINATION_EFFECT_SENSITIVITY:500` / `#CROP_POLLINATION.sunflower:517`, `agronomy-field-weather.ts#canonicalPollinationFactor`, `crop-completion-harvest.ts:1004`.
- Shared Sclerotinia with dry_bean is explicit in `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` with a 2-year interval (`:1320`).
- 28-32 lb/bu oilseed profile and 2,200 lb/ac / 25¢/lb pound units are persisted and settled (`grain-handling.json`, `crop-completion-harvest.ts:408-414,1311`).
- `sunflower_oil` identity-preserved programme resolves to an approved SKU (`specialty-contracts.ts:785`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
