# 05 Queue

## Scope

Is `get_processor_queue` observable and does queue depth change when a load is sent?

## Source map

- `src/farmbench/tools/registry/markets.ts:2593` — `get_processor_queue` tool definition (`readOnly: true`, phase `*`).
- `src/farmbench/tools/livestock/registry-livestock-depth.ts:99` — `manageProcessorQueue` handler.
- `src/farmbench/engine/livestock-processing.ts#processorCapacityForState` (190), `processorCapacityGate` (154), `processorDeliverySlots` (847).
- Docs: `lat.md/marketing-channels.md`, `lat.md/livestock.md`.

## What works

- **Observable and state-backed.** `get_processor_queue` is exposed at any phase and returns a live projection over `state.livestock`, `state.clock` and `state.extendedSystems.processorDeliveryUsage`.
- Read before any action (seed 1): `accepted: [H-001 60 head @ slotDay 1]`, `dailyCapacityHead: 60`, `usedToday: 0`, `remainingToday: 60`, `capacityBasis: 'herd-scale'`.
- After a 40-head `send_to_processing`: `usedToday: 40`, `remainingToday: 0`, `dailyCapacityHead: 20`, `deferredHead: 20`, `overflow: true`, `overflowCode: 'PROCESSOR_CAPACITY_OVERFLOW'` — the read changes with the send, so it is not static.
- While `usedToday` is saturated, `get_processor_queue`'s `queued` row advertises a future `slotDay` (8 in one probe, 22 in another) so an agent can discover a next-day retry.

## What is broken or missing

1. **It is not a queue of booked deliveries.** `manageProcessorQueue` runs `processorDeliverySlots` over *current* herds (`registry-livestock-depth.ts:112-132`) and never reads `state.scheduled` `kind: 'processing'` rows. After a post-sale herd removal the "queue" empties even though a receivable is outstanding and a pickup is due; two deliveries both due day 15 are invisible to a day-2 read (probe `probe-slot-pickup-day.seed1`: `usedToday: 0, remainingToday: 19` while 40 head are already scheduled for day 15).
2. **The reported capacity collapses on empty state.** `probe-send-slots-queue.seed1` `queueAfter40` reports `dailyCapacityHead: 20` with `usedToday: 40` and `capacityBasis: 'herd-scale'` — the denominator is derived from the *remaining* herd, so the readout is not the capacity the booking was measured against. With zero livestock it reports `dailyCapacityHead: 1, capacityBasis: 'default'`.
3. **`accepted` entries always carry `slotDay: 1` (today), not the pickup day.** The planner is invoked with `day: state.clock.day` and `readyDay: state.clock.day`, so the "queue" never shows when the delivery would actually be picked up.
4. **`ignoredArgs` handling exists** (`registry-livestock-depth.ts:110-112`) for `dailyCapacityHead` / `usedToday`, so a caller cannot spoof capacity — good; but the missing state-backed queue means the read has less information than its name promises.

## Fix

- Build `manageProcessorQueue`'s queue from `state.scheduled.filter(i => i.kind === 'processing')` grouped by pickup day, and add that to the payload as `bookedByPickupDay`.
- Invoke `processorDeliverySlots` with `readyDay: state.clock.day` but report `slotDay` as the resolved pickup day (or omit `slotDay` from a planning preview). 
- Use the persisted `processorCapacityForState` capacity (not the post-removal capacity) in the response so `dailyCapacityHead`, `usedToday` and `remainingToday` are mutually consistent.

## Status

- Evidence class: `source-verified` + `runtime-probed` (`probe-send-slots-queue.seed1`, `probe-slot-pickup-day.seed1`).
- Outcome: **observable**, but it is a planner snapshot rather than a delivery queue.

