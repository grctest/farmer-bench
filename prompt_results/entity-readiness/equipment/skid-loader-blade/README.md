# Entity readiness audit — `skid_loader_blade` (`equipment/skid-loader-blade`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Attachment-specific construct gate is live (High resolved); configure-before-bind and economics remain Medium.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| BLF-02 | Medium | open | configure-before-bind workflow refused |
| BLF-03 | Medium | open | entity economics and repeatability not evidenced |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **BLF-01 (was High) and BLF-DOC repair-basis drift: RESOLVED** (`start_work_order admits attachment selectors; src/farmbench/engine/machinery.ts#checkMachineConfigure + machine-capability.ts enforce the construct gate`).

## Stage index

1. [stage 01 identity catalog](stage-01-identity-catalog.md)
2. [stage 02 acquisition distinctness](stage-02-acquisition-distinctness.md)
3. [stage 03 configuration mount](stage-03-configuration-mount.md)
4. [stage 04 construction work](stage-04-construction-work.md)
5. [stage 05 field conditions wear](stage-05-field-conditions-wear.md)
6. [stage 06 service repair layup](stage-06-service-repair-layup.md)
7. [stage 07 observation alerts](stage-07-observation-alerts.md)
8. [stage 08 resale nav](stage-08-resale-nav.md)
9. [stage 09 failure modes recovery](stage-09-failure-modes-recovery.md)
10. [stage 10 profit invariants repeatability](stage-10-profit-invariants-repeatability.md)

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
