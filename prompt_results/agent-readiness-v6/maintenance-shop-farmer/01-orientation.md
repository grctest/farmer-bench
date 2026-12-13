# Stage 1 - Orientation

Persona reads fleet condition, engine hours, service countdown, parts ETAs/stock, bay hours, open jobs and recovery hints before deciding anything. Fixed setup: seed `42`, ruleset `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Value | Class |
| --- | --- | --- |
| `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:651-...` (entry starts line 652; name 655), domain `machinery`, phase `*` | source-verified |
| `manage_shop` | `src/farmbench/tools/registry/shop.ts:23-134`, order `112.1`, domain `machinery`, action `manage_shop`, phase `M/A/E` | source-verified |
| `get_observation` | `src/farmbench/tools/registry/observe.ts`; shop alerts are folded into observations at `src/farmbench/engine/observe-views.ts:4430` | source-verified |
| Registry | `shopToolEntries` is spread once into `orderedTools` (`src/farmbench/tools/registry.ts:139`); `TOOL_REGISTRY` asserts duplicate names at construction (`registry.ts:787,851-860`) | source-verified |
| Availability | `availableToolsForState` (`registry.ts:955-979`) filters by phase only for `manage_shop`/`get_machinery_status` - neither declares `available` or `prerequisite` | source-verified |
| Provider visibility | both are non-placeholder (`providerVisibleTools`, `registry.ts:986-988`) | source-verified |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry, phase `M/A/E`, no shadow registration | pass | `shopToolEntries`, `TOOL_REGISTRY` | source-verified |
| Exposed | provider schema admits every handler argument | **fail** for `manage_shop` (`quantity`, `machineId`, `hours` dropped - MSH-13) | `fallbackInputSchema`, `mutationToolArgKeys` | source-verified |
| Reachable | no state prerequisite; opening farm has machines so `due`/`status` return rows | pass | `availableToolsForState`, `maintenanceDue` | source-verified |
| Executed | handler reads `action`/`verb`, aliases `partId`/`part_id`, `machineId`/`machine_id`, `jobId`/`job_id` | pass (`hours` reachable only via the broad dispatch schema) | `registry/shop.ts:33-131` | source-verified |
| Effective | `due` reports both service clocks (hours + 500 km) and dated infrastructure inspections; `status` reports parts, jobs and bay hours | pass | `maintenanceDue` (`shop.ts:251-286`), `shopFor` (`92-105`) | source-verified |
| Observable | due/overdue alerts, ready-job alerts, replacement quotes published in observation | pass, but enabling-tool mapping is dead for shop alert ids (MSH-21) | `shopAlerts` (`450-539`), `observe-views.ts:4430` | source-verified |
| Recoverable | `status`/`due` are non-destructive reads; no cancel action for an open job | partial (MSH-14) | `shopToolEntries` | source-verified |
| Durable | reads only; no state write | pass | - | source-verified |

## Trace

1. **Tool/schema.** `manage_shop` has no hand-written `inputSchema` (`registry/shop.ts:24-132`), so `TOOL_REGISTRY` builds one from `fallbackInputSchema('manage_shop')` (`registry.ts:390-420,799-847`). `TOOL_ARG_KEYS_BY_NAME['manage_shop']` is `action, partId, part_id, quantity, machineId, machine_id, jobId, job_id` (`src/farmbench/tools/input-schema-fallbacks.ts:303`, JSON `tools.manage_shop`), but `mutationToolArgKeys` (`registry.ts:347-368`) keeps only keys whose words appear in the tool description. The description (`registry/shop.ts:31-32`) names parts, job, bay and capacity, so the provider-visible schema is effectively `{action, part_id, job_id, dry_run}`. `quantity`, `machine_id` and `hours` survive only in the dispatch-only `validationInputSchema` (`registry.ts:825-846`, `validationSchemaFor('machinery', true)`), which the provider never sees.
2. **Availability.** `availableToolsForState(state, phase)` returns the entry in morning/afternoon/evening because `isToolAvailableInPhase` maps `M/A/E` (`registry-types.ts:152-163`). There is no domain prerequisite and no `available(state)` predicate, so the shop is usable on day 1 and after any bankruptcy-free state.
3. **Handler.** `invoke` normalizes with `asRecord`, reads `stringArgAny(input,'action','verb')`, and switches on `due | order | open | complete | upgrade | status` (`registry/shop.ts:34-130`). Unknown action returns `VALIDATION_ERROR` with the action echoed.
4. **Engine.** `due` calls `maintenanceDue` (`shop.ts:251-286`) and `shopAlerts` (`450-539`); `status` calls `shopFor` (`92-105`). Both are pure reads over `state.machinery.machines`, `state.extendedSystems.infrastructure.assets` and the optional `state.extendedSystems.shop` seam.
5. **Persisted state.** `ShopState` is an optional augmentation of `ExtendedSystemsState` (`shop.ts:64-76`); opening scenario has no shop seam, so `shopFor` returns `{parts: [], jobs: [], bayHours: 16}`.
6. **Observation.** `shopAlerts` output is appended to the observation alerts (`observe-views.ts:4430`). `get_machinery_status` additionally publishes per-machine `condition`, `engineHours`, `outOfService`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `maintenanceScheduled`, `grounded`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` and `repairResumeWorkOrderIds` (`registry/machinery.ts:708-759`).
7. **Ledger/NAV.** Read-only; no posting.
8. **Invariants.** `assertShopState` bounds parts/jobs at 12 lines each and requires unique part ids and non-negative quantity (`src/farmbench/engine/state/invariants-extra.ts:1188-1209`, called from `invariants.ts:197`).

## Notes

- Orientation is complete and honest: both service clocks (100 h and 500 km) are disclosed together (`shop.ts:243-250`), and the machinery status readout is the same state the scheduler and Night pass consume.
- Infrastructure due rows compare `asset.dueDay < state.clock.day` without the year index (`shop.ts:278`), so a stale prior-year due day reads overdue forever (MSH-22, Low).
- `shop:ready`/`shop:due` are registered as notice codes (`observe-alerts.ts:3853-3857`) but shop alerts carry ids, not codes, so no enabling tool is attached to them (MSH-21, Low).
