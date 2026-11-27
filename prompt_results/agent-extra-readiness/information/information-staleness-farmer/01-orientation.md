# Stage 1 — Orientation

## Question

Do `buildObservation` and the info reads surface dated records, expiry dates and enabling refresh tools before the agent acts on stale information?

## Intended contract (docs)

`lat.md/tools.md#Observations:19-25` says `buildObservation` projects fields, work orders, alerts, deadlines, notices and the previous-day result, and that read tools ground the agent before it acts. `lat.md/information-programs.md#Information dating:39-43` promises that information artifacts carry their own date arithmetic "so staleness is explicit." `lat.md/crops.md#Precision imagery and decision support:69-73` says `imageryAlerts` surfaces stale readings and that `apply_imagery_prescription` writes real per-zone irrigation multipliers. `lat.md/tool-domains.md#Schema fallbacks:31-35` says generated schemas expose handler argument keys so native callers can send real arguments.

## What works

- `get_observation` is reachable and rich: the seed-1 probe returned `observationOk: true` with 31 keys including `alerts`, `deadlines`, `notices`, `workOrders`, `fields`, `rumours` and `opportunities`. Five deadlines were present on a fresh opening.
- The registry exposes three imagery tools — `order_imagery`, `apply_imagery_prescription`, `get_imagery_status` — and five info reads (`get_advice`, `get_info_network`, `get_value_of_information`, `manage_mail`, `manage_consultation`). All three imagery tools are in `src/farmbench/tools/registry/imagery.ts#imageryToolEntries:17-92`.
- The schema fallbacks do expose the real handler arguments: `TOOL_ARG_KEYS_BY_NAME['order_imagery']` contains `fieldId`/`field_id` and `productId`/`product_id`; `apply_imagery_prescription` contains `orderId`/`order_id` (`src/farmbench/tools/input-schema-fallbacks.json`, verified through `exportToolSchemas()`). `get_imagery_status` is a `readOnly` `phase:'*'` tool.
- Direct tool output is informative: `get_imagery_status` publishes each order with `orderedYearIndex`, `orderedDay`, `validUntilDay`, noisy `values`, `confidence` and derived `advice`, plus a `stale` count (`registry/imagery.ts:77-89`).
- The stale alert, once it exists, does reach the main observation: at day 16 the probe saw `observationImageryAlertIds: ['imagery:IMG-F-001-0-1-1']` (after closing the runner's reflection window, which blocks `get_observation` with `PHASE_NOT_ALLOWED` until `end_day` — a general runner behavior, not staleness-specific).

## What is broken or missing for an AI agent

- **No expiry is shown in the main observation.** `Observation.alerts` carries `id`, `kind`, `message`, `severity`, `status`, `expiresAtTick` and `requires` (`src/farmbench/engine/observe.ts#AlertObservation:296-305`), but the imagery alert supplies only `id`/`kind`/`message`/`severity` (`imagery.ts:308-313`). There is no `expiresAtTick`, no days-to-expiry, and no `requires` lever.
- **The enabling refresh tool is not named.** The only tool hint in the imagery domain is the rejection payload `enablingTool: 'soil_test'` on `NO_MANAGEMENT_ZONES` (`imagery.ts:239-250`) — that creates zones, it does not refresh stale imagery. The stale-alert message is the bare string `Imagery reading for F-001 is stale`; a text-only agent cannot learn `order_imagery` from it.
- **`get_imagery_status` reduces staleness to a count.** Its `stale: imageryAlerts(state).length` (`registry/imagery.ts:87`) tells the agent *how many* records are stale but not which one, when it expired, or which tool to call.
- **No dedicated refresh tool exists.** The registry has `order_imagery` (buy a new reading) and `apply_imagery_prescription` (use a fresh one) but no `refresh_imagery` that reuses a prior order's field/product. The agent must rediscover the recipe itself.
- **Rumour orientation is inert.** All seven briefing rumours report `stale: false` in the probe (`orientation.rumours`), because `get_observation` calls `seededBriefingRumours(seed, year, day)` with no `claimDay` (`tools/registry/observe.ts:266-270`), so the default `claimDay = observedDay` makes `rumourItem`'s `observedDay - claimDay > 2` always false (`info-network.ts:203-227`).

## Fix

1. Add `expiresAtTick`/`daysUntilExpiry` and `requires: 'order_imagery'` (with `fieldId`, `productId`) to every imagery alert in `src/farmbench/engine/imagery.ts#imageryAlerts:308-313`, so `buildObservation` surfaces a dated, actionable item.
2. Extend `get_imagery_status` (`registry/imagery.ts:77-89`) to return an array of `{orderId, fieldId, expiresOn, status: 'fresh'|'aging'|'stale', enablingTool: 'order_imagery'}` instead of a bare count.
3. Publish `claimDay` for briefing rumours from state/seeded history rather than defaulting it to `observedDay`, so `stale` can become true; add a `staleInfo` view to `buildObservation`.

## Evidence citations

`src/farmbench/engine/observe.ts#AlertObservation:296-305`, `#buildObservation:1338`; `src/farmbench/engine/imagery.ts#imageryAlerts:296-314`; `src/farmbench/tools/registry/imagery.ts#imageryToolEntries:17-92`; `src/farmbench/tools/registry/observe.ts:251-274`; `src/farmbench/engine/info-network.ts#rumourItem:203-227`, `#seededBriefingRumours:249-260`; `--seed 1` probe fields `orientation`, `imageryTimeline[15].alertShape`, `advice.rumourStaleFlags`.
