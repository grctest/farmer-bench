# Stage 11 — Failure modes

This stage verifies that the named failures are real and consequential and that each guard path fails safely with an actionable public-tool recovery.

## Evidence matrix

| Named failure | Guard path | Fails safely? | Recovery tool | Exact source symbols | Evidence class |
|---|---|---|---|---|---|
| Drift complaint | `applySprayDriftComplaints` / `file_complaint` → `recordNeighbourComplaint` → standing −12 | Yes for sensitive neighbours; **Hansen is skipped** | `respond_to_complaint` (but neighbour resolution wrong for Hansen) | `crop-interventions.ts#applySprayDriftComplaints:255`, `community.ts#recordNeighbourComplaint:355`, `tools/registry/community.ts#respond_to_complaint:850` | source-verified |
| Standing collapse | `complaintStandingDelta` → `clampStanding(0..100)` | Bounded, but one unbounded `magnitude` call can reach 0 | `respond_to_complaint`, `donate`, `trade_with_neighbour` | `community.ts#complaintStandingDelta:130`, `#clampStanding:444` | source-verified |
| Hostile trade refusal | `neighbourSaleBlock` (food-safety only) | No standing-based refusal exists; worst terms only | n/a | `community.ts#neighbourSaleBlock:214` | source-verified (gap) |
| Unreturned borrowed machine | `share_equipment` checks owned machine, posts fee, standing +5 | No machine is loaned, so no return can fail | n/a | `tools/registry/community.ts#share_equipment:483` | source-verified (gap) |
| Lost elevator slot | `scheduleHaulBooking` `SLOT_FULL` rejection | Safe rejection; but NPC occupancy not counted, so overbooking possible | rebook on another day | `tools/registry/logistics.ts#scheduleHaulBooking:418`, `#bookedDeliveryBu:357` | source-verified |

## Full trace

**Public tool/action and exact schema.** The recovery tools are `respond_to_complaint` (`complaintId`/`noticeId`, `kind`), `donate` (`neighbourId`, `amountCents`/`product`), `trade_with_neighbour` (`action`, `neighbourId`, `product`, `quantity`), and rebooking through `sell_spot` with a new `deliveryDay`.

**Registration/availability predicate.** All phase `M/A/E`, single registrations, no hidden prerequisites.

**Handler and engine mutation / rollback.** All rejection branches return the untouched `state` object, so the dispatcher commits no mutation: `UNKNOWN_NEIGHBOUR`, `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `UNKNOWN_NOTICE`, `SLOT_FULL`, `PRECONDITION_FAILED`. There is no cash mint on these rejection paths except the *successful* `share_equipment` lend (NF-01). Standing is never silently reset: `adjustNeighbourStanding` only applies bounded deltas.

**Scheduler/Night caller.** Night complaint events are the main source of standing damage; night dedupe windows (`(notice.day ?? 0) > clock.day - 7`) prevent runaway same-day complaints. Wildlife/security signals are capped (`MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT`, `MAX_SECURITY_ALARM_COMPLAINTS_PER_NIGHT`).

**Persisted state and invariants.** Standing bounds, complaint counters, notice ids and balance invariants are enforced (see stages 3 and 7). Fractional `quantity` remains the one path that can corrupt inventory invariants (NF-02).

**Observation/alert.** Complaint notices carry `enablingTool: 'respond_to_complaint'`. Slot-full results include `destination`, `deliveryDay`, `bushels`, `booked`, `capacityBu` so the agent can rebook.

**Ledger/NAV settlement.** Mitigation posts a balanced `repairs` cost. No rejection post occurs. No duplicated inventory is minted on any failure path except the successful caller-priced lend.

## Stage verdict

**Partially functional.** Most guard paths fail safely with specific codes and an actionable recovery. However, two named failures are not actually simulated for this entity: a hostile standing-based trade refusal does not exist, and an unreturned borrowed machine cannot exist because no machine is transferred. Drift complaints skip Hansen, and standing can be collapsed instantly by an unbounded complaint magnitude. The lost-slot path is safe but overbookable.

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial; Observable pass; Settled partial (NF-01); Repeatability not probed.
