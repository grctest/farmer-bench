# Stage 1 — Orientation

The agent needs to see processor slots, queue depth and dressed-value terms before committing a load. The public opportunity names `send_to_processing`, but the observation surface still carries no dressed value, welfare multiplier or pickup-risk readout.

## What works

- `visibleProfitOpportunities` publishes a `livestock_processing` opportunity with `tool: 'send_to_processing'` and `requires: 'a market-ready herd and a processor slot'` (`src/farmbench/engine/profit-opportunities.ts:151-155`).
- `get_processor_queue` is a live, read-only, phase-`*` tool (`src/farmbench/tools/registry/markets.ts:1261-1272`), so an agent can query remaining slot capacity.
- `get_herd_status` publishes care ages and neglect reasons from `careStatus` (`src/farmbench/engine/livestock.ts#updateLivestock`, [[lat.md/livestock#Herds]]), giving the agent a way to judge readiness.

## What is broken or missing for an AI agent

- `buildObservation` has no processing quote: no dressed value, welfare multiplier, dressing percentage or pickup day appears in `HerdObservation` or the alert set (contrast the culls slice at `src/farmbench/engine/observe-views.ts:544-565`, which is about culls, not processing).
- The opportunity is gated on herd presence (`profit-opportunities.ts:370-371`-style predicate) rather than slot availability, so it can be advertised when no slot can be booked.
- No tool exposes the dressed-value math in advance; `send_to_processing` computes it internally at `markets.ts:1013-1050` and reveals it only after a successful call.
- `get_processor_queue` has no fallback-schema entry (stage 5), so a provider filling only advertised arguments may not call it correctly.

## How to fix

- Populate a `processing` view in `Observation` with herd id, projected dressed value, welfare score, `dressingPct`, pickup day and remaining slot capacity, with `enablingTool:'send_to_processing'`.
- Gate the opportunity on live slot availability and raise its relevance when a market-ready herd exists.
- Add `get_processor_queue` to the fallback schema (stage 5).

## Evidence

- `src/farmbench/engine/profit-opportunities.ts:151-155`; `src/farmbench/tools/registry/markets.ts:1261-1272,1013-1050`; `src/farmbench/engine/observe-views.ts:544-565`; `src/farmbench/engine/observe.ts#buildObservation`. [[lat.md/tools#Observations]] [[lat.md/agent-readiness]]
- Probe availability: `--seed 1` blocked by EIO; claims are source-verified.
