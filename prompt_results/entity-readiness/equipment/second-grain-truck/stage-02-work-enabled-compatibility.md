# Stage 2 — Work enabled and compatibility (second grain truck)

Capabilities are real work-order gates, not catalog strings; the following rows trace the binding path for this entity.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Capability list | source-verified | `equipment.json:277-302` lists `haul, unload_grain, transport_machine`. |
| Configure gate | source-verified | `engine/machinery.ts:701-794` `checkMachineConfigure` enforces tractor horsepower (`:729-743`), operation membership (`:744-755`) and header mount (`:759-770`), and charges 0.5 h attach + 1 h header switch at 8 kph (`:771-793`). |
| Per-machine binding gate | source-verified | `engine/scheduler/machine-capability.ts:814-860` rejects a bound machine whose own catalog row lacks the operation; the fleet-wide fallback is gone for haul, unload_grain, transport_machine. |
| Work-order activation | source-verified | `tools/registry-work-order-activation.ts` calls the same capability verdict; haul activation adds `haulComplianceVerdict` (`:613-625`). |
| Haul compliance | source-verified | `engine/crop-haul.ts:59-127` `haulLoadGate` checks catalog payload (25 t → 892 bu at 56 lb/bu), 80,000 lb GVW and the Feb–Apr 15,000 lb/axle limit; `engine/scheduler/index.ts:433-500` `haulComplianceVerdict` applies the same limits at dispatch with `GVW_BREACH`/`AXLE_FROST_LIMIT`/`PAYLOAD_EXCEEDED`. |
| CDL exemption | source-verified | `engine/task-assignments.ts:278-304` `haulDistanceKmForDest`/`haulWithinCdlExemption` and `engine/scheduler/index.ts:293-305` enforce the 150-mile farm exemption at activation. |

## Complete trace

- **Exposed** — single `grain_truck_second` row and one work-order tool per operation; no shadow registration.
- **Reachable** — phase M/A/E; operator/tier/capability prerequisites are state-derived.
- **Executed** — activation calls the shared capability verdict and writes a bound work order.
- **Effective** — completion mutates field lot / structure / herd state through the matching engine applier.
- **Observable** — status and rejection codes disclose the bound machine and enabling tool.
- **Settled** — work-order costs post once through `postWorkOrderCosts` (`scheduler/index.ts:2098-2110`).
- **Repeatable** — idempotent completion keys; a repeated activation is refused.

## Stage verdict: **Partially functional**

Applicable findings: payload-weight.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
