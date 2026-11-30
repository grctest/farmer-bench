# Entity readiness audit — Pull-type sprayer (60 ft) (`sprayer_pull_60ft`) (`equipment/pull-type-sprayer-60ft`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Calibration, inventory and label/PHI/REI/plant-back gates are live; RTK overlap and DRAIN-ID remain.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| RTK-OVERLAP | Medium | open | overlap waste charged unconditionally |
| DRAIN-ID | Low | open | boom drain at lay-up keyed to an equipment-id substring, not catalog kind |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **spray calibration/inventory/label seam: RESOLVED** (`src/farmbench/engine/application-constraints.ts#sprayDriftDecision / #carryoverPlantBackDays + src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences (sprayEfficacyForField)`).

## Stage index

1. [stage 01 identity acquisition](stage-01-identity-acquisition.md)
2. [stage 02 compatibility](stage-02-compatibility.md)
3. [stage 03 field weather](stage-03-field-weather.md)
4. [stage 04 calibration](stage-04-calibration.md)
5. [stage 05 capacity buffers](stage-05-capacity-buffers.md)
6. [stage 06 wear service breakdown](stage-06-wear-service-breakdown.md)
7. [stage 07 repair parts](stage-07-repair-parts.md)
8. [stage 08 layup coldstart](stage-08-layup-coldstart.md)
9. [stage 09 crop enterprise](stage-09-crop-enterprise.md)
10. [stage 10 resale auction nav](stage-10-resale-auction-nav.md)
11. [stage 11 failure recovery](stage-11-failure-recovery.md)
12. [stage 12 profit repeatability](stage-12-profit-repeatability.md)

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
| --- | --- | --- |
| Exposed | Pass | tools registered once, provider-visible, complete schemas |
| Reachable | Pass | catalog load, gates and prices state-derived |
| Executed | Pass | dispatcher -> tool -> engine; work orders and Night pass live |
| Effective | Pass | wear/fuel/calibration/repair/sale mutate persisted state |
| Observable and recoverable | Pass | status/alerts and specific enabling-tool codes |
| Settled and durable | Pass | ledger, NAV and post-invoke invariants survive tick/year |
| Repeatable and economical | Technical pass / economics unmeasured | no runtime season probed |
