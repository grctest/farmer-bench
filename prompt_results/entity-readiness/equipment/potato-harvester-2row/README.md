# Entity readiness audit — Potato harvester (2-row trailed) (`equipment/potato-harvester-2row`)

**Overall verdict: Fully functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Invariants, lead-window and crop-scope gates are live; contractor fallback and cwt preflight remain Medium.
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| HARV-01 | Medium | open | no potato-lift contractor service |
| HARV-02 | Medium | open | full-store preflight is bushel-only |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **post-call invariants, lead-window refusal, crop-scope gate, COMMON-06/08: RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants + src/farmbench/tools/registry-work-orders.ts + machinery-logistics.ts#lay_up_machine`).

## Stage index

1. [stage 01 identity catalog discovery](stage-01-identity-catalog-discovery.md)
2. [stage 02 acquisition cash lease used](stage-02-acquisition-cash-lease-used.md)
3. [stage 03 work compatibility](stage-03-work-compatibility.md)
4. [stage 04 field conditions](stage-04-field-conditions.md)
5. [stage 05 settings calibration](stage-05-settings-calibration.md)
6. [stage 06 operation capacity refuel](stage-06-operation-capacity-refuel.md)
7. [stage 07 wear service breakdown](stage-07-wear-service-breakdown.md)
8. [stage 08 repair parts](stage-08-repair-parts.md)
9. [stage 09 winter layup cold start](stage-09-winter-layup-cold-start.md)
10. [stage 10 crop interaction](stage-10-crop-interaction.md)
11. [stage 11 resale auction nav](stage-11-resale-auction-nav.md)
12. [stage 12 failure recovery](stage-12-failure-recovery.md)
13. [stage 13 profit repeatability](stage-13-profit-repeatability.md)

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
