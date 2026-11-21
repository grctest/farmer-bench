# Stage 1 — Orientation

## Intended behavior

The agent should see condition, service due, parts on hand, and open jobs before any window is stranded. `lat.md/machinery-labor#Machinery wear` publishes condition, service cadence (`MACHINE_SERVICE_INTERVAL_HOURS`), and grounding; `lat.md/machinery-labor#Shop, parts and preventive maintenance` publishes the optional shop seam; `lat.md/tools#Observations` promises a compact view with alerts and deadlines; `lat.md/tool-catalog#Machinery and labor` lists the machinery/repair tool groups; `lat.md/tool-domains#Schema fallbacks` promises native callers can express real handler arguments.

## What works now

- `get_machinery_status` is exposed for every phase and returns real per-machine truth: `condition`, `engineHours`, `hoursUntilService`, `maintenanceScheduled`, `grounded`, `delivered`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, and winter-fuel/calibration state (`src/farmbench/tools/registry/machinery.ts:140-215`). Seed-1 probe returned all ten starting machines with, for example, `utility_tractor_75` at condition 65, `hoursUntilService: 100`, `grounded: false`.
- `manage_shop` is a single registered tool (`src/farmbench/tools/registry.ts:76,114`) with `action: due | order | open | complete | status` in phases `M/A/E` (`src/farmbench/tools/registry/shop.ts:22-105`). Probe: `manage_shop {action:'status'}` returned `{parts:[], jobs:[], bayHours:16}` on a fresh farm, and `{action:'due'}` returned all ten machines plus infrastructure inspection items.
- After ordering parts the same `status` action showed `oil_filter` quantity 2 with `arrivesDay: 3` and `drive_belt` quantity 1 with `arrivesDay: 4`; after opening a job it showed the job with `quoteCents: 234000`, `labourHours: 4`, and `complete:false`.
- The native tool schema is expressive: `src/farmbench/tools/input-schema-fallbacks.json` records `manage_shop` with `action`, `partId`, `part_id`, `quantity`, `machineId`, `machine_id`, `jobId`, `job_id`, and `fallbackArgKeysFor` merges the common id keys (`src/farmbench/tools/input-schema-fallbacks.ts:147-155`).
- `shopAlerts` is included in the observation alert list (`src/farmbench/engine/observe.ts:936`) and the engine test proves `shop:due:` alerts fire for overdue machines (`tests/unit/engine/shop.test.ts:90-109`).

## What is broken or missing now

1. **Split orientation (MSH-05).** `get_machinery_status` carries no shop data: no on-hand parts, no inbound ETA, no open job list. The agent must remember to call a second tool, `manage_shop status`, to see the shop. `lat.md/machinery-labor#Shop, parts and preventive maintenance` describes one shop seam, but no single read consolidates it.
2. **`due` is coarse (MSH-05).** `maintenanceDue` returns `id`, `kind`, `label`, and a boolean `overdue` only (`src/farmbench/engine/shop.ts:186-217`); it does not return `hoursUntilService`, the exact due day, or the enabling tool. A shop-focused agent cannot rank work by urgency from this result alone.
3. **No enabling-tool hint on shop alerts (MSH-05).** `shopAlerts` messages are only `"<label> is overdue"` and `"Repair job <id> is ready"` (`src/farmbench/engine/shop.ts:317-353`). `noticeEnablingTool` maps `MACHINE_BREAKDOWN` to `repair_machine` but has no `shop:due:` case (`src/farmbench/engine/observe.ts:1952-1966`), so the agent is never told that `manage_shop`, `schedule_maintenance`, or `repair_machine` resolves the alert.
4. **Stale ETA after delivery (MSH-05).** `onHandParts` decides availability by date arithmetic (`src/farmbench/engine/shop.ts:176-184`) but `orderParts`/`openRepairJob` never clear `arrivesDay`. Probe on day 4 still showed `oil_filter` with `arrivesDay: 3` even though `onHandParts` returned 2. The status read looks like inbound stock when it is already on hand.
5. **Observation showed no shop alerts on the probe's early days (informational).** By day 6 nothing was overdue and the one job was complete, so `snapshot(...).observation.alerts` contained no `shop:*` entries — expected, not a defect.

## Exact fixes

- Add a `shop` block to the `Observation` produced by `buildObservation` (`src/farmbench/engine/observe.ts`, near the `shopAlerts(state)` spread at line 936) with `parts` (on-hand and inbound with normalized `arrivesDay`), `jobs` (open jobs with `readyDay` and `quoteCents`), and `bayHoursUsed/bayHours`. Alternatively extend `get_machinery_status` in `src/farmbench/tools/registry/machinery.ts:183-211` with a `shop` summary so one read answers the persona's orientation question.
- Extend `maintenanceDue` (`src/farmbench/engine/shop.ts:186-217`) with `hoursUntilService: machineHoursUntilService(machine)`, a numeric `dueInHours`, and `enablingTool: 'schedule_maintenance' | 'manage_shop' | 'repair_machine'`.
- Add `shop:due:` and `shop:ready:` cases to `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1952-1966`), or carry `enablingTool` directly on the `ShopAlert` shape in `src/farmbench/engine/shop.ts:317-353` and surface it in `observe`.
- On delivery, normalize the parts line: either set `arrivesDay: null` in a nightly shop pass, or have `shopFor`/`manage_shop status` project `arrivesDay: null` for lines whose arrival ordinal is not in the future. Add the projection to `shopFor` so no new nightly seam is needed and golden hashes stay stable.
