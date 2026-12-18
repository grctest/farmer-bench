# Verification - `corn_early`

## Assignment

- Prompt: `prompts/plan-prompt/crops-02-corn-early.md`
- Instructions: `/tmp/opencode/plan-prompt-instructions.md`
- Working tree: `/workspace/farmer-bench` (TypeScript/Bun), read-only audit
- Output directory: `prompt_results/entity-readiness/crops/corn-early/` (prior report overwritten; stale `stages.md` removed)

## Fixed scenario record

| Knob | Value | Basis |
|---|---|---|
| Seed | `1` | declared (matching the prior entity record); **not executed** |
| Ruleset | `realism_v1` | the only ruleset (`resolveRunConfig` forces it) |
| Opening scenario | canonical `standard` | `opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1,460 ticks / 4 phases per day | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR` |
| Weather/climate | seeded daily weather, regime-neutral opening | not sampled |

No `bun test`, no full check chain, no live model provider, and no dispatcher probe was run. Where a runtime outcome would be needed I wrote **not re-probed** instead of asserting it.

## Evidence classes used

| Class | Count of material claims | Meaning here |
|---|---|---|
| source-verified | all numbered findings and every matrix row except as noted | read directly in current `src/` and catalog JSON |
| committed-artifact | 0 new | no reference artifact was used to establish current status |
| runtime-probed | 0 | no probe authorized |
| historical | prior report IDs CE-01..CE-05 only | preserved, not trusted for status |

## Documents read

Root: `README.md`, `CHANGELOG.md`.

`lat.md/` (non-test): `architecture`, `catalog`, `catalog-domains`, `compliance-trade`, `core-primitives`, `crop-operations`, `crops`, `design-decisions`, `enterprise-economics`, `environmental-systems`, `events-markets`, `finance`, `flowers`, `information-programs`, `invariants`, `land-water`, `machinery-labor`, `marketing-channels`, `nutrient-herd-detail`, `precision-agronomy`, `scheduler`, `scoring`, `season-workflows`, `simulation`, `state-model`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `weather`.

The remaining non-test documents (livestock, community, persistence, providers, runner, spatial, validity, web-client, operator-dashboard, glossary and similar) were outside the entity's dependency surface and were not read in full; where a cross-cutting fact mattered it was checked in source directly (for example `core/units.ts`, `core/calendar.ts`, `state/invariants.ts`).

## Source anchors read directly

- Catalog: `data/crops/corn_early.json`, `data/crops/corn.json`, `data/varieties/varieties.json`, `data/products/seed.json`, `data/grain-handling.json`, `data/grain-handling/receiving.json`, `data/realism/grading.json`, `data/equipment.json` (corn header row).
- Catalog code: `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/varieties.ts`, `catalog/grain-handling.ts`.
- Engine: `phenology.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `yield.ts`, `timing-curves.ts`, `varieties.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `nutrient-timing.ts`, `pests.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `crop-quality.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `elevator.ts`, `markets.ts`, `market-system.ts`, `specialty-contracts.ts`, `calibrated-finance.ts`, `weather.ts`, `water-rights.ts`, `soil-grading.ts`, `soil.ts`, `scoring.ts`, `state/invariants.ts`.
- Tools: `registry.ts` (by reference through registry groups), `registry/field-work.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`, `registry-work-orders.ts`, `registry/observability.ts`, `registry/markets*.ts`, `registry/logistics.ts`, `registry/storage.ts`, `registry/inputs.ts`, `work-order-planning.ts`, `registry/field-work-resistance.ts`, `registry/w3-read-tools.ts`, `registry/market-sale-redirect.ts`.

## Method

1. Read the assigned prompt and the shared instructions in full.
2. Read the design docs first, then formed findings from current source before opening any prior report.
3. Traced each section-3 stage from tool entry -> registration/availability -> handler -> engine mutation -> scheduler/Night caller -> persisted state/invariant -> observation -> ledger/NAV -> repeat path.
4. Checked every symbol the prompt names; recorded absence rather than correcting it (`applyCombineLoss`, CE-19).
5. Only after the source pass, read the prior report in the target folder and preserved its CE-01..CE-05 numbering where the finding still applies (re-opening CE-02 with new evidence).

## Result

- Overall verdict: **Partially functional**
- Technical support: **Partially functional** - the plant/grow/harvest/store/sell loop exists on the shared corn path with correct aliasing at the main settlement points; the early hybrid's advertised trade-off is only partly simulated (replant trigger missing, frost hardiness inverted, disease trait weak, seed premium not visible at purchase).
- Economic result: **not established** - no fixed-seed run was executed and one seed or the scripted reference would not prove entity profitability.
