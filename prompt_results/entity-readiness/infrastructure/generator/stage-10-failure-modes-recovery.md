# Stage 10 — Failure modes and recovery

**Result: Partially functional.** Every generator failure has a specific, non-destructive refusal and an actionable path; the overdue readout and the registration boundary are defective (H-01, M-01), and storm repetitiveness is capped (H-02).

## Evidence matrix

| Failure mode | Rejection / consequence | Recovery | Source | Evidence |
| --- | --- | --- | --- | --- |
| Overdue inspection | due notice; watch tool; Night risk | inspect | `infrastructure-assets.ts:3258-3270`, `:3331-3352` | source-verified |
| Overdue readout | a full year late right after the year boundary (H-01) | fix origin arithmetic | `infrastructure-service.ts:103-115` | source-verified |
| Failed generator | failure notices; backup power unusable; automation paused during outage; pasture blocked; NAV write-down | `repair_infrastructure_asset` | `infrastructure-assets.ts:3271-3367`; `power-system.ts:124-156`; `housing.ts:594-601` | source-verified |
| No fuel | generator unusable; `OUTAGE_FUEL_EXHAUSTED`; `GENERATOR_LOW_RESERVE`; refuel deadline | `refuel_generator` | `power-system.ts:403-425`, `:798-839`; `observe-alerts.ts:878-886` | source-verified |
| Wrong refuel hint | deadline names `refuel` (machine) instead of `refuel_generator` (L-04) | fix the deadline tool | `observe-alerts.ts:879` | source-verified |
| Blocked field | generator is not an access-block kind | n/a | `infrastructure-assets.ts:1249-1259` | source-verified |
| Lost housing/storage capacity | not a generator service | n/a | `infrastructure-assets.ts:1163-1233` | source-verified |
| Raised spoilage | not a generator service | n/a | `infrastructure-assets.ts:1205-1233` | source-verified |
| Storm at cap | ≤40 per event id; repeats dead after the first of a family (H-02) | repair | `infrastructure-assets.ts:1330-1335`, `:1381`, `:1411` | source-verified |
| Flood | ≤15 (+10 runoff), once per occurrence, protection consumed | protect / repair | `infrastructure-assets.ts:1763-1774`, `:1891-1910` | source-verified |
| Lien-blocked sale | no sale outlet exists for infrastructure assets | n/a | `tools/registry/infrastructure.ts:132-1099` | source-verified |
| Repair with no need | `PRECONDITION_FAILED` `NO_REPAIR_NEEDED`, state unchanged | none | `tools/registry/infrastructure.ts:350-356` | source-verified |
| Repair without cash | `INSUFFICIENT_CASH` naming `borrow_operating_line`, state unchanged | borrow | `tools/registry/infrastructure.ts:357-366` | source-verified |
| Bad construct claim | `PRECONDITION_FAILED`; replay `NO_CONSTRUCT_REMAINING` | real completed order | `tools/registry/infrastructure.ts:290-337` | source-verified |
| Unknown asset | `UNKNOWN_ID`, state unchanged | register | `tools/registry/infrastructure.ts:261-267`, `:283-288` | source-verified |
| Registration over cap / bad field | accepted, cash posted, next invariant throws (M-01) | refuse at the boundary | `infrastructure-assets.ts:733-774`, `:3076-3097` | source-verified |

## Trace

Inspect → (fail) → repair or construct → backup power restored and automation resumes; outage → refuel or repair. Every refusal returns the original state, so a rejected call cannot mint condition or cash.
