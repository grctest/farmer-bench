# Stage 3 — Pivot via real tools

## Question

Are `buy_livestock`, `manage_bees establish`, `buy_machine` and `buy_land` exposed, reachable, and functional (real state mutation, not a notice-only result)?

## Intended contract (docs)

`lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (lines 77–83) reports that `manage_bees action=establish`, `buy_livestock`, `hire_worker`, `buy_machine` and `buy_land` register real state mutations through `createRun` → `createSession` → `invokeTool`. `lat.md/tool-plumbing.md#Bees and apiary` (lines 19–23) documents `manageBees` routing with `manageBeesPlace`/`manageBeesFeed`; `lat.md/tool-domains.md#Bee and apiary actions` (lines 43–47) lists the other dispatched bee actions. `lat.md/tool-catalog.md#Machinery and labor` (lines 33–35) lists `machineryToolEntries`, and `lat.md/land-water.md#Parcels and ownership` (lines 7–11) documents `buy_land` closing at market value plus closing cost. There is no generic enterprise-activation tool (registry scan found only `activate_work_order`, `enroll_land_enterprise`, `get_enterprise_status`, `honour_land_enterprise_duty`, `terminate_land_enterprise`).

## What works

All four calls were driven at day 180 of the seed-1 run through `invokeTool` and all four returned `ok:true, code:"OK"` with observable state changes and ledger/cash effects:

| Tool | Arguments used | Observed mutation |
|---|---|---|
| `buy_livestock` | `{species:'beef_cow_calf', head:4}` | `H-002` created, `herds 1 → 2`, `costCents 600000` |
| `manage_bees` | `{action:'establish'}` | `B-001` colony created, `apiary 0 → 1`, ledger `apiary` debit / `cash` credit, `valueCents 20000` |
| `buy_machine` | `{equipmentId:'row_hoe', used:true}` | `M-11` delivered, `machines 10 → 11`, `purchaseCostCents 210000` |
| `buy_land` | `{parcelId:'crp_ready_strip_35'}` | 35 ac bought for `6300000c + 126000c` closing, new owned parcel and field `F-002` (`fields 1 → 2`) |

Live handler chains:
- `buy_livestock` → `src/farmbench/tools/livestock/livestock.ts:32` → `manageLivestock` (`registry-livestock.ts`), catalog-priced, housing-capped.
- `manage_bees` → `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:34` → `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:88-162`, which requires `context.catalog.apiary.colony`, checks `max_colonies` and cash, posts a balanced ledger entry and appends to `state.apiary`.
- `buy_machine` → `src/farmbench/tools/registry/machinery.ts:225` → `buyMachine` in `src/farmbench/engine/equipment-acquisition.ts`.
- `buy_land` → `src/farmbench/tools/registry/leases.ts#buy_land:181-244`, which checks catalog parcel, `NOT_FOR_SALE`, `ALREADY_HELD`, `INSUFFICIENT_FUNDS`, posts a `land`/`cash` ledger pair and appends parcel + field.

Cash across the probe: 10,000,000c at opening → 9,630,244c at day 180 → 2,369,244c after all four purchases → 1,981,478c at year end.

## What is broken or missing for an AI agent

- **`manage_bees` is not in the text tool list before the pivot.** `src/farmbench/providers/prompt.ts#visibleToolNames:165-177` promotes tools named by `visibleProfitOpportunities`, but `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:469-470` gives the `bees` lever relevance 0 while `state.apiary.length === 0`. Prompt probe: `manage_bees false` before, `true` after establishing. A text-only caller cannot discover the establish action from the advertised tool list at the exact moment it is needed.
- **Land is cash-only and catalog prices are steep.** A separate `--seed 1` probe found only 1 of 5 for-sale parcels affordable at opening (`crp_ready_strip_35`, $63,000 + $126,000 closing); `river_bottom_80` ($416,000) returned `INSUFFICIENT_FUNDS` in the first main-probe run. No financing path exists in `buy_land`; the agent must pick the cheap parcel or borrow first.
- Bee establishment has no `site`/`hiveCount` argument in the establish branch even though the fallback schema exposes `siteKind`/`hiveCount`; `registry-livestock-bees.ts:115-132` hardcodes `placement:'yard'`, one colony, `placementConfigured:false`.

## Fix

1. Give the `bees` lever a non-zero pre-activation relevance (or add `manage_bees` to `EXPANSION_TOOL_NAMES`) so the establishing tool is advertised before a colony exists.
2. Either add a financed `buy_land` path using `src/farmbench/engine/credit.ts` or surface a catalog-parcel affordability hint in `buildObservation` so the agent does not burn rounds on unaffordable parcels.
3. If multi-colony establishment is intended, accept `hiveCount`/`site` in `registry-livestock-bees.ts#manageBees:115-132` and validate against `max_colonies`.

## Evidence citations

`src/farmbench/tools/livestock/livestock.ts:32`; `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:34`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:88-162`; `src/farmbench/tools/registry/machinery.ts:225`; `src/farmbench/tools/registry/leases.ts#buy_land:181-244`; `src/farmbench/providers/prompt.ts#visibleToolNames:165-177`; `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:469-470`; probe fields `pivotLivestock`, `pivotBees`, `pivotMachine`, `pivotLand`, `land-probe.attempts`, `prompt-probe.toolNamesInText`.
