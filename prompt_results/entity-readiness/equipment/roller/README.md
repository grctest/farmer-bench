# Entity readiness audit — Roller (`equipment/roller`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** In-window rolling halves crust loss; duplicate-buy and deprecated-alias items remain.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| ROLLER-R-01 | Medium | open | buying a second roller is allowed; no per-equipment duplicate guard |
| ROLLER-R-02 | Low | open | crustingStandFactor is a deprecated caller-free alias |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **ROLL-CRUST-LOOP / ROLL-NO-CALIBRATION: RESOLVED** (`src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion: in-window roll halves crust loss; no fake calibration kinds`).

## Stage index

1. [stage 1 identity catalog discovery](stage-1-identity-catalog-discovery.md)
2. [stage 10 crop interaction](stage-10-crop-interaction.md)
3. [stage 11 resale auction nav](stage-11-resale-auction-nav.md)
4. [stage 12 failure modes recovery](stage-12-failure-modes-recovery.md)
5. [stage 13 profit invariants repeatability](stage-13-profit-invariants-repeatability.md)
6. [stage 2 acquisition](stage-2-acquisition.md)
7. [stage 3 work enabled compatibility](stage-3-work-enabled-compatibility.md)
8. [stage 4 field conditions](stage-4-field-conditions.md)
9. [stage 5 settings calibration](stage-5-settings-calibration.md)
10. [stage 6 operation capacity refuel](stage-6-operation-capacity-refuel.md)
11. [stage 7 wear service breakdown](stage-7-wear-service-breakdown.md)
12. [stage 8 repair parts](stage-8-repair-parts.md)
13. [stage 9 winter layup cold start](stage-9-winter-layup-cold-start.md)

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
