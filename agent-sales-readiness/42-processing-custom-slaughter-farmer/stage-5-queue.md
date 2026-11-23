# Stage 5 — Queue

The agent checks the queue before and after a delivery and expects queue depth to change. `get_processor_queue` is a live, read-only, state-backed tool whose plan changes with herd head and slot usage, so it is observable in the required sense. It is not, however, a view of booked receivables: it re-derives a slot plan from current herds, so it cannot show the `PROC-…` processing items the send tool actually posts.

## What works

- `get_processor_queue` is registered (`markets.ts:1660-1669`, read-only, phase `*`) and invokes `manageProcessorQueue` (`registry-livestock-depth.ts:61-96`), which builds a `DeliveryPlan` from `state.livestock.map(...)` and `processorDeliveryUsage` minus `dailyCapacityHead`. [[lat.md/tool-catalog#Markets and logistics]]
- It is genuinely state-backed and reactive: the seed-1 probe returned accepted slots for the initial layer herd and then reflected a newly bought feedlot herd (`H-002`, 20 head) with `capacityUsed: 80`, `usedToday: 0`, `remainingToday: 500`. A real send increments `processorDeliveryUsage` (`markets.ts:1598-1604`), so the read changes after a delivery.
- A parallel read path exists through `manage_livestock action='processor_queue'` (`registry-livestock.ts:133`), so the agent can reach the same plan from either tool family.

## What is broken or missing for an AI agent

- **The "queue" is not the delivery queue.** `manageProcessorQueue` never reads `state.scheduled`; it projects current herd head counts onto slot capacity. After a successful send, the posted `PROC-0-1-1` receivable is in `state.scheduled` but the queue view only shows the reduced herd head and incremented usage — the agent cannot enumerate or track its outstanding processing receivables via this tool.
- **F-02 — caller-inflatable capacity.** `dailyCapacityHead` is a caller argument defaulting to 500 (`registry-livestock-depth.ts:66-70`), so an agent can ask the read tool to report any capacity it likes; the reported `remainingToday` is not anchored to the real cap used by the send path unless the default is used.
- **F-04 — schema gap.** `get_processor_queue` has no entry in `input-schema-fallbacks.json`'s `tools` map, while a phantom `reschedule_processing_pickup` does; a provider-facing agent may not see the real queue tool's arguments while being offered a tool that cannot run.

## How to fix

- Extend `get_processor_queue` data with the actual `state.scheduled.filter(kind==='processing')` items (id, dueDay, amount, head) so the agent can reconcile its booked receivables.
- Remove the caller `dailyCapacityHead` override (or clamp it to `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`) and derive remaining capacity from the same pickup-day-keyed usage used by the send path.
- Regenerate `input-schema-fallbacks.json` so `get_processor_queue` is present and the phantom `reschedule_processing_pickup` is removed. [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

Source-verified: `markets.ts:1662-1669`; `registry-livestock-depth.ts:61-96`; `registry-livestock.ts:133`; `markets.ts:1598-1604`; `input-schema-fallbacks.json` (`reschedule_processing_pickup` present, `get_processor_queue` absent). Seed-1 probe: `get_processor_queue` returned `{"accepted":[H-001 layer 60, H-002 feedlot 20],"capacityUsed":80,"dailyCapacity":500,"usedToday":0,"remainingToday":500}`. [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]]
