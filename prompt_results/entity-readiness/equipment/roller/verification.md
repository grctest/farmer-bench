# Verification — Roller

## Method

Direct reads and greps of the current source tree. The `lat` CLI is not installed; semantic search was not used. No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

`catalog/data/equipment.json`, `catalog/equipment.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/timing-curves.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry/field-work.ts`.

## Evidence classes used

source-verified only; no committed-artifact, runtime-probed or historical claims were used to establish status.

## Claims not verified

- Runtime dispatcher/scheduler behaviour.
- Economic viability over a fixed-seed year.
- That the roll crust settlement produces a measurable yield change in a real run.

## Runtime probes not performed

None authorised; seed/ruleset/scenario/horizon recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| ROLLER-R-01 second roller purchase | **Appears resolved**: not in `starting_fleet`, so duplicate acquisition is refused |
| ROLLER-R-02 `crustingStandFactor` deprecated alias | **Open**: alias still exported (`engine/timing-curves.ts:233-245`) |
| ROLL-CRUST-LOOP | Resolved: in-window roll halves crust loss and updates emergence |
| ROLL-NO-CALIBRATION | Resolved: no fake roller calibration kinds |
| COMMON-08 lay-up no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer | Resolved: unconditional Night pass |
