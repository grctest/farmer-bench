# Stage 6 — Windows

**Stage verdict: Fully functional** with the CT-01 gate inconsistency noted where
it changes booking. Smoke/lightning flags are derived on the `weather.ops`
stream, cached nightly into an opt-in seam, and combined with trafficability
into spray/harvest/outdoor statuses and canonical codes. **Evidence class:
source-verified**; runtime not re-probed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry | Phase / domain |
|---|---|---|---|
| `manage_work_windows` (`enable`, `read`) | `tools/registry/work-windows.ts#workWindowToolEntries` L18 | order 108.0 | `M/A/E` / `observe` |
| `get_field_microclimate` | `observability.ts` L2378 | order 1.9 | `*` / `observe` |
| `get_field_status` | `observability.ts` L495 | order 1.5 | `*` / `observe` |

`assessWorkWindow` / `workWindowGate` are **not** standalone tools: they are
called by the field-work handlers, the scheduler dispatch gate and the reads
above. No duplicate registration found.

## Exact schema / arguments observed

- `manage_work_windows`: `action`/`verb` ∈ `enable|read`; `read` accepts
  `fieldId`/`field_id` to supply field trafficability (work-windows.ts L42–58).
- `get_field_microclimate`: `fieldId`/`field_id`; returns `workWindow.spray` and
  `workWindow.outdoor` status/code/enablingTool (observability.ts L2429–2440).

## Handler → engine → Night caller → recovery

| Step | Exact source symbol | Effect |
|---|---|---|
| Derive | `engine/work-windows.ts#workWindowForDay` L94–121 | `rngPhaseCoordinate(year,'work-window','day',day)`; smoke = `uniform(seed,'weather.ops',...) × 100` rounded; lightning = `bernoulli(0.06 × (day 120–260 ? 2 : 0.4))`; `restartDelayHours = 2` when lightning. |
| Enable | `work-windows.ts#enableWorkWindows` L127–141 | Seeds `extendedSystems.workWindow.today` with the current day using the run seed (falls back `'farmbench'`). Idempotent. |
| Night cache | `work-windows.ts#advanceWorkWindowNight` L148–186; called by `engine/labor-system.ts#advanceLaborNight` L540–543 inside `createLaborSystem` | Caches **day+1** (rolling into next year: day 365 → year+1/day 1) so morning reads see the worked day. `wildfire_smoke` active event lifts the cached smoke index to at least the previous value; absent seam → state unchanged (neutral reads, no crash). |
| Assess | `work-windows.ts#assessWorkWindow` L189–297 | Smoke ≥ 55 → closed; ≥ 35 → marginal. Codes `LIGHTNING_WINDOW`, `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `OK` with `enablingTool` `manage_work_windows` (or `install_tile` for trafficability). Spray has a separate `sprayTrafficable` input; harvest and outdoor use `trafficable`. |
| Structured gate | `work-windows.ts#workWindowGate` L304–329, `#workWindowOperationForOrder` L331–338, `#workWindowGateForOrder` L340–354 | Maps an order operation to spray/harvest/outdoor and returns `{code, enablingTool, day, restartDelayHours}`. |
| Alerts | `work-windows.ts#workWindowAlerts` L374–409 | `workwindow:smoke` / `workwindow:lightning` high-severity event alerts with `manage_work_windows` hint. |
| Field-work enforcement | `field-work.ts#closedWindowBlock` L187–219 | Refuses spray/harvest with `PRECONDITION_FAILED`, data `code: WORK_WINDOW_CLOSED`, `reason`, `reasons`, `enablingTool`, `day`, `restartDelayHours`. |
| Booking enforcement | `registry-work-orders.ts#createOperationWorkOrder` L1058–1073 | Calls `workWindowGateForOrder` with `isTrafficable(field.soil) || trafficOverride` — **no** `activeEvents/completedTick` passed here, so event smoke is not included at generic booking (CT-01-adjacent). |
| Resume gate | `scheduler/carry-over.ts#autoResumeDecision`; `scheduler.ts#activate_work_order` L406–441 | Closed window cancels with `WEATHER_WINDOW_CLOSED` + `sunkCostCents`; other holds return a code; next-day cache provides the recovery read. |

## Default-enabled caching and next-day recovery (prompt check)

- **source-verified**: the seam is **opt-in**, not default-on. `enableWorkWindows`
  must be called (or a seeded session must call `manage_work_windows action=enable`);
  an absent seam yields neutral smoke/lightning but trafficability codes still
  compute from the `trafficable` argument.
- **source-verified**: once enabled, caching runs every Night from
  `createLaborSystem` and stores the upcoming day; the next morning's read sees
  that day. `advanceWorkWindowNight` handles the year boundary explicitly.
- **source-verified**: `get_field_microclimate` still derives event smoke
  directly from `state.events` + `completedTick` when handlers pass them
  (`field-work.ts#closedWindowBlock` L196–200), so an absent seam does not erase
  wildfire-smoke gating on spray/harvest.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — single registered entry, `M/A/E`, `observe`, generated schema admits `enable`/`read`/`fieldId` | work-windows.ts L18–65 |
| Reachable | Pass — `enable` mutation is M/A/E; `read` is gated by phase only | Phase table |
| Executed | Pass — Night caller in `createLaborSystem` (L540); derived flags route to real `assessWorkWindow` | Above |
| Effective | Pass — codes change spray/harvest/outdoor statuses and named enabling tools | L221–296 |
| Observable/recoverable | Pass — alerts, `WORK_WINDOW_CLOSED`, `restartDelayHours`, next-day cache | L374–409, field-work.ts L206–217 |
| Settled/durable | Pass — deterministic `weather.ops` stream; year wrap at L157–159; no ledger write | `core/rng.ts` |
| Repeatable/economical | Pass — same seed/day replay reproduces flags; opt-in seam is idempotent | L127–141 |

## Material claims

- **source-verified**: flag derivation, 55/35 smoke bands, 0.06 base lightning
  probability doubled in days 120–260, 2-hour restart delay, next-day caching,
  canonical codes and enabling tools.
- **not re-probed**: no seeded work-window read or smoke event was dispatched.
