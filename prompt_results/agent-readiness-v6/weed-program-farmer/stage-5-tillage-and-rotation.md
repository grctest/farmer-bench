# Stage 5 — Tillage and rotation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`set_tillage_system`, `start_work_order operation=till`, `plant_field`; policy conflicts, residue/erosion/compaction, rotation history, diversity/penalty, weed-pressure feedback into quality.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | tillage/planting tools registered once. | source-verified |
| Reachable | policy and phase gates. | source-verified |
| Executed | settlement runs at Night/completion. | source-verified |
| Effective | rotation/tillage reach quality. | source-verified |
| Observable/recoverable | conflicts surfaced as rejections. | source-verified |
| Settled/durable | rotation history persists. | source-verified |
| Repeatable/economical | diversity/penalty deterministic. | source-verified |

## Complete trace
- **Tool/action and schema:** `set_tillage_system`, `start_work_order operation=till`, `plant_field`.
- **Handler:** `tools/registry/field-work.ts`; `tools/registry-work-order-planting.ts`.
- **Engine mutation:** `tillage-policy.ts#tillagePolicySettlement` / `#tillageSystemForbids`; `field-history.ts#rotationAcceptance` / `#plantingRotationQuality`.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** rotation history bounded.
- **Observation/alert:** field status quality.
- **Ledger/NAV:** tillage cost posted once.
- Exact symbols: src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement / #tillageSystemForbids; src/farmbench/engine/field-history.ts#rotationAcceptance / #plantingRotationQuality; src/farmbench/engine/crop-quality.ts#rotationWeedPressure / #refinedRotationQualityFactor.

## Positive path
Use diverse rotation and no-till; assert quality credit and weed-pressure reduction.

## Negative / guard path
Set a conflicting tillage policy; assert specific rejection and no settlement.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
