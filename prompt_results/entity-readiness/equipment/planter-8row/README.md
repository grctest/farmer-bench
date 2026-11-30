# Entity readiness audit — Planter (8-row) (`planter_8row`) (`equipment/planter-8row`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Stand/options settlement and calibration labour are live; new-cal debt, capacity and used-basis remain.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| NEW-CAL-DEBT | Medium | open | a newly bought planter is calibration-overdue from day 0 |
| CAP-OBS | Medium | open | advertised working width/capacity absent from public catalog projection |
| USED-BASIS | Medium | open | used purchase stamps the used price as the full-condition basis |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **planter stand/options and planter-opt: RESOLVED** (`src/farmbench/engine/crop-operations.ts#applyPlantCompletion reads the bound calibration stamp; 1 h calibration accrues as labour pay`).

## Stage index

1. [stage 01 identity catalog acquisition](stage-01-identity-catalog-acquisition.md)
2. [stage 02 work enabled compatibility](stage-02-work-enabled-compatibility.md)
3. [stage 03 field conditions](stage-03-field-conditions.md)
4. [stage 04 settings calibration](stage-04-settings-calibration.md)
5. [stage 05 operation capacity refuelling](stage-05-operation-capacity-refuelling.md)
6. [stage 06 wear service breakdown](stage-06-wear-service-breakdown.md)
7. [stage 07 repair parts](stage-07-repair-parts.md)
8. [stage 08 winter layup cold start](stage-08-winter-layup-cold-start.md)
9. [stage 09 storage handling interaction](stage-09-storage-handling-interaction.md)
10. [stage 10 resale auction nav](stage-10-resale-auction-nav.md)
11. [stage 11 failure modes recovery](stage-11-failure-modes-recovery.md)
12. [stage 12 profit invariants repeatability](stage-12-profit-invariants-repeatability.md)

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
