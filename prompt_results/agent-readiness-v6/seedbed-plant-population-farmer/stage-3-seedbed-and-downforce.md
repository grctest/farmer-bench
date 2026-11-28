# Stage 3 — Seedbed and downforce

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry-work-order-planting.ts#createPlantingWorkOrder; schema: plate/meter/cleanout accepted as warnings | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | plantingSeedbedFactor (engine/crop-interventions.ts); Night caller: Work-order activation | source-verified |
| Effective | Partially functional | Effect fields persisted on work order; no hard refusal on plate/meter mismatch | source-verified |
| Observable and recoverable | Partially functional | Observed warnings; source symbols: tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified |
| Settled and durable | Partially functional | No direct cash on warning; state/invariants: Plant-effect fields on order | source-verified |
| Repeatable and economical | Partially functional | registry-work-order-planting.ts:282-288 pushes plate_mismatch warnings only; no source path refuses a mismatched plate/meter or unverified cleanout (SP-02). There is no separate public seedbed-preparation tool. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | plant_field args planterDepthIn, downForcePsi/down_force_psi/downForce, seedPlateId, meterSetting, tenderCleanoutVerified, implementWeightKg, tyrePressureKpa | source-verified |
| Exact schema (aliases / required / alternatives) | plate/meter/cleanout accepted as warnings | source-verified |
| Registration entry (exactly one) | tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | plantingSeedbedFactor (engine/crop-interventions.ts) | source-verified |
| Engine mutation | Effect fields persisted on work order; no hard refusal on plate/meter mismatch | source-verified |
| Scheduler / Night caller | Work-order activation | source-verified |
| Persisted state and invariants | Plant-effect fields on order | source-verified |
| Observation / alert | Observed warnings | source-verified |
| Ledger / NAV settlement | No direct cash on warning | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

registry-work-order-planting.ts:282-288 pushes plate_mismatch warnings only; no source path refuses a mismatched plate/meter or unverified cleanout (SP-02). There is no separate public seedbed-preparation tool. source-verified.

## Findings touching this stage

- **SP-02 [Medium, OPEN]** — Plate/meter mismatch and cleanout claims are warnings, not enforced gates

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
