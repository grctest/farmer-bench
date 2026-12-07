# Verification — Chisel plow (12 ft)

## Method

- Direct reads and greps of the current source tree under `/workspace/farmer-bench/src/farmbench` (the `lat` CLI is not installed; semantic search was not used).
- Read the prompt and the shared brief; did not read `plans/` or `deferred/` to establish status.
- No `bun test`, no full check chain, no model provider, no dispatcher probe.

## Sources read

- `catalog/data/equipment.json` (machine row and starting fleet), `catalog/equipment.ts`.
- `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/crop-operations.ts`, `engine/tillage-policy.ts`, `engine/calibration.ts`, `engine/equipment-acquisition.ts`, `engine/fuel-pricing.ts`, `engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`, `engine/scoring.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`.
- `tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `tools/registry-work-orders.ts`, `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry/field-work.ts`.

## Evidence classes used

- **source-verified** for every code claim.
- **committed-artifact** not used (no dated artifacts consulted).
- **runtime-probed** not used.
- **historical** not used to establish current status.

## Claims not verified

- Any runtime behaviour of the dispatcher, scheduler or ledger.
- Economic viability of the plow over a fixed-seed year.
- Whether a second-buy exploit is reachable in a real opening state (source shows the bypass; no probe).
- Whether the automatic lay-up actually finds a covered shed in the opening scenario.

## Runtime probes not performed

No probe was authorised. Seed/ruleset/scenario/horizon were recorded in the README for reproducibility only.

## Prior-audit items checked

| Item | Status in current source |
|---|---|
| COMMON-01 second buy not refused | **Open** for starting-fleet ids (CP-01) |
| CAP-OBS width/acres absent from equipmentCatalog | **Appears resolved**: `get_machinery_status` projects `workingWidthM`, `workingSpeedKph`, `acresPerHour` (`tools/registry/machinery.ts:681-684`) |
| COMMON-06 recommendationId schema | Resolved per prompt; not re-litigated |
| COMMON-08 lay-up silent no-op | Resolved: explicit codes and one 8,500¢ line |
| F-EQ-02 odometer only in realism | Resolved: unconditional Night pass |
| Depth-calibration seam | Resolved: `cultivator_depth` consumed in completion |
