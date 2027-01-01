# Stage 1 — Orientation

Goal: verify that an agent can read harvest readiness, real scheduler slots,
cart/crew records, regional contractor capacity and alerts without assuming
advisory records consume capacity.

All claims below are **source-verified** on `farmbench` / `realism_v1` /
`standard` opening / 365-day horizon (see [README.md](README.md)).

## Tools in this stage

| Tool | Action | Phase | Domain | Provider schema (canonical keys) |
|---|---|---|---|---|
| `get_field_status` | read | `*` | `observe` | `field_id`, `field_ids`, `zone_id`, `include_zones`, `cursor`, `limit`, plus generic read filters (observed surface: `cursor, days, field_id, field_ids, from_day, item_id, limit, mode, offset, seasonId, standPlanId, stand_id, to_day, year_index, zone_id`) |
| `get_action_capacity` | read | `*` | `scheduler` | `cursor, days, from_day, limit, mode, to_day, year_index, zone_id` (+`dry_run`) |
| `get_machinery_status` | read | `*` | `machinery` | `cursor, days, from_day, implement_id, limit, machine_id, mode, to_day, year_index, zone_id` (+`dry_run`) |
| `get_contractor_market` | read | `*` | `machinery` | `days, fromDay, limit, mode, rate_card_id, toDay, yearIndex, zone_id` (+`dry_run`) |
| `manage_harvest action=status` | read | `M/A/E` | `field_work` | `action`/`verb`; returns carts, crews, strawFates, alerts, harvestSummaries |

Registration: `get_field_status` is entry 1.5 in
`src/farmbench/tools/registry/observability.ts#observabilityToolEntries`;
`get_action_capacity` is entry 9 in
`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`;
`get_machinery_status` and `get_contractor_market` are entries 43 and 71.9 in
`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`;
`manage_harvest` is entry 115.1 in
`src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries`.
All are admitted by `src/farmbench/tools/registry.ts#isAgentAdmitted`
(no `placeholder`/`agentSafe:false`) and exposed by
`src/farmbench/tools/registry.ts#availableToolsForState` in their declared
phases (`*` always, `M/A/E` in the three interactive phases). `manage_harvest`
has no `prerequisite` domain and no `available` predicate, so it is reachable
from the opening state in M/A/E.

## Trace

| Layer | Evidence (symbol) | Class |
|---|---|---|
| Provider schema | `exportToolSchemas` projects `manage_harvest` as a closed mutation schema with `action`, `order_id`, `cart_id`, `cartCapacityBu`, `crew_id`, `startDay`, `days`, `crop_id`, `acres`, `field_id`, `fate`, `verb` (module evaluation of `src/farmbench/tools/registry.ts#exportToolSchemas`). Required keys come from `input-schema-fallbacks.ts#fallbackArgKeysFor` + `AUDITED_TOOL_ARG_KEYS.manage_harvest` (`acres`, `orderId` honoured). | source-verified |
| Dispatcher validation | `validateToolArgs` → `normalizeToolArgKeys` mirrors snake_case to camelCase; handler uses `stringArgAny`/`numberArg` in `harvestLogisticsToolEntries`. | source-verified |
| Handler | `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` (`action=status` returns `logisticsFor(state)` carts/crews, filtered `strawFates`, `harvestLogisticsAlerts(state).map(a => a.id)` and `state.harvestSummaries`). | source-verified |
| Engine mutation | read-only (`state` returned unchanged). | source-verified |
| Scheduler / Night caller | none needed for reads. | source-verified |
| Persisted state / invariants | `state.extendedSystems.harvestLogistics` validated by `src/farmbench/engine/state/invariants-extra.ts#assertHarvestLogisticsState` via `assertStateInvariants`; `state.harvestSummaries` validated by `assertHarvestSummaryState`; `FieldState.strawFate` in `src/farmbench/engine/state/field-state.ts#FieldState`. | source-verified |
| Observation / alert | `observe-views.ts` field rows include `residueKgHa` and `strawFate` when set; `get_field_status` does not publish either. `buildObservation` tail includes `harvestLogisticsAlerts(state)` (`src/farmbench/engine/observe.ts#buildObservation` → `buildObservationTail`, line ~7635) with `enablingTool: 'manage_harvest'` on every alert. | source-verified |
| Ledger / NAV | reads only; no ledger/NAV mutation. | source-verified |
| Capacity interaction | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew from payroll and machines/trucks from the serviceable fleet only; it never reads `harvestLogistics` or contractor bookings. Booking a custom crew therefore does not consume scheduler slots (correct for an external crew; documented). | source-verified |

## Gate results

- **Exposed:** pass. Each tool has one registry entry, correct phase/domain,
  is provider-visible, and its schema admits the handler's arguments (module
  evaluation of `exportToolSchemas`).
- **Reachable:** pass for reads. `manage_harvest action=status` is reachable
  from the opening state in M/A/E. Note the opening state has `workOrders: []`
  (`src/farmbench/engine/scenario.ts`), so a cart assignment (`action=cart`)
  is not reachable until a work order exists; `action=status` is reachable
  immediately.
- **Executed:** pass (simple state read, no mutation path).
- **Effective:** pass for the reads: field stage/moisture, real capacity,
  machinery list and regional contractor quotes are all derived from state
  (not caller values). One gap: `get_field_status` does not publish hand-harvest
  crew coverage or the `HAND_HARVEST_LABOUR` requirement; an agent must infer
  that `harvest_field` will queue with `HAND_HARVEST_CREW_REQUIRED`.
- **Observable and recoverable:** mostly pass. `manage_harvest status` returns
  alert **ids only** (`harvestlog:...`), without message/severity; the full
  alert objects are only in `get_observation`. A `action=cart` failure returns
  `NOT_FOUND` with `{orderId}` and no `enablingTool` hint.
- **Settled and durable:** not applicable (read-only) except that the records
  it reads have the durability defects recorded in stages 2–3 and HL-09.
- **Repeatable and economical:** not applicable to reads; see stage 7.

## Evidence matrix

| Question the prompt asks | Finding | Class |
|---|---|---|
| Harvest readiness visible? | `get_field_status` exposes stage/moisture; hand-harvest crew requirement is not published there | source-verified |
| Real scheduler slots visible? | `get_action_capacity` calls `capacityResourcesForState` (payroll + serviceable fleet) | source-verified |
| Cart/crew records visible? | `manage_harvest action=status` and `get_observation` alerts | source-verified |
| Regional capacity visible? | `get_contractor_market` (8 weeks × 9 services, `contractorMarketView`) | source-verified |
| Alerts actionable? | alerts name `manage_harvest`; `status` returns ids only | source-verified |
| Do advisory records consume capacity? | No — `capacityResourcesForState` never reads `harvestLogistics` | source-verified |

## Stage verdict

**Fully functional as an orientation surface**, with two low-friction gaps
(hand-harvest requirement not in `get_field_status`; status alert rows id-only).

---

## Implementation update (2026-12-31)

The two low-friction gaps named in this stage are closed: `manage_harvest action=status` now returns full alert objects (message/severity/enablingTool) instead of bare ids (HL-10), and the hand-labour QUEUED refusal now names `manage_harvest` as its enabling tool. `get_field_status` still does not publish hand-harvest crew coverage (out of scope for HL-01..HL-10, retained as an orientation note). The verdict above is the pre-remediation audit record; current status is in [README.md](README.md).
