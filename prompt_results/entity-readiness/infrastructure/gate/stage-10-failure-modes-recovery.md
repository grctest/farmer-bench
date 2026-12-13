# Stage 10 — Failure modes and recovery

**Result: Partially functional.** Every gate failure has a specific, non-destructive refusal and an actionable path; the overdue readout and the registration boundary are defective (H-01, M-01).

## Evidence matrix

| Failure mode | Rejection / consequence | Recovery | Source | Evidence |
| --- | --- | --- | --- | --- |
| Overdue inspection | `INFRASTRUCTURE_INSPECTION_DUE` notice; asset watch enabling `inspect_infrastructure_asset`; Night risk | inspect | `src/farmbench/engine/infrastructure-assets.ts:3258-3270`, `:3331-3352` | source-verified |
| Overdue readout | reported as a full year late right after the year boundary (H-01) | fix origin arithmetic | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Failed asset | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_GATE`; theft uplift; pasture block; NAV write-down | `repair_infrastructure_asset` | `src/farmbench/engine/infrastructure-assets.ts:3271-3367`; `farm-security.ts:76-95`; `housing.ts:594-601` | source-verified |
| Blocked work | a gate is not an access-block kind; a failed gate blocks pasture assignment only | repair | `src/farmbench/engine/infrastructure-assets.ts:1249-1259`; `housing.ts:577-609` | source-verified |
| Lost housing/storage capacity | not a gate service (barn/bin profiles only) | n/a | `infrastructure-assets.ts:1163-1233` | source-verified |
| Raised spoilage | not a gate service (linked bin/silo/cooler only) | n/a | `infrastructure-assets.ts:1205-1233` | source-verified |
| Storm damage at cap | ≤40 points per event, once per event id, may promote to failed | repair | `infrastructure-assets.ts:1330-1335`, `:1381`, `:1411` | source-verified |
| Flood damage | ≤15 (+10 runoff) per event, once per event id, protection consumed | protect / repair | `infrastructure-assets.ts:1763-1774`, `:1891-1910` | source-verified |
| Lien-blocked sale | no sale outlet exists for infrastructure assets | n/a | `src/farmbench/tools/registry/infrastructure.ts:132-1099` | source-verified |
| Repair with no need | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED`, state unchanged | none needed | `src/farmbench/tools/registry/infrastructure.ts:350-356` | source-verified |
| Repair without cash | `INSUFFICIENT_CASH` naming `borrow_operating_line`, state unchanged | borrow | `src/farmbench/tools/registry/infrastructure.ts:357-366` | source-verified |
| Bad construct claim | `PRECONDITION_FAILED` when the order is missing, incomplete or not bound to the asset; `NO_CONSTRUCT_REMAINING` on replay | use a real completed order | `src/farmbench/tools/registry/infrastructure.ts:290-337` | source-verified |
| Unknown asset | `UNKNOWN_ID`, state unchanged | register first | `src/farmbench/tools/registry/infrastructure.ts:283-288`, `:261-267` | source-verified |
| Registration over cap / bad field | **accepted**, cash posted, next invariant throws (M-01) | refuse at the boundary | `src/farmbench/engine/infrastructure-assets.ts:733-774`, `:3076-3097` | source-verified |

## Trace

The recovery graph is complete for the gate: inspect → (fail) → repair or construct → service restored; storm/flood → protect or repair; theft uplift → repair. Every refusal returns the original state, so a rejected call cannot mint condition or cash: the repair tool validates need and cash before `repairInfrastructureAsset`, and the construct path validates the order binding before `applyInfrastructureConstruction`. The two defects are boundary/clock defects, not refund defects.
