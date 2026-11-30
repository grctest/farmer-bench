# Entity readiness audit — Planter (16-row) (`planter_16row`) (`equipment/planter-16row`)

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
- **planter stand/options and planter-opt: RESOLVED** (`src/farmbench/engine/crop-operations.ts#applyPlantCompletion reads the bound calibration stamp; 1 h accrues as labour pay`).

## Stage index

1. [stage 1 identity acquisition](stage-1-identity-acquisition.md)
2. [stage 10 resale auction](stage-10-resale-auction.md)
3. [stage 11 failure recovery](stage-11-failure-recovery.md)
4. [stage 12 profit invariants](stage-12-profit-invariants.md)
5. [stage 2 work compatibility](stage-2-work-compatibility.md)
6. [stage 3 field conditions](stage-3-field-conditions.md)
7. [stage 4 calibration](stage-4-calibration.md)
8. [stage 5 capacity refuel](stage-5-capacity-refuel.md)
9. [stage 6 wear breakdown](stage-6-wear-breakdown.md)
10. [stage 7 repair](stage-7-repair.md)
11. [stage 8 layup coldstart](stage-8-layup-coldstart.md)
12. [stage 9 plant to stand](stage-9-plant-to-stand.md)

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
