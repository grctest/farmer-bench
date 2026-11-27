# Stage 2 — Work enabled and compatibility (8-row planter)

Capabilities are real work-order gates, not catalog strings; the following rows trace the binding path for this entity.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Capability list | source-verified | `equipment.json:86-112` lists `plant`. |
| Configure gate | source-verified | `engine/machinery.ts:701-794` `checkMachineConfigure` enforces tractor horsepower (`:729-743`), operation membership (`:744-755`) and header mount (`:759-770`), and charges 0.5 h attach + 1 h header switch at 8 kph (`:771-793`). |
| Per-machine binding gate | source-verified | `engine/scheduler/machine-capability.ts:814-860` rejects a bound machine whose own catalog row lacks the operation; the fleet-wide fallback is gone for plant. |
| Work-order activation | source-verified | `tools/registry-work-order-activation.ts` calls the same capability verdict; haul activation adds `haulComplianceVerdict` (`:613-625`). |
| Horsepower floor | source-verified | `validateMachine` (`catalog/equipment.ts:224-228`) plus `checkMachineConfigure` (`machinery.ts:729-743`) refuse a tractor below 75 hp with `IMPLEMENT_INCOMPATIBLE`. |

## Complete trace

- **Exposed** — single `planter_8row` row and one work-order tool per operation; no shadow registration.
- **Reachable** — phase M/A/E; operator/tier/capability prerequisites are state-derived.
- **Executed** — activation calls the shared capability verdict and writes a bound work order.
- **Effective** — completion mutates field lot / structure / herd state through the matching engine applier.
- **Observable** — status and rejection codes disclose the bound machine and enabling tool.
- **Settled** — work-order costs post once through `postWorkOrderCosts` (`scheduler/index.ts:2098-2110`).
- **Repeatable** — idempotent completion keys; a repeated activation is refused.

## Stage verdict: **Fully functional**

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
