# Stage 1 — Orientation

Question: do observation and livestock reads expose processor slots, queue depth and dressed-value
terms?

## What works

- **source-verified** `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:2089-2097`) returns the delivery queue and remaining daily slot capacity through `manageProcessorQueue`.
- **source-verified** The livestock readout carries herd species, head, average live weight, welfare band and withdrawal state (`HerdObservation`/`HerdDetailView`, `lat.md/livestock.md:29`).
- **source-verified** The `send_to_processing` result reports species, head, pickup day, payout, payout basis (dressing label), transport/welfare multipliers, certification premium and the scheduled receivable.
- **source-verified** Weight bounds are derived from the animal spec and species market weight (`processorWeightBounds`, `markets.ts:1700-1710`).

## What is missing for an agent

- **source-verified** The pre-sale readout does not show the expected payout per head or the dressing percentage; the agent sees weight and welfare but not the money until after sending.
- **source-verified** Slot availability is only in the queue read, not in observation.

Fix: publish a pre-delivery quote (expected payout/head, slot days free, acceptance risks) on the herd readout.
