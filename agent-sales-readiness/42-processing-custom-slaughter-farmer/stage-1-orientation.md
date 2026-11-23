# Stage 1 — Orientation

Before sending an animal, the agent needs to see processor slot capacity, queue depth and the dressed-value terms it will be paid. The read surface is partly healthy: `get_processor_queue` is a live, state-backed read and observation publishes a `send_to_processing` opportunity. But the dressed value, welfare quote, pickup timing and slot-rejection reason are not surfaced in the observation, and the one field that promises pickup risk (`processorPickupRisk`) is declared but never populated, so the agent cannot pre-compute the deal before committing.

## What works

- `get_processor_queue` is registered as a read-only tool (`src/farmbench/tools/registry/markets.ts:1662-1669`) and delegates to `manageProcessorQueue` (`registry-livestock-depth.ts:61-96`), which builds a real `DeliveryPlan` from `state.livestock` and current-day `processorDeliveryUsage`. A seed-1 probe returned live herds H-001 (layer, 60 head) and a newly bought H-002 (feedlot, 20 head) with `dailyCapacityHead: 500`, `usedToday: 0`, `remainingToday: 500`. [[lat.md/tool-catalog#Markets and logistics]]
- Observation publishes a `livestock_processing` opportunity with `tool: 'send_to_processing'` and `requires: 'a market-ready herd and a processor slot'` (`src/farmbench/engine/profit-opportunities.ts:151-155`), surfaced through `buildObservation` (`observe.ts:1859,1954-1961`). [[lat.md/tools#Observations]]
- `get_herd_status` / herd observations expose `id`, `speciesId`, `head` and `avgWeightKg` (`observe.ts:1268-1285`), and `get_action_capacity` reports crew/machine slots, so the agent can identify a market-ready herd.

## What is broken or missing for an AI agent

- **F-05 — no dressed-value or pickup-risk view.** `HerdObservation.processorPickupRisk` is declared at `observe.ts:307` but never assigned by the `herds` builder at `:1268-1306+`; `buildObservation` has no processor/slot alert source and no per-head dressed-value or welfare quote. The agent cannot see the quote it is about to accept.
- **F-09 — docs point to the wrong file.** The prompt says [[lat.md/marketing-channels]] covers custom slaughter, slots and receivables; it does not (it covers specialty/direct/forward/ecosystem/elevator channels). The real material is at [[lat.md/livestock-systems#Movement, processing, and reportables]] and [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]], which an agent reading only the named doc would miss.
- Opportunity activation is coarse: the `livestock_processing` predicate is just `state.livestock.length > 0` (`profit-opportunities.ts:370-371`), so the advertised "market-ready herd and a processor slot" prerequisite is not actually checked.

## How to fix

- Populate `processorPickupRisk` in the `herds` builder (`observe.ts:1268`) and add a `processingAlerts()` source to `buildObservation` that surfaces the computed dressed value, welfare multiplier and pending pickup day with `enablingTool: 'send_to_processing'`.
- Expose a read-only `get_processing_quote` tool that returns the same engine-derived payout the send tool will post, so the agent can compare before committing.
- Correct the cross-references so the sales doc actually points at `livestock-systems.md` / `tool-plumbing.md`, and tighten the opportunity predicate to a genuinely market-ready, slot-available herd.

## Evidence

Source-verified: `markets.ts:1662-1669`; `registry-livestock-depth.ts:61-96`; `observe.ts:307,1268-1306,1859,1954-1961`; `profit-opportunities.ts:151-155,370-371`; `marketing-channels.md:1-41`; `livestock-systems.md:41`; `tool-plumbing.md:13-17`. Seed-1 probe confirmed `get_processor_queue` returns real herd and capacity state (see README and F-08).
