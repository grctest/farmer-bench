# Stage 6 — Consequence

Question: do blocked or forced work cause actual breakdowns, delays and costs?

## What works

- **source-verified** a blocked order is paused with a reason and released: the active loop pauses on `field.trafficable` and emits a `WORK_ORDER_PAUSED` notice with an enabling tool (`scheduler/index.ts:969-1001`), and the Night resume path holds with `FIELD_NOT_TRAFFICABLE` (`scheduler/carry-over.ts:665-691`).
- **source-verified** a frozen field mid-pass pauses the order at Night and emits a once-keyed `FROZEN_GROUND` notice (`machinery-system.ts:287-304, 626-637`); a grounded or broken machine pauses the order and needs a paid repair (`:484-509, 531-601`).
- **source-verified** forced work raises condition loss and fuel (`machinery.ts:179-224`, `machinery-system.ts:497-528`), condition raises `breakdownHazard` (`machinery.ts:301-311`), and a breakdown pauses the order plus books a repair quote (`machinery-system.ts:484-509`).
- **source-verified** wet tillage adds compaction (`crop-operations.ts:448-466` `compactionAfterPass`, with `wetBase` +0.15 above WFPS 0.85), and compaction lowers the soil-grading quality factor.
- **source-verified** a mud-work machine raises a medium alert naming `get_field_status` (`observe-alerts.ts:1687-1694`), and `mudWorkHours`/`weatherWearDeltaPct` persist on the machine (`machinery.ts:286-293`).

## Gaps

- **source-verified** the documented "lost growing days" consequence is absent: because GDD is not gated by trafficability (see [02](02-trafficability.md)), waiting for fit costs no crop development, so the "patience vs push" trade-off is weaker than `lat.md/crops.md:48` describes.
- **source-verified** wet traffic only compacts through a *till* completion (`compactionAfterPass` is called from the tillage branch, `crop-operations.ts:1979-2024`); a spray, harvest or haul pass on saturated ground adds no compaction, even though the wear model prices it as mud.
- **source-verified** the frozen pause is booked as an operator pause (`pauseWorkOrder(order, 'operator', 'frozen_ground', ...)`, `machinery-system.ts:533-539`), and `autoResumeDecision` never auto-resumes operator pauses (`carry-over.ts:708-717`), so a thaw does not restart the order; the notice does not name `resume_work_order` as the recovery action.
- **source-verified** the mud-work attribution conflates causes: `mudWorkHours` counts frozen and forced hours too, and `appliedWearMultiplier` (meant to record the applied multiplier) is dead (`machinery-system.ts:499, 523`), so a breakdown cannot be attributed to the wet pass that caused it.

## Fix

- Gate `cropGdd` on trafficability so a blocked field actually loses growing days.
- Add wet-traffic compaction outside tillage (or state explicitly that only tillage compacts).
- Book a frozen pause as a weather pause (auto-resumable) and name `resume_work_order` in the notice.
- Persist a per-pass cause (`mud | frozen | forced`) and the applied multiplier on the machine, and read them in the breakdown notice.
