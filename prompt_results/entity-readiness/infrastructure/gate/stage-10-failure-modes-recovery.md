# Stage 10 — Failure modes and recovery

**Result: Partially functional** (specific non-destructive rejections; recovery exists; hints/guards weak).

## Evidence matrix

| Failure mode | Rejection / effect | Actionable path | Source | Evidence |
| --- | --- | --- | --- | --- |
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` | `inspect_infrastructure_asset` | `infrastructure-assets.ts:3200-3207` | source-verified |
| Failed asset | `INFRASTRUCTURE_FAILED` + kind code | `repair_infrastructure_asset` | `infrastructure-assets.ts:3199-3223` | source-verified |
| Pasture block | `PASTURE_ASSET_FAILED` | `enablingTool: 'repair_infrastructure'` (wrong) | `housing.ts:515-522` | source-verified |
| Repair not needed | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED` | none | `registry/infrastructure.ts:326-331` | source-verified |
| Repair unaffordable | `INSUFFICIENT_CASH` | earn cash | `registry/infrastructure.ts:333-338` | source-verified |
| Construct invalid | `PRECONDITION_FAILED` | `start_work_order` | `registry/infrastructure.ts:279-292` | source-verified |
| Construct exhausted | `PRECONDITION_FAILED` `NO_CONSTRUCT_REMAINING` | direct repair | `registry/infrastructure.ts:303-313` | source-verified |
| Unknown asset | `UNKNOWN_ID` | register first | `registry/infrastructure.ts:262-264` | source-verified |
| Storm at cap | −40 max per event | repair | `infrastructure-assets.ts:1255-1260` | source-verified |
| Flood at cap | −15 (+runoff) | `protect_flood_assets`/repair | `infrastructure-assets.ts:1652-1663` | source-verified |
| Lien-blocked sale | not gate-specific | marketing gates | n/a | not re-probed |

## Trace

Rejections return the original state with a typed code and data; a rejected repair cannot mint condition or cash because the tool returns before `repairInfrastructureAsset`, which itself re-checks need (`:975`).

Weak spots: **F-05** (pasture hint names an action, not the tool); **F-01** (capacity overrun is an invariant throw, not a clean rejection); **F-04** (construct completion needs a follow-up repair call that is easy to miss).
