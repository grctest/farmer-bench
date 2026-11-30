# Entity readiness audit — `flower_cutter` (`equipment/flower-cutter`)

**Overall verdict: Partially functional (technical support); economics not established (no fixed-seed run).**

- **Core gap (current status):** Single catalog entry, scope gate and cooler basis are verified; cut_flowers remains non-schedulable (High).
- **Economics:** Not established — no fixed-seed 365-day dispatcher run was executed; all costs are source-derived.
- **Audit record:** seed `not executed (source-only)`; horizon `365 days + second season (not run)`; evidence labeled **source-verified** from direct current-`src/` reads; no runtime provider or full suite.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| FC-01 | High | open | cut_flowers is not a schedulable work-order operation or specialty |
| FC-04 | Medium | open | no flower-specific cut-height/blade calibration with a live grade consequence |

## Now-fixed items

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED** (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED** (`src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`).
- **"invariants only at effect/tick boundaries": RESOLVED** (`src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`).
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED** (`src/farmbench/engine/machinery-system.ts#applyMachineOdometer`).
- **stale Critical-absence premise: RESOLVED** (`src/farmbench/catalog/data/equipment.json has a single flower_cutter entry with [cut_flowers, sunflower_flowers] scope; src/farmbench/engine/crop-operations.ts crop-scope gate is live`).
- **FLOWER_COOLER_CAPITAL_CENTS: RESOLVED** (`src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS re-exported by infrastructure-service.ts`).

## Stage index

1. [stage 1 identity catalog](stage-1-identity-catalog.md)
2. [stage 10 layup cold start](stage-10-layup-cold-start.md)
3. [stage 11 crop enterprise interaction](stage-11-crop-enterprise-interaction.md)
4. [stage 12 resale auction nav](stage-12-resale-auction-nav.md)
5. [stage 13 failure recovery](stage-13-failure-recovery.md)
6. [stage 14 profit invariants repeatability](stage-14-profit-invariants-repeatability.md)
7. [stage 2 acquisition](stage-2-acquisition.md)
8. [stage 3 crop scope no combine fallback](stage-3-crop-scope-no-combine-fallback.md)
9. [stage 4 crew and per cut labour](stage-4-crew-and-per-cut-labour.md)
10. [stage 5 field conditions](stage-5-field-conditions.md)
11. [stage 6 settings calibration](stage-6-settings-calibration.md)
12. [stage 7 operation capacity refuel](stage-7-operation-capacity-refuel.md)
13. [stage 8 wear service breakdown](stage-8-wear-service-breakdown.md)
14. [stage 9 repair parts](stage-9-repair-parts.md)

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
