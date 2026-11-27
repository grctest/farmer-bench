# Stage 1: Orientation

Do observation and livestock reads expose processor slots, queue depth and dressed-value terms?

## Design intent

lat.md/marketing-channels#Elevator and freight and lat.md/livestock#Dairy and processing: processor slots and receivables.

## Source-verified evidence

- `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:1506`) is read-only and state-backed through `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:79-118`), which returns slot plan, capacity basis, usedToday and remainingToday.
- Observation exposes `enablingTool: send_to_processing` on processor sale opportunities (`src/farmbench/engine/observe-views.ts:855-870`).
- The queue read does not show booked `kind: 'processing'` scheduled items or a projected dressed-value receivable; capacity is derived from `processorCapacityForState`, not the booked queue.

## Verdict

PARTIAL — slots/capacity and the enabling tool are visible; booked receivables and dressed value are not in the read.

## Finding (LOW)

`get_processor_queue` returns a hypothetical slot plan over all herds rather than the booked processing receivables, so queue depth after a send is not directly observable.

**Evidence:** registry-livestock-depth.ts:79-118; markets.ts:1364-1398

**Fix:** Add `bookedProcessingItems` (id, dueDay, amountCents) from `state.scheduled.filter(kind === 'processing')` to the queue read data.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
