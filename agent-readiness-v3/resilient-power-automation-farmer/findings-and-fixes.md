# Findings and fixes: resilient-power and automation farmer (v3, seed 1)

All findings were derived from current source and seed-1 dispatcher probes. This is a NEW prompt (39); no v1 or v2 folder exists for this scenario, so there are no inherited findings to re-status. Items marked FIXED are post-v2 remediation verified in the current tree; `still-open` is the cross-persona calibration gap re-verified here.

## Severity-ranked findings

### RP-01 — Critical / NEW — Standing irrigation timer fires once and then wedges

The `irrigation_timer` branch checks for any existing `proposed`/`queued`/`active` `irrigate_run` order on the field and reports `already_scheduled`. An unactivated proposal is undated (`dueDay:null`) and `proposed`, so neither the paused-order nor overdue-order carry-over path cancels it. Probe: night 2 `needs_activation`, nights 3–9 `already_scheduled`, one order still `proposed` at day 9; the 365-day probe still had one order at days 101/201/301.

Evidence: `src/farmbench/engine/automation.ts:99-114,128-145`; `src/farmbench/engine/scheduler/index.ts:1005-1083` (cancel rules only cover paused/overdue); `src/farmbench/engine/automation-effects.ts:314-362` (continuous automation only tunes pivots).

Fix: add a `PROPOSED_ORDER_TTL_DAYS` (reuse `AUTO_CANCEL_PAUSED_DAYS`) expiry in `runNightAutomations` that cancels stale automation proposals with `automation_stale` and proposes fresh ones; or, when a serviced powered `irrigation_controller` exists for the linked field, auto-bind a free machine/operator and activate the proposal instead of emitting `needs_activation`. Add a regression test that a standing timer proposes on two separated dry nights.

### RP-02 — High / NEW — Grid outage does not stop irrigation automation

`runNightAutomations` calls `powerAvailable` only for non-irrigation rules and continuous assets. Probe: with a 3-day outage, no generator and `get_power_status.available:false`, the timer still proposed, `activate_work_order` succeeded, and the order completed. The documented "stops automation until supply returns" does not cover the main irrigation automation.

Evidence: `src/farmbench/engine/automation.ts:75-145` vs `:160-168,206-214`; `lat.md/land-water#Farm utilities`.

Fix: gate the timer branch and irrigation completion on `powerAvailable(next)`; push an execution with `reason:'power_unavailable'`, emit a notice naming `buy_automation`, and skip order creation/completion. Verify a no-generator outage leaves soil water unchanged.

### RP-03 — High / NEW — Generator fuel cannot be replenished through the public surface

`refuel` targets `state.machinery.machines` or the yard tank; `service_automation` restores condition only; the sole fuel source is buying another generator. Probe: `refuel(machineId:'AUTO-ASSET-1', litres:100)` -> `UNKNOWN_ID`; fuel stayed 197 L after service. Burn is 1 L/night while carrying load.

Evidence: `src/farmbench/engine/power-system.ts:68-89,92-111`; `src/farmbench/tools/registry/machinery-logistics.ts:173-208`; `src/farmbench/engine/automation-assets.ts:333-374`; `src/farmbench/engine/machinery.ts:573-580,621-639`.

Fix: add a `refuel_generator` tool that increments `extendedSystems.power.generatorFuelL` and posts `fuelDeliveryCostCents(litres)` to utilities/cash; expose `fuelReserveL` in `get_power_status`; test that a second outage can be carried without repurchasing the asset.

### RP-04 — High / NEW — No exogenous outage; uptime is pure cost

`reportGridOutage` has exactly one live caller, the reporting tool. A 365-day seed-1 probe: no-op baseline -$54,080; generator + controller + timer + 4 outages -$94,080 — exactly $40,000 worse, the purchase price, with no yield or NAV credit.

Evidence: `src/farmbench/tools/registry/operations.ts:685-707`; `src/farmbench/engine/power-system.ts:39-65`; `docs/reference/scripted-year-baseline.json`; `lat.md/validity-evidence#Baselines`.

Fix: add a seeded grid-outage driver in the events/weather tick that calls `reportGridOutage`, with enabling notices; make powered systems stop without backup (RP-02); then assert a powered run beats an unpowered run under the same outage schedule. Otherwise remove the claim that resilience protects yield.

### RP-05 — Medium / NEW — Default observation is blind to power, fuel, automation and failed assets

Seed-1 `get_observation` after a generator purchase, 5-night outage and standing timer had no `power`/`automation`/`infrastructure`/`fuel` key and an empty `alerts` list. `buildObservation` only special-cases proposed/paused work orders.

Evidence: `src/farmbench/engine/observe.ts:831-889` (no power/automation projection; grep over the file found no power/generator/outage keys).

Fix: add additive `power` and `automation` views and alerts for `!powerAvailable` during an outage, low fuel, and assets at `conditionPct<=25`, each with an `enablingTool` and `[[lat.md/tools#Observations]]` documentation update.

### RP-06 — Medium / NEW — Provider-facing schemas omit resume-gate arguments

`set_resume_conditions`, `resume_work_order` and `get_infrastructure_status` have no `TOOL_ARG_KEYS_BY_NAME` entry, so their closed exported schema contains only `action` + `COMMON_TOOL_ARG_KEYS`. Missing keys include `conditions`, `workOrderId`, `soilTempC`, `soilMoistureMm`, `windMps`, `rainNextTicks`. Dispatcher validation is permissive, so scripted calls with `conditions` work; native tool callers cannot express them.

Evidence: `src/farmbench/tools/input-schema-fallbacks.ts:11-13,24-145,148-155`; `src/farmbench/tools/registry.ts:234-247,559-603`; `src/farmbench/runner/tool-validation.ts:43-46`; `src/farmbench/tools/registry/scheduler.ts:924-980,983-1070`.

Fix: add explicit generated-key entries (or extend `COMMON_TOOL_ARG_KEYS`) for those keys; add a schema-parity test that every `stringArgAny`/`input[...]` key read by a handler appears in its exported schema.

### RP-07 — Medium / NEW — Night resume plan is telemetry-only

`autoResumePlan` is computed at night but its decisions are never applied to `workOrders`; only `plannedResumes` is recorded. `windowOpen` is hard-coded `true`, so the closed-window cancel branch is unreachable at night.

Evidence: `src/farmbench/engine/scheduler/index.ts:1089-1115`; `src/farmbench/engine/scheduler/carry-over.ts:330-395`.

Fix: apply `resume` and `cancel` decisions in the night pass (binding a free machine/operator for resume, booking sunk cost on cancel), keep operator pauses on hold, and derive `windowOpen` from crop/weather state.

### RP-08 — Medium / NEW — `pause_work_order` always creates an operator pause

The hand-written schema accepts `reason`, but the handler passes `'operator'` to `pauseWorkOrder` unconditionally. Probe `reason:'weather'` gave `paused_operator`, which `autoResumeDecision` then refused. Weather pauses only arise from scheduler auto-pause.

Evidence: `src/farmbench/tools/registry/scheduler.ts:283-323`; `src/farmbench/engine/scheduler/index.ts:382-397`.

Fix: validate a `pausedKind`/`reason` mapping and pass it to `pauseWorkOrder` rather than the literal `'operator'`.

### RP-09 — Medium / NEW — Worn generator still reports power available

`powerAvailable` reads only the `power` seam. Continuous automation wears every asset by one point per night; the 365-day probe ended with both assets at `conditionPct:0` but `get_power_status.available:true` and 180 L fuel.

Evidence: `src/farmbench/engine/power-system.ts:29-36`; `src/farmbench/engine/automation.ts:203-226`; `src/farmbench/engine/automation-assets.ts:281-304`.

Fix: require the `generator_auto_transfer` asset's `conditionPct > 0` in `powerAvailable`, and treat a failed `generator` infrastructure asset the same way.

### RP-10 — Medium / NEW — Generator burn is an unpriced hardcoded litre

`advancePowerNight` subtracts exactly 1 L per carried night, ignoring `generatorKw`, `machineFuelBurnL` and `fuelDeliveryCostCents`, and posts no ledger entry.

Evidence: `src/farmbench/engine/power-system.ts:67-89` (no ledger import); `src/farmbench/engine/machinery.ts:573-580,621-639`.

Fix: compute burn from `generatorKw`/`machineFuelBurnL` and post the priced fuel cost nightly to utilities/cash.

### RP-11 — Low / NEW — `get_grid_status` is spatial, not power

`src/farmbench/tools/registry/observability.ts:376-395` documents and returns spatial grid geometry; the name collides with power-grid expectations.

Fix: rename to `get_spatial_grid_status` with an alias, or cross-reference `get_power_status` in the description.

### RP-12 — Low / NEW — No way to end a reported outage early

`reportGridOutage` rejects `days:0`; `installGenerator` preserves `gridUp`; only `advancePowerNight` restores the grid at expiry.

Evidence: `src/farmbench/engine/power-system.ts:39-89,92-111`.

Fix: add a `restore_grid` tool setting `gridUp:true, outageDaysRemaining:0` with an audit notice.

### RP-16 — High / still-open — No profitability floor

Seed-1 reference profit -$56,345.94, seeds 2 and 3 also negative; external fixed-cost/yield calibration remains open across personas.

Evidence: `docs/reference/scripted-year-baseline.json:14-44`; `lat.md/agent-readiness#Final remediation pass`; `lat.md/validity-evidence#Baselines`.

Fix: supply calibrated fixed costs/yields with external economic data before adding a profitability gate; do not invent constants.

### RP-17 — Medium / NEW — Automation assets silently wear out and lose their NAV bucket

Every executed/continuous night decrements `conditionPct` by one; at ~100 nights assets hit zero, effects stop, and `automationCapitalCents` values them at zero. No due-service alert is published despite the annual maintenance fee in `AUTOMATION_ASSET_PROFILES`.

Evidence: `src/farmbench/engine/automation-assets.ts:281-304,333-374`; `src/farmbench/engine/scoring.ts:127-137`; `src/farmbench/engine/automation.ts:179-191,215-225`.

Fix: publish due-service deadlines/alerts in `buildObservation`, tie `powerAvailable` to asset condition (RP-09), and add a golden test that a serviced asset retains effects and NAV past day 100.

## Verified FIXED (post-v2 items relevant to this persona)

| ID | Item | Verification |
|----|------|--------------|
| RP-13 | Automation/sensor capital in NAV buckets | `src/farmbench/engine/scoring.ts:45-50,127-146,247-264,337-338,465-481`; probe: +2,800,000 and +45,000 bucket cents |
| RP-14 | Carry-over resume decision has callers | `src/farmbench/tools/registry/scheduler.ts:898,1029`; `src/farmbench/engine/scheduler/index.ts:1089`; probe: gates attached, operator pause correctly held |
| RP-15 | Failed-asset gates | well/pump refusal probe (`src/farmbench/tools/registry/field-work.ts:209-216`), barn gate `src/farmbench/tools/registry/housing.ts:253-259`, spoil factor 1.5 probe (`src/farmbench/engine/infrastructure-assets.ts:283-288`, `src/farmbench/engine/market-system.ts:217-219`), repair clears flags |
| — | Water-date invariant / irrigation settlement | activated timer order completed without a next-tick invariant throw (`normalizeWater` path); field soil water mutated |

## Fix order

1. RP-01 (restore a truly standing timer) and RP-02 (gate irrigation on power) — without these the tech tree does not function as advertised.
2. RP-04 + RP-03 — give backup power a real job and a replenishable fuel supply, then price the burn (RP-10).
3. RP-05, RP-06, RP-07, RP-08 — make the loop observable and the resume path usable by a native tool caller.
4. RP-09, RP-17 — align asset condition with power and NAV.
5. RP-11, RP-12 — UX gaps. RP-16 requires external calibration data and is intentionally left open.
