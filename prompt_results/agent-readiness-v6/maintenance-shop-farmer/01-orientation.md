# Stage 1 — Orientation

Persona question: can the agent ground itself in condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours, open jobs, grounded/out-of-service state, and the next recovery tool before acting?

## Gate result

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_machinery_status` and `manage_shop` each have exactly one registry entry; `get_observation` is order 0 in `src/farmbench/tools/registry/observe.ts#observeToolEntries`. No placeholder/shadow duplicate. [S] |
| Reachable | Pass | `manage_shop` phase `'M/A/E'`, domain `machinery`, no `prerequisite`/`available` predicate; `get_machinery_status` is phase `'*'`; both admitted by `isAgentAdmitted` and `availableToolsForState`. [S] |
| Executed | Pass | Dispatcher guard chain runs `validateToolArgs` → handler → `assertStateInvariants`; `manage_shop action=due/status` are read-shaped switch branches returning `{state, code:'OK', data}`. [S] |
| Effective | Pass | Reads are derived from live state: `machineHoursUntilService`, `machineGrounded`, `shopFor`, `maintenanceDue`, `shopAlerts`. No caller-supplied economics. [S] |
| Observable/recoverable | Partial | `manage_shop action=due` stamps `enablingTool:'manage_shop'` on each alert; `get_observation`'s shop alerts (from `shopAlerts`) do **not** carry an `enablingTool`, so the observation surface alone does not name the next tool (MSH-21). [S] |
| Settled/durable | Pass (read-only) | No state mutation; no ledger/NAV posting for this stage. [S] |
| Repeatable/economical | Pass (read-only) | Pure reads; no hidden state. [S] |

## Complete trace

- **Public tools / exact schema.** `manage_shop` (`src/farmbench/tools/registry/shop.ts#shopToolEntries`, order 112.1, domain `machinery`, action `manage_shop`, phase `M/A/E`) accepts `action` (`due|order|open|complete|upgrade|status`), `verb` alias, `partId|part_id`, `quantity`, `machineId|machine_id`, `jobId|job_id`, `hours`. Provider schema is generated from `fallbackInputSchema` and narrowed by `mutationToolArgKeys`; see [02-parts.md](02-parts.md) and MSH-13 for the gap. `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, order 43) and `get_observation` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0). [S]
- **Registration and availability.** `TOOL_REGISTRY` built once and sorted (`src/farmbench/tools/registry.ts:844-905`); `TOOL_BY_NAME` throws on duplicates (`:908-917`); `providerVisibleTools` filters `isAgentAdmitted` (`:962-970`); `availableToolsForState` applies phase, `available`, `prerequisite`, livestock and external-labor gates (`:1054-1088`). [S]
- **Handler.** `manage_shop action=due` calls `maintenanceDue(state)` and `shopAlerts(state)` and maps each alert to `{id, enablingTool:'manage_shop'}` (`src/farmbench/tools/registry/shop.ts:37-58`). `action=status` returns `parts`, `jobs`, `bayHours`, `bayCapacitySource` (`:113-127`). `get_machinery_status` publishes `condition`, `engineHours`, `hoursUntilService`/`dueInHours`, `odometerKm`/`dueInKm`, `maintenanceScheduled`, `grounded`, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, fuel/winter fields (`src/farmbench/tools/registry/machinery.ts:691-740`). [S]
- **Engine mutation.** None — all reads. `machineHoursUntilService` = `max(0, 100 - (engineHours - lastServiceEngineHours))` (`src/farmbench/engine/machinery.ts:240-247`); `machineGrounded` = `condition < 40` (`:651,:722-724`); `maintenanceDue` combines hour/distance clocks with dated infrastructure inspections (`src/farmbench/engine/shop.ts:270-305`). [S]
- **Scheduler/Night caller.** `shopAlerts` has a live caller in `src/farmbench/engine/observe-views.ts:5070` and is merged into `get_observation` alerts (`:5091-5107`); `maintenanceDue` has live callers in the shop registry and inside `shopAlerts`. [S]
- **Persisted state / invariants.** `ShopState` is optional (`state.extendedSystems.shop`), validating `parts.length<=12`, `jobs.length<=12`, `bayHours>=0`, unique part ids, non-negative quantities (`src/farmbench/engine/state/invariants-extra.ts#assertShopState`, called from `src/farmbench/engine/state/invariants.ts:203`). [S]
- **Observation/alert.** `shopAlerts` emits overdue service (medium), ready jobs (low), service-due-after-repair (low, message names `schedule_maintenance`), and replacement-cover rows for every out-of-service machine (`src/farmbench/engine/shop.ts:468-558`). `get_observation` alert inference (`enablingTool ?? salesAlertEnablingTool ?? requires ?? /call (\w+)/`) finds no enabling tool for the ready/overdue shop alerts (MSH-21). [S]
- **Ledger/NAV.** No settlement in this stage; the alerts are advisory reads. Replacement-cover rows quote money but post nothing (`quoteRepairReplacementCover` is pure; see [04-repair-jobs.md](04-repair-jobs.md)). [S]
- **Exact source symbols.** `src/farmbench/tools/registry/shop.ts#shopToolEntries`; `src/farmbench/engine/shop.ts#maintenanceDue`, `#shopAlerts`, `#shopFor`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (status readout); `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#machineGrounded`; `src/farmbench/engine/observe-views.ts` (shopAlerts fan-in); `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#providerVisibleTools`. [S]

## Evidence matrix

| Claim | Class | Source |
| --- | --- | --- |
| Single `manage_shop` registration, phase M/A/E, no prerequisites | [S] | `src/farmbench/tools/registry/shop.ts:23-134`; `registry.ts:844-905` |
| Condition / engine hours / service countdown / grounding disclosed | [S] | `src/farmbench/tools/registry/machinery.ts:691-740`; `machinery.ts:240-247,722-724` |
| Parts ETAs, on-hand stock, bay hours, open jobs disclosed | [S] | `src/farmbench/tools/registry/shop.ts:113-127`; `shop.ts#PartsLine/#RepairJobRecord` |
| Shop alerts reach `get_observation` | [S] | `src/farmbench/engine/observe-views.ts:5070,5091-5107` |
| Observation shop alerts lack `enablingTool` | [S] | `src/farmbench/engine/shop.ts:483-517`; `observe-views.ts:5091-5101` (MSH-21) |
| Shop seam invariant caps | [S] | `src/farmbench/engine/state/invariants-extra.ts:1206-1227` |
| Runtime availability of these tools in a real session | Not re-probed | Static evidence only (no dispatcher probe authorized) |

## Stage verdict

**Fully functional for orientation** except for the observation-surface recovery hint (MSH-21, Low). An agent using `manage_shop action=status|due` plus `get_machinery_status` can see every required state variable; the only material gap is that `get_observation` alone does not name the next shop tool.
