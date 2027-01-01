# Stage 1 — Orientation

Persona question: at the start of each day, can the agent see condition, engine hours,
service countdown, part ETAs/on-hand stock, bay hours, open jobs, grounded/out-of-service
state, and the recovery tools?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** `manage_shop` now publishes a closed provider
schema with every operative argument and the action enum (MSH-13); `due` names
`inspect_infrastructure_asset` for infrastructure lines and `schedule_maintenance`
for machine lines (MSH-30); and the per-round observation machine slice publishes
engine hours, service countdown, odometer, out-of-service, maintenance-scheduled
and open shop jobs (MSH-36). Verified by targeted tests.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Partially functional.** All three orientation tools exist and are
provider-visible, but the shop's provider schema is empty of operative arguments
(MSH-13) and the per-round observation hides engine hours and shop state (MSH-36).

## Trace

| Element | Exact source | Evidence |
|---|---|---|
| Public tool | `get_machinery_status` — `tools/registry/machinery.ts#machineryToolEntries` (order 43), phase `*`, domain `machinery` | source-verified |
| Public tool | `manage_shop action=due` / `status` — `tools/registry/shop.ts#shopToolEntries` (order 112.1), phase `M/A/E` | source-verified |
| Public tool | `get_observation` — `engine/observe.ts#buildObservation` | source-verified |
| Registration | `tools/registry.ts#TOOL_REGISTRY` includes `shopToolEntries` at line 140; duplicate-name guard `TOOL_BY_NAME` throws on a second registration. Exactly one `manage_shop` entry. | source-verified |
| Visibility | `providerVisibleTools` filters `isAgentAdmitted` (`placeholder !== true && agentSafe !== false`). `manage_shop` sets neither, so it is provider-visible. | source-verified |
| Availability | `availableToolsForState` filters by phase and gates; `manage_shop` has no `available`, no `prerequisite`, so admitted in morning/afternoon/evening. `get_machinery_status` has phase `*`. | source-verified |
| Schema | `manage_shop` has no hand-written `inputSchema`; `fallbackInputSchema` narrows `fallbackArgKeysFor('manage_shop')` by description words. `TOOL_ARG_KEYS_BY_NAME['manage_shop']` is absent, so only `action ∪ COMMON_TOOL_ARG_KEYS` is considered; the resulting provider schema is `{action, dueDay, dueYearIndex, evidenceComplete}`. `machineId`/`quantity`/`hours`/`partId`/`jobId` are not advertised. | source-verified (computed from `registry.ts#mutationToolArgKeys` + `input-schema-fallbacks.ts#fallbackArgKeysFor`) |
| Validation | `runner/tool-validation.ts#validateToolArgs` validates a generated tool against the domain-wide closed `validationInputSchema` (`VALIDATION_ARG_KEYS` includes `partId`, `jobId`, `machineId`, `quantity`, `hours` from `raw.all`), then runs the unsupported-argument policy. A direct call with those args therefore passes validation even though the provider schema never offered them. | source-verified |
| Dispatcher | `runner/dispatcher.ts#invokeTool` → `invokeToolCore` (guards, idempotency) → `validateToolArgs` → handler. | source-verified |
| Handler | `shopToolEntries` `case 'due'`: returns `maintenanceDue(state)` mapping plus `shopAlerts(state)` ids with `enablingTool: 'manage_shop'`; `case 'status'`: `shopFor(state)` parts/jobs/bayHours and `bayCapacitySource`. | source-verified |
| Engine read | `engine/shop.ts#maintenanceDue` — every machine with `machineHoursUntilService` and `kmUntilService` (500 km clock), plus every infrastructure asset (`dueDay`). `engine/shop.ts#shopAlerts` — overdue lines, ready jobs, service-due after a repair, replacement cover per out-of-service machine. | source-verified |
| Machinery read | `get_machinery_status` publishes `condition`, `engineHours`, `outOfService`, `hoursUntilService`, `odometerKm`, `dueInKm`, `maintenanceScheduled`, `grounded`, `delivered`, plus lease and cold-regime state. | source-verified |
| Observation | `buildObservation` includes `machines` (`condition`, `grounded`, `available`, `laidUp`, `readyTick`, `coldStartRiskPct`, `enablingTool: repair_machine` when grounded/out) and alerts from `observe-views.ts` which spreads `shopAlerts(state)`. `observe-alerts.ts` maps `shop:due` → `schedule_maintenance`, `shop:ready` → `manage_shop`, `shop:service-due` → `schedule_maintenance`. | source-verified |
| Persisted state | `ExtendedSystemsState.shop` (`parts`, `jobs`, `bayHours`), optional; `assertShopState` enforces caps, unique part lines and non-negative quantities. | source-verified |
| Ledger / NAV | read-only paths post nothing. NAV reads `machine.resaleValueCents` via `scoring.ts:863`. | source-verified |
| Recovery tools | `repair_machine`, `schedule_maintenance`, `manage_shop action=open`, `activate_work_order`, `refuel`, `repair_infrastructure_asset`/`inspect_infrastructure_asset`. | source-verified |

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | **Fail** | Exactly one registration, correct phase/domain, provider-visible — but the exported schema does not admit the handler's real arguments (MSH-13). |
| Reachable | **Pass (by state)** | No prerequisite/availability gate; a fresh farm has no shop seam so `shopFor` returns the default 16 bay hours and empty parts. |
| Executed | **Pass (source)** | `due`/`status` are pure reads that always return `OK`. |
| Effective | n/a | read only. |
| Observable | **Partial** | `get_machinery_status` and `manage_shop status` disclose everything required; the per-round `machines` observation omits engine hours, service countdown and shop state (MSH-36); infrastructure `enablingTool` is wrong (MSH-30). |
| Settled | n/a | no mutation. |
| Repeatable | **Pass (source)** | reads are idempotent. |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| Exactly one `manage_shop` registration and no placeholder | source-verified | pass |
| Provider-visible set includes `manage_shop` and `get_machinery_status` | source-verified | pass |
| Phase availability (M/A/E for shop, `*` for machinery status) | source-verified | pass |
| Provider schema advertises operability args | source-verified | **fail (MSH-13)** |
| Service countdown / ETAs / bay hours / open jobs disclosed by a tool | source-verified | pass via `manage_shop due|status` |
| Per-round observation discloses engine hours + shop state | source-verified | **partial (MSH-36)** |
| Grounded / out-of-service state + recovery hint | source-verified | pass |
| Read-only orientation posts no ledger/NAV change | source-verified | pass |
| Runtime orientation round | runtime-probed | **not re-probed** |
