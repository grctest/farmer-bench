# Stage 4: Slots

Does `processorDeliverySlots` actually constrain how many deliveries can be booked?

## Design intent

lat.md/marketing-channels: processor slots bound daily deliveries.

## Source-verified evidence

- `processorDeliverySlots` (`livestock-processing.ts:601-674`) is called by `send_to_processing` (`markets.ts:1172-1184`) with `dailyCapacityHead - usedToday` and by `manageProcessorQueue` (`registry-livestock-depth.ts:95`).
- When no slot is accepted on the requested day, the tool returns `NO_DELIVERY_SLOT` with `usedToday`/`dailyCapacityHead` and does not mutate state (`markets.ts:1185-1199`).
- Default `pickupDay = clock.day + 14` (`markets.ts:1082-1086`) gives the fourteen-day receivable; overflow is reported through `PROCESSOR_CAPACITY_OVERFLOW` (`livestock-processing.ts:48,672`).

## Verdict

WORKS — capacity is a real booking constraint with a specific rejection.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
