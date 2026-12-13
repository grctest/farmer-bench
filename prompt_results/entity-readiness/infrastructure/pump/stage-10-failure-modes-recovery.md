# Stage 10 — Failure modes and recovery

**Result: Partially functional.** Every pump failure has a specific, non-destructive refusal and an actionable path; the overdue readout, the after-binding irrigation gap and the registration boundary are defective (H-01, H-03, M-01).

## Evidence matrix

| Failure mode | Rejection / consequence | Recovery | Source | Evidence |
| --- | --- | --- | --- | --- |
| Overdue inspection | due notice; watch enabling `inspect_infrastructure_asset`; Night risk | inspect | `src/farmbench/engine/infrastructure-assets.ts:3258-3270`, `:3331-3352` | source-verified |
| Overdue readout | a full year late right after the year boundary (H-01) | fix origin arithmetic | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Failed pump | failure notices; stock water zeroed; irrigation order refused; pasture blocked; NAV write-down | `repair_infrastructure_asset` | `infrastructure-assets.ts:3271-3367`; `water-operations.ts:291-306`; `field-work-irrigation-gates.ts:46-66`; `housing.ts:594-601` | source-verified |
| Pump fails after binding | notice only; the order still delivers water (H-03) | gate completion or pause the order | `infrastructure-assets.ts:2844-2882`; `water-rights.ts:1670-1830` | source-verified |
| Blocked work | pump is not an access-block kind; field work is not paused by it | n/a | `infrastructure-assets.ts:1249-1259` | source-verified |
| Lost housing/storage capacity | not a pump service | n/a | `infrastructure-assets.ts:1163-1233` | source-verified |
| Raised spoilage | not a pump service | n/a | `infrastructure-assets.ts:1205-1233` | source-verified |
| Storm at cap | ≤40 per event id, may promote to failed (H-02 for repeats) | repair | `infrastructure-assets.ts:1330-1335`, `:1381`, `:1411` | source-verified |
| Flood | ≤15 (+10 runoff), once per occurrence, protection consumed | protect / repair | `infrastructure-assets.ts:1763-1774`, `:1891-1910` | source-verified |
| Lien-blocked sale | no sale outlet exists for infrastructure assets | n/a | `tools/registry/infrastructure.ts:132-1099` | source-verified |
| Repair with no need | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED`, state unchanged | none | `tools/registry/infrastructure.ts:350-356` | source-verified |
| Repair without cash | `INSUFFICIENT_CASH` naming `borrow_operating_line`, state unchanged | borrow | `tools/registry/infrastructure.ts:357-366` | source-verified |
| Bad construct claim | `PRECONDITION_FAILED`; replay `NO_CONSTRUCT_REMAINING` | real completed order | `tools/registry/infrastructure.ts:290-337` | source-verified |
| Unknown asset | `UNKNOWN_ID`, state unchanged | register | `tools/registry/infrastructure.ts:261-267`, `:283-288` | source-verified |
| Registration over cap / bad field | accepted, cash posted, next invariant throws (M-01) | refuse at the boundary | `infrastructure-assets.ts:733-774`, `:3076-3097` | source-verified |

## Trace

Inspect → (fail) → repair or construct → stock water and irrigation restored; storm/flood → protect or repair. Every refusal returns the original state, so a rejected call cannot mint condition or cash. The ranked defects are clock/boundary/gating defects, not refund defects.
