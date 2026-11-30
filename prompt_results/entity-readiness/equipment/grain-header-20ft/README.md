# Entity readiness audit — Grain header (20 ft) (`equipment/grain-header-20ft`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Lodging alert and published 8 kph speed are live; constant setting windows and weather-derived loss remain.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| GH-01 | Medium | open | published setting windows are a constant |
| GH-03 | Medium | open | loss input is weather-derived, not a persisted stand condition |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **lodging-unobservable and 8 kph-inferred claims: RESOLVED** (`src/farmbench/engine/observe-alerts.ts pre-commit crop:lodging alert; both headers publish working_speed_kph: 8`).

## Stage index

1. [stage 1 identity catalog acquisition](stage-1-identity-catalog-acquisition.md)
2. [stage 10 resale auction nav](stage-10-resale-auction-nav.md)
3. [stage 11 failure recovery](stage-11-failure-recovery.md)
4. [stage 12 profit invariants repeatability](stage-12-profit-invariants-repeatability.md)
5. [stage 2 capability compatibility](stage-2-capability-compatibility.md)
6. [stage 3 best worst conditions](stage-3-best-worst-conditions.md)
7. [stage 4 settings calibration](stage-4-settings-calibration.md)
8. [stage 5 operation capacity](stage-5-operation-capacity.md)
9. [stage 6 wear service breakdown](stage-6-wear-service-breakdown.md)
10. [stage 7 repair parts](stage-7-repair-parts.md)
11. [stage 8 winter storm](stage-8-winter-storm.md)
12. [stage 9 crops storage](stage-9-crops-storage.md)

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
