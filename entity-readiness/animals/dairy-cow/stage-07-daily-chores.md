# Stage 7 — Daily chores (best and worst)

**Stage verdict: Partially functional (technical).** Feeding, watering, tank cooling, health observation, breeding and collection are reachable and mutate persisted state, but they bypass work-order capacity and do not charge wages. `CARE_TASK_SPECS` lacks milking, tank-check and breeding chores. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| `CARE_TASK_SPECS` list: feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose — **no milking/breeding/tank check** | care table | `src/farmbench/engine/care.ts:19-117` (DC-02) | source-verified |
| `WORK_ORDER_OPERATIONS` has no livestock operation | work-order table | `src/farmbench/engine/scheduler/work-orders.ts:16-39` (DC-02) | source-verified |
| `husbandry_task` pays only `spec.costCents` (0 for feed/water/bedding/inspect) | handler | `src/farmbench/tools/registry/animal-care.ts:259-273` (DC-02) | source-verified |
| `collect` requires parlor/robot but binds no worker; writes milk lot and care stamps | handler | `src/farmbench/tools/livestock/registry-livestock.ts:723-743,916-1001` | source-verified |
| 2x vs 3x milking changes mastitis hazard (0.004/0.008) and yield 1.15x, not labour cost | tick + tool | `livestock-tick.ts:701`; `registry-livestock-husbandry.ts:905-935` (DC-02) | source-verified |
| Skipped milking accumulates `missedMilkings`, cut by 15%/session up to 3 | tick + helper | `livestock-tick.ts:684-688`; `livestock-tick-helpers.ts:526` | source-verified |
| Tank cool-down / cooler service are paid and mutate persisted tank | `manage_dairy` | `animal-care.ts:1264-1336` | source-verified |
| Care status publishes due feed/water/bedding/vet/inspection with enabling tools | `careStatus` | `care.ts:235-280` | source-verified |
| Scheduler docs confirm chores bypass capacity accounting | design | `lat.md/scheduler.md:3-11` | historical/committed-artifact |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:feed\|water\|collect\|treat\|breed\|set_milking\|shelter`; `manage_water`; `husbandry_task {task,herdId,instructionText}`; `manage_dairy {action:'cool_tank'\|'service_cooler'\|'get_dairy_status'}`; `assign_task` for generic chores. Schema keys via `COMMON_TOOL_ARG_KEYS`/`V6_MANAGE_LIVESTOCK_ACTION_KEYS`. | `livestock.ts:8-53`; `animal-care.ts:219-226,1231-1370`; `input-schema-fallbacks.ts:422-449` |
| Registration / availability predicate | Each livestock tool available when `state.livestock.length>0`; `manage_dairy` filters dairy herd; `assign_task` requires lifecycle/worker seam where applicable. | `livestock.ts:18,45`; `animal-care.ts:223,1244-1250` |
| Handler | `feedLivestock` debits lots; `waterLivestock` fills/thaws/tests; `collectLivestock` checks parlor, withdrawal/SCC/tank, computes pricing, mints lot; `husbandry_task` records duty + health delta + cost; `manage_dairy` pays and mutates tank. | `registry-livestock.ts:301,665,1004`; `animal-care.ts:227-289,1264-1336` |
| Engine mutation | `herd.care` ledger, `feedReserveKg`, `waterReserveL`, `productUnits`, `tankTempC`, `cooler`, `lactationDay`, `missedMilkings`, `scc`, `healthPct`; inventory lot minted on collect. | `care.ts:298-356`; `registry-livestock.ts:916-1001`; `livestock-tick.ts:1144-1155` |
| Scheduler / Night caller | **No work-order path for dairy chores** (DC-02). State advanced by the livestock tick (daily/Night); labour Night pass handles payroll/duties but not milking chore settlement. | `scheduler/work-orders.ts:16-39`; `livestock.ts:510`; `src/farmbench/engine/labor-system.ts` |
| Persisted state + invariants | Care records capped at `MAX_CARE_TASK_RECORDS=20`; care quantities non-negative; product units non-negative; lot ids unique. | `care.ts:119`; `invariants-livestock.ts:262-279`; `invariants.ts:811` |
| Observation / alert | `get_herd_status` care-due reasons, `get_action_capacity`, `get_dairy_status`, `buildObservation` opportunities/deadlines with enabling tools. | `care.ts:235-280`; `src/farmbench/engine/observe.ts`; `tools.md:19-24` |
| Ledger / NAV settlement | `payCost` posts care cost (often 0); collect posts inventory debit / livestock_sales credit; cool-down/service post real cash; wages are **not** charged per chore. | `animal-care.ts:267-272`; `registry-livestock.ts:917-929`; `animal-care.ts:1264-1336` |
| Exact source symbols | `CARE_TASK_SPECS`, `recordCareTask`, `careStatus`, `collectLivestock`, `setMilkingRoutine`, `cool_tank`/`service_cooler` handlers, `capacityResourcesForState` (not used by these chores) | as cited above |
| Evidence class | `source-verified`; scheduler limitation is `committed-artifact`/`historical` design note | — |

## Gate notes

- **Exposed PASS / Reachable PASS**: all actions reachable; a parlor or robot is a real prerequisite.
- **Executed PARTIAL**: synchronous mutations occur, but no qualified-worker binding/queue and no wage per chore (DC-02).
- **Effective PARTIAL**: milking schedule changes yield/hazard; cooling works; missing chores degrade health via care ledger.
- **Observable/recoverable PASS**: care due, enabling tools, cool-down recovery; blocked collect returns specific codes.
- **Settled/durable PASS**: care records/lots/ledger persist.
- **Repeatable/economical PARTIAL**: a second chore cycle works; 2x/3x labour-cost difference absent (DC-02).

Runtime behaviour was **not re-probed**.
