# Stage 5: Queue

Is `get_processor_queue` observable and does queue depth change when a load is sent?

## Design intent

lat.md/marketing-channels#Elevator and freight: queue reads should reflect booked loads.

## Source-verified evidence

- `get_processor_queue` (`markets.ts:1506-1516`) → `manageProcessorQueue` (`registry-livestock-depth.ts:79-118`) builds a state-derived slot plan and ignores caller `dailyCapacityHead`/`usedToday` (`:84-88`).
- `send_to_processing` increments `processorDeliveryUsage` (`markets.ts:1400-1405`), which `processorCapacityForState` reads as `usedToday`, so remaining capacity does fall after a send.
- There is no count of scheduled `kind: 'processing'` receivables in the read payload (see stage 1 finding).

## Verdict

PARTIAL — capacity usage changes observably; the booked queue itself is not returned.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
