# Entity readiness audit — Combine (class 9) (`combine_class9`) (`equipment/combine-class9`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Fuel stamp fills the 700 L tank and rotor loss grades lot value; only Low citation/capacity/duplicate items remain.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| CAP-OBS | Medium | open | advertised working width/capacity absent from public catalog projection |
| COMMON-01 | Medium | open | a second purchase of the same equipment id is not refused |
| F-EQ-01 | Low | open | citation-level drift |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **acquisition-tank and rotor-loss notice-only: RESOLVED** (`src/farmbench/catalog/equipment.ts parseEquipmentCatalog (fuel stamp) + src/farmbench/engine/machinery-system.ts#applyCombineLoss`).

## Stage index

1. [stage 1 identity catalog acquisition](stage-1-identity-catalog-acquisition.md)
2. [stage 10 resale auction nav](stage-10-resale-auction-nav.md)
3. [stage 11 failure modes recovery](stage-11-failure-modes-recovery.md)
4. [stage 12 profit invariants repeatability](stage-12-profit-invariants-repeatability.md)
5. [stage 2 work enabled compatibility](stage-2-work-enabled-compatibility.md)
6. [stage 3 field conditions](stage-3-field-conditions.md)
7. [stage 4 settings calibration](stage-4-settings-calibration.md)
8. [stage 5 operation capacity refuelling](stage-5-operation-capacity-refuelling.md)
9. [stage 6 wear service breakdown](stage-6-wear-service-breakdown.md)
10. [stage 7 repair parts](stage-7-repair-parts.md)
11. [stage 8 winter layup cold start](stage-8-winter-layup-cold-start.md)
12. [stage 9 enterprise interaction](stage-9-enterprise-interaction.md)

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
