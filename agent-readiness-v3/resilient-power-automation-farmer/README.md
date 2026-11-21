# FarmBench scenario-readiness audit v3: The resilient-power and automation farmer

## Scope

A fresh audit of one narrow strategy: an uptime engineer whose edge is continuity — grid power backed by a fuelled generator, irrigation timers and standing Night automations, and preserved automation across scheduler carry-over. The question is whether that resilience tech tree is **exposed, reachable, and functional** (real state mutation and settlement, not a no-op or notice-only result) end-to-end through the public tool surface over a seed-1, 365-day season. Out of scope: land expansion, breeding, energy sales, crop-animal production depth, the farmer's home life, and succession.

This is a NEW prompt (39). There is no `agent-readiness/` or `agent-readiness-v2/` folder for this scenario. All findings are derived from current source and seed-1 dispatcher probes; related v3 audits were not copied.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. Special attention: `land-water`, `machinery-labor`, `finance`, `scoring`, `tool-domains`, `tool-catalog`, `scheduler`, `simulation`, `state-seams`, `tools`, `agent-readiness`.
2. Adopted the uptime-engineer persona; fixed seed `1`; public dispatcher only (`createRun` -> `createSession` -> `invokeTool`), no live model provider. Probes live only in `/tmp/opencode/`.
3. Probed every section-3 stage: orientation, power, automation rules, carry-over, capital/NAV, failure drills, and a full 365-day seed-1 season (with and without resilience purchases).
4. Verified claims against the exact source files named in section 4 and their live callers; all line numbers are current-code.
5. No source, lat.md, test, CHANGELOG, or other folder was modified.

## Fresh bottom line (current code, seed 1)

**What works now.** The power and automation seams are real and mostly wired. `get_power_status`, `get_machinery_status`, `get_automation_status`, `get_infrastructure_status`, `get_sensors` all return live state. `report_grid_outage(days)` applies a bounded 1–30 night outage; `buy_automation assetKind=generator_auto_transfer` installs 20 kW / 200 L with automatic transfer and immediately restores `powerAvailable=true` mid-outage. `advancePowerNight` burns one litre per carried night and restores the grid at expiry. `set_automation irrigation_timer` creates a real `irrigate_run` work order when moisture is below threshold; after `activate_work_order` it completes and raises field soil water (probe: 140 -> 141.4 mm). Failed well/pump refuse irrigation, failed barns cut housing, failed bins raise spoil factor. Automation and sensor capital enter NAV buckets (probe: +$28,000 and +$450), so the post-v2 NAV fix is verified. Resume decisions are reachable through `get_work_order_resume` / `resume_work_order` and are used by the night plan.

**What breaks now.** Four defects defeat the uptime edge:

- **CRITICAL — the standing irrigation timer fires once.** The unactivated `proposed` work order persists forever and every later night reports `already_scheduled`, so no second proposal is ever made and there is no auto-expiry for undated proposed orders. A "standing" rule is a one-shot unless the agent manually activates (or cancels) every order. `src/farmbench/engine/automation.ts:99-114`. (RP-01)
- **HIGH — an outage does not stop irrigation.** The irrigation branch of `runNightAutomations` never checks `powerAvailable`; with the grid down and no generator the timer still proposes and the work order still completes. Backup power does not protect the farm's main automation. `src/farmbench/engine/automation.ts:75-145`. (RP-02)
- **HIGH — generator fuel cannot be replenished.** `refuel` only fills machines/yard tank, `service_automation` never adds fuel, and the only fuel source is buying another generator. Burn is a flat 1 L/night with no ledger cost. The persona's "keep fuel on hand" action does not exist. `src/farmbench/engine/power-system.ts:68-89`, `src/farmbench/tools/registry/machinery-logistics.ts:173-208`. (RP-03)
- **HIGH — outages are self-reported only and resilience is pure cost.** The sole caller of `reportGridOutage` is the reporting tool; no seeded event ever cuts the grid. A seed-1 365-day probe with generator + irrigation controller + four outages ends at **-$94,080** versus **-$54,080** for the same no-op season — exactly the $40,000 of capital spent, with no yield or NAV credit for uptime. `src/farmbench/tools/registry/operations.ts:685-707`. (RP-04)

Other gaps: default observation exposes no power/fuel/automation/failed-asset view (RP-05); generated provider schemas omit the resume-gate argument keys (RP-06); the night resume plan is telemetry-only (RP-07); `pause_work_order` always creates an operator pause (RP-08); a worn-out generator still reports power available (RP-09); and a reported outage cannot be ended early (RP-12).

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| RP-01 | Critical | NEW | Irrigation timer fires once; proposed order never expires and blocks all later proposals |
| RP-02 | High | NEW | Grid outage does not gate irrigation proposals or irrigation work-order completion |
| RP-03 | High | NEW | No tool refuels the generator; flat 1 L/night burn has no cash posting |
| RP-04 | High | NEW | No exogenous grid outage; uptime capital is pure cost (-$40k in seed-1 probe) |
| RP-05 | Medium | NEW | `buildObservation` exposes no power, fuel, automation or failed-asset view/alerts |
| RP-06 | Medium | NEW | Provider schemas for resume tools omit `conditions`/observed-condition keys |
| RP-07 | Medium | NEW | Night `autoResumePlan` is telemetry-only; no order status changes |
| RP-08 | Medium | NEW | `pause_work_order` always pauses with kind `operator` regardless of `reason` |
| RP-09 | Medium | NEW | Generator stays available after its automation asset wears to condition 0 |
| RP-10 | Medium | NEW | Generator fuel burn is a hardcoded 1 L/night, decoupled from machinery fuel math |
| RP-11 | Low | NEW | `get_grid_status` reports spatial grid, not power grid; naming collision |
| RP-12 | Low | NEW | No tool ends a reported outage early; `days:0` is rejected |
| RP-13 | — | FIXED | Automation/sensor capital NAV buckets verified (`scoring.ts`) |
| RP-14 | — | FIXED | Carry-over resume decisions wired to tools and night plan |
| RP-15 | — | FIXED | Failed well/pump, barn and storage gates verified end-to-end |
| RP-16 | High | still-open | No profitability floor; seed-1 reference -$56,346 (external calibration) |
| RP-17 | Medium | NEW | Automation assets wear 1/night with no due-service alert; NAV bucket decays to 0 |

Severity legend: **Critical** defeats the core standing-automation mechanic; **High** defeats a core resilience claim or makes the strategy economically invisible; **Medium** is reachable but degraded, unobservable, or stuck; **Low** is a UX/prerequisite gap. Status: **NEW** = not present in any prior v1/v2 audit for this scenario; **FIXED** = verified repaired in current code; **still-open** = cross-persona open item re-verified.

## Document map

| Document | Stage |
|----------|-------|
| [stage-1-orientation.md](stage-1-orientation.md) | Can the agent see grid, generator fuel, automation rules and assets? |
| [stage-2-power.md](stage-2-power.md) | Outage reporting, bounded modelling, nightly fuel burn, stop conditions |
| [stage-3-automation-rules.md](stage-3-automation-rules.md) | Irrigation timers, work-order proposals, standing Night rules and review |
| [stage-4-carry-over.md](stage-4-carry-over.md) | Automation preservation, resume gates, resume decisions |
| [stage-5-capital-and-nav.md](stage-5-capital-and-nav.md) | Automation/sensor capital in NAV buckets, wear and service |
| [stage-6-failure-drills.md](stage-6-failure-drills.md) | Failed wells/pumps, barns, bins; detection and repair |
| [stage-7-profit.md](stage-7-profit.md) | Does a fixed-seed 365-day year reward uptime? |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol-level fixes |
