# Stage 10 — Failure modes and recovery

**Result: Partially functional** (specific, non-destructive rejections; recovery paths exist; two recovery hints/guards are weak).

## Evidence matrix

| Failure mode | Rejection / effect | Actionable path | Source | Evidence |
| --- | --- | --- | --- | --- |
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice | `inspect_infrastructure_asset` | `infrastructure-assets.ts:3200-3207` | source-verified |
| Failed asset | `INFRASTRUCTURE_FAILED` + kind code | `repair_infrastructure_asset` | `infrastructure-assets.ts:3199-3223` | source-verified |
| Pasture block | `PASTURE_ASSET_FAILED` | `enablingTool: 'repair_infrastructure'` (wrong name) | `housing.ts:515-522` | source-verified |
| Repair not needed | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | none needed | `registry/infrastructure.ts:326-331` | source-verified |
| Repair unaffordable | `INSUFFICIENT_CASH` | earn cash | `registry/infrastructure.ts:333-338` | source-verified |
| Construct order invalid | `PRECONDITION_FAILED` (no completed order / not bound) | `start_work_order` | `registry/infrastructure.ts:279-292` | source-verified |
| Construct exhausted | `PRECONDITION_FAILED` `NO_CONSTRUCT_REMAINING` | direct repair | `registry/infrastructure.ts:303-313` | source-verified |
| Unknown asset | `UNKNOWN_ID` | register first | `registry/infrastructure.ts:262-264` | source-verified |
| Storm at cap | Condition −40 max per event | repair | `infrastructure-assets.ts:1255-1260` | source-verified |
| Flood at cap | Condition −15 (+runoff) | `protect_flood_assets` / repair | `infrastructure-assets.ts:1652-1663` | source-verified |
| Lien-blocked sale | Not fence-specific; market gates | see marketing docs | n/a | not re-probed |

## Trace

Rejections are typed and non-destructive: they return the original state with a code and data. A rejected repair cannot mint condition or cash because the tool returns early before `repairInfrastructureAsset`, and the engine repair itself re-checks need (`:975`).

Weak spots:

- **F-05:** the pasture block names `repair_infrastructure` (an action) instead of the tool `repair_infrastructure_asset`.
- **F-01:** the capacity failure is not rejected at registration; it surfaces as an invariant throw later, which is not a clean recoverable rejection.
- **F-04:** after a `construct` order completes, the asset is unchanged until a follow-up repair call; the recovery step is documented in the repair tool description but is easy to miss.
