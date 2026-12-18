# Verification — `sunflower_flowers`

## What was read (docs first)

- `lat.md/flowers.md` in full (the flower enterprise authority), plus targeted reads of `lat.md/crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `precision-agronomy.md`, `scoring.md`, `glossary.md` (non-test Markdown directly under `lat.md/`; `lat.md/tests/**` excluded).
- Root `README.md` and `CHANGELOG.md` (skimmed for flower/cut-stem entries).
- Prompt `prompts/plan-prompt/crops-17-ornamental-sunflower.md` in full.
- Historical lead only: the prior report in this folder (README/stages/findings/verification), treated as a lead, not evidence of current status.

## Source files inspected (current source)

Catalog: `catalog/data/crops/sunflower_flowers.json`, `catalog/data/crops/sunflower.json`, `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`, `catalog/data/products/seed.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`, `catalog/data/equipment.json`, `catalog/data/varieties/varieties.json`, `catalog/equipment.ts`.

Engine: `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `bees.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `phenology.ts`, `timing-curves.ts`, `yield.ts`, `nutrient-demand.ts`, `crop-nutrients.ts`, `weather.ts`, `harvest.ts`, `infrastructure-assets.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `markets.ts`, `grade-discounts.ts`, `elevator.ts` (via shared helpers), `labor.ts`, `agronomy.ts`, `observe-views.ts`, `observe-alerts.ts`, `observability.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `scheduler/{work-orders,index,capacity,machine-capability}.ts`, `run-config.ts`, `specialty-contracts.ts`, `value-added-processing.ts`.

Tools: `tools/registry/{diversification,market-channels,markets-tool-sell-spot,storage,observability,scheduler,structures,markets-specialty}.ts`, `tools/registry-work-orders.ts`.

## Configuration / persona

| Field | Value |
|---|---|
| Seed | `1` (declared only; not replayed) |
| Ruleset | `realism_v1` (`run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` difficulty opening |
| Horizon | 365 days, 4 phases/day (1,460 ticks) |

## Not done (explicit)

- No `bun test`, `npm test`, check chain, CI or test harness of any kind (operator forbids tests).
- No fixed-seed dispatcher probe (no explicit operator authorization). **Runtime behavior was not re-probed.** Dispatcher success, exact idempotency under a live tick, and seed-specific profitability are not claimed.
- No live model provider / LLM API.
- No source, test, catalog, config or `lat.md/` modification.

## Evidence-class summary

- **source-verified**: identity, units, seed/SKU, catalog cut windows and GDD, soil/pH/trafficability reads, nutrient uptake/removal, pollination factor and bloom gate, cutter/crew binding, bunch lot and grade persistence, cooler build/capacity/decay, all sale outlets and price authority, cull disposal, invariants, night notices, ledger/NAV paths.
- **committed-artifact**: prior report and regenerated golden/reference artifacts — historical leads only; not used to establish current status.
- **runtime-probed**: none in this audit.
- **historical**: prior finding IDs/claims, all re-derived from current source before being re-reported or moved to "Resolved since prior audit".

## Source-derived conclusions (no runtime claim)

- `sunflower_flowers` is a genuine separate catalog id with a `bunch` sale unit, `bunch/ac` yield, `flowering` maturity and a 900¢/bunch quote; `sell_spot` and all bushel/test-weight/self-heating paths fail closed on it. A silent oilseed alias does **not** exist.
- The cut window (July 5–25, Aug 5–25, Sep 5–25 run days) lies inside a 365-day horizon, and `stageForStandGdd` holds flower stands at `flowering`, so the bloom gate is reachable in-source.
- Four Medium, four Low and one Informational gaps remain (see `findings-and-fixes.md`); they are partial mechanics/observability/economics, not missing core loops.
- Overall **Partially functional**; technical support present with gaps; economic viability **not established** without a replay and with provisional, capacity-limited florist demand.

## Cross-check: alias guardrails

| Guard | Symbol | Result |
|---|---|---|
| No bushel seed-rate bridge | `catalog/seed-populations.ts#SEED_BUSHEL_CROP` | flower ids absent |
| No oilseed water-stress alias | `engine/yield.ts#waterStressCropIdFor` | returns the flower id itself |
| Bunch quote unit | `engine/markets.ts#MARKET_PRICE_UNITS` / `#DEFAULT_PRICE_PROFILES` | `sunflower_flowers: 'bunch'`, 900¢; oilseed `sunflower: 'lb'`, 25¢ |
| Bushel outlets fail closed | `engine/market-sale-paths.ts#bushelOnlyLotBlock` / `#bushelOnlyCropBlock` | rejects flower lots/crops |
| Ornamental handling profile | `catalog/data/grain-handling.json` | `handling_class: 'ornamental'`, null test weight/moisture gates |
| No self-heating on stems | `engine/storage-logistics.ts#siloHeatingRisk` callers | grain/feed lots only; flower lots decay via `advanceFlowerQuality` |
| No combine/header cut | `engine/scheduler/machine-capability.ts` + `catalog/data/equipment.json` | `flower_cutter` crop scope authoritative; combine header rejected |
