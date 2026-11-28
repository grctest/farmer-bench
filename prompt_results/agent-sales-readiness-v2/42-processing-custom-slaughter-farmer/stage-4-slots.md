# Stage 4 — Slots

**Works (source-verified + runtime-probed).** `processorDeliverySlots(input)` (`src/farmbench/engine/livestock-processing.ts:601`) builds a slot plan from daily capacity and ready day. It is enforced on a real booking: `send_to_processing` calls it at `src/farmbench/tools/registry/markets.ts:1172` and refuses a delivery that does not fit, with the enabling tool in the rejection. The queue helper also calls it at `tools/livestock/registry-livestock-depth.ts:95,582`.

At seed 1 `get_processor_queue` (runtime-probed) reported `dailyCapacityHead:60`, `usedToday:0`, `remainingToday:60` and an `accepted` entry for H-001 at `slotDay:1`; `capacityUsed:60` reflects the whole-herd scale. `ignoredArgs` reports caller-supplied `dailyCapacityHead`/`usedToday` as ignored (`registry-livestock-depth.ts:92-94,116`), so an agent cannot forge spare capacity.

**Broken / missing.** No slot-stage defect.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/livestock.md`, `lat.md/scheduler.md`.
