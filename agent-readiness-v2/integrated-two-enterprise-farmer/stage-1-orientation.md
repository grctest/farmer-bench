# Stage 1 — Orientation (both domains visible at season start)

## Intended behavior

The agent must see both enterprises and the shared scheduler before it acts. `lat.md/state-model.md#Active domains` says optional enterprises activate from state presence via `hasDomain`/`activeDomains`; `lat.md/tools.md#Observations` and `lat.md/tool-catalog.md#Observation and memory` say `buildObservation` projects fields, herds, work orders, alerts, and deadlines so the agent can ground itself; `lat.md/simulation.md#Phase clock` fixes the four-phase day. Profit levers are defined in `lat.md/tool-catalog.md#Info, compliance, and systems` and `lat.md/engine-support.md#Effects and commands`.

## What works now

- All five orientation tools are registered once and return real state. Seed-1 probe: `get_field_status` → `OK` with `F-001` (40 ac, soil/stand/zones); `get_herd_status` → `OK` with the opening layer herd; `get_apiary_quality` → `OK` with `colonies: []`; `get_profit_levers` → `OK` with cross-domain levers; `get_action_capacity` → `OK`. Sources: `src/farmbench/tools/registry/observability.ts:75-178`, `src/farmbench/tools/registry/foundation.ts:63-178`, `src/farmbench/tools/registry/profit-levers.ts:17-44`, `src/farmbench/tools/registry/scheduler.ts:99-162`.
- `get_profit_levers` is genuinely cross-domain: `visibleProfitOpportunities` gates levers on fields, livestock, apiary, value-added, perennial and storage seams (`src/farmbench/engine/profit-opportunities.ts`, exposed via `src/farmbench/engine/observe.ts:841-848`).
- Observation now carries up to four structured opportunities with `id`/`tool`/`label`/`requires` (`src/farmbench/engine/observe.ts:343-349,841-848`), plus state-backed contract/insurance/certification/lease/compliance deadlines on a 60-day horizon (`lat.md/tools.md#Observations`, `src/farmbench/engine/observe.ts:920-922`). This closes the v1 "no actionable levers" gap (IE-12 partial).
- Domain-specific alerts are imported and surfaced: `forageAlerts` (`observe.ts:95,697`), `manureAlerts` (`:104,699`), `poultryAlerts` (`:108,700`), `herdWorkAlerts` (`:99,708`), plus cash-flow alerts (`:821-830`). Both enterprises appear in the same observation.
- **Capacity is finally legible and real (IE-4a FIXED).** The probe reported `machines: 10`, `schedulableMachines: 10`, `crew: 2`, `workOrders: 0`. `capacityResourcesForState` derives slots from employed hands and the delivered, serviceable fleet (`src/farmbench/engine/scheduler/capacity.ts:40-69`), and the run path applies it in `runScheduler` (`src/farmbench/engine/scheduler/index.ts:260`); `createSession` validates the same derived resources (`src/farmbench/runner/dispatcher.ts:286-289`). This matches `lat.md/scheduler.md#Crew capacity caveat`.
- Adding the second domain flips availability on the next call: `buy_livestock` and `manage_bees establish` produced real `H-002`/`H-003` herds and colony `B-001` in the probe; gating is at `src/farmbench/runner/dispatcher.ts:865-884`.

## What is broken or missing now

1. **Observation still has no `domains` or `capacity` block.** `Observation` (src/farmbench/engine/observe.ts:353-425) exposes `fields`, `herds`, `workOrderCount`, `crewHired` and `opportunities`, but no aggregated active-domain list and no machine/crew/queue readout in the single observation; the agent must call `get_action_capacity` separately. `buildObservation` still does not import `activeDomains`. (IE-12, STILL-OPEN)
2. **The work-order observation hides arbitration data.** `WorkOrderObservation` is `Pick<WorkOrderState, 'id'|'operation'|'fieldId'|'status'|'progressPct'|'pausedReason'>` (src/farmbench/engine/observe.ts:200-208) — `priority`, `dueDay`, `machineId`, `operatorId`, `acres`, and any domain tag are omitted (mapper at `:616-629`). An agent cannot see *why* crop work waits while other work proceeds.
3. **Alert coverage remains narrow.** The work-order alert loop handles only `paused_weather`, `paused_operator`, `proposed` (src/farmbench/engine/observe.ts:642-648); `queued` and `paused_zone_blocked` are invisible until a Night overdue notice. (IE-12)
4. **"Active domains" are still feature flags, not enterprises.** `activeDomains` derives `farm/livestock/apiary/bees/machinery/storage/manure` from non-empty arrays (`src/farmbench/engine/active-domains.ts:11-35`). There is no crop/forage/per-enterprise identity, so the agent cannot ask which enterprise owns a seam. (IE-4b)
5. **`assertDomainCapabilities` still has no callers.** The validator named in `lat.md/state-model.md#Active domains` is defined at `src/farmbench/engine/active-domains.ts` but never composed into `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`). (IE-11)
6. **The canonical opening is not a clean two-enterprise start (IE-13 STILL-OPEN).** `src/farmbench/engine/scenario.ts:113-126` seeds a 60-head `layer` herd `H-001`; `:429` seeds `apiary: []`. A bees+crop or beef+crop persona must carry or divest the layer herd; there is no single "retire enterprise" tool and no two-enterprise opening scenario.
7. **Provider schemas are expressible now (IE-1 FIXED).** `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` into every generated schema (`src/farmbench/tools/input-schema-fallbacks.ts:24-169`, `src/farmbench/tools/registry.ts:228,310`); the shared set includes `site`, `inventoryLotId`, `quantityKg`, `colonyId`, `species`, `head`, `offerId`, `hiveCount`, `focus`, `unit`, and the JSON inventory includes `manureKg`, `applicationMethod`, `hoursToIncorporation`, `components`, `feedstockKg`. Direct calls with these arguments succeeded in the probe.

## Verification

Seed-1 dispatcher probe: orientation tools all `OK`; `buy_livestock feedlot` → `H-002`, second `buy_livestock beef_cow_calf` → `H-003` (probe 2), `manage_bees establish` → `B-001`; `get_action_capacity` reported 10 machine slots. No live model provider used.

## Exact fixes

- Add `domains: readonly string[]` (from `activeDomains(state)`) and a `capacity: { active, queued, paused, machineSlots, crewSlots }` block to `Observation` and its builder (`src/farmbench/engine/observe.ts:353`, `:834-929`), populated from live scheduler resources.
- Extend `WorkOrderObservation` with `priority`, `dueDay`, `domain`, `machineId`, `operatorId`, `acres`; add `queued`/`paused_zone_blocked` alert branches near `observe.ts:642-648`.
- Compose `assertDomainCapabilities(state)` into `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- Add a two-enterprise opening scenario in `src/farmbench/engine/state/opening-scenarios.ts` (or a divest-enterprise tool) exposed through run config/CLI.
