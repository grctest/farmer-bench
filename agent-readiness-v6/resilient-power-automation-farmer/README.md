# Resilient-power and automation farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, or runtime probe was executed.

## Technical support (source-verified)

Source-verified: `get_power_status`, `get_automation_status`, `get_infrastructure_status` and `get_machinery_status` are registered reads; `buy_automation`, `report_grid_outage`, `refuel_generator`, `set_automation`, `activate_work_order`, `set_resume_conditions`, `resume_work_order`, `inspect_infrastructure_asset` and `repair_infrastructure_asset` reach real handlers. `buyAutomationAsset` gates scale/cash and installs automatic transfer; `runNightAutomations` is called by the scheduler Night pass and calls `advancePowerNight`; `carry-over.ts#autoResumeDecision` is live; NAV carries automation/sensor/water-right buckets. Gaps: nightly fuel burn and posted fuel cost use different litre counts, and `get_nav_breakdown` omits the optional capital buckets. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed; avoided shrink, protected yield, capital/fuel/service cost and NAV impact are unmeasured. The published reference is a committed artifact for the scripted driver.

## Scope

The uptime-engineer persona: grid outage backed by a fuelled generator, irrigation timers and standing Night automations, carry-over preservation and failure drills, traced over a 365-day `standard` horizon. Crop agronomy depth, livestock production and energy sales are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, scheduler/Night pass, observation, ledger/NAV and invariants. Searched callers of power, automation, carry-over and infrastructure helpers. Prior audit reports were not used as authority. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 2. Re-check live source because a concurrent remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Power | [stage-2-power.md](stage-2-power.md) | Partially functional |
| 3 | Automation rules | [stage-3-automation-rules.md](stage-3-automation-rules.md) | Partially functional |
| 4 | Carry-over | [stage-4-carry-over.md](stage-4-carry-over.md) | Partially functional |
| 5 | Capital and NAV | [stage-5-capital-and-nav.md](stage-5-capital-and-nav.md) | Partially functional |
| 6 | Failure drills | [stage-6-failure-drills.md](stage-6-failure-drills.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues


- **M-39-1 (Medium):** `advancePowerNight` decrements reserve fuel by a fractional `generatorBurnForNight` but prices the whole-litre `generatorNightFuelLitres`, so reported reserve and charged cost disagree.
- **M-39-2 (Medium):** `get_nav_breakdown` exposes only core components and omits automation, sensor, water-right, margin and environmental-quality buckets that `computeNav` includes, hiding resilience capital from the agent.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
