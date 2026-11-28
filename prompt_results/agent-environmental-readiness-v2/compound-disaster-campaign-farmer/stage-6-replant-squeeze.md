# Stage 6 — Replant squeeze: is there a real time-bounded decision with yield consequences?

Purpose: verify the final squeeze yields a viable, time-bounded replant choice. **Verdict: deadline and advice exist; the actual replant is a paid no-op.**

## Design intent

`lat.md/events-markets.md#Events`:25 (staged sequences) and `lat.md/crops.md#Yield and harvest`:27 (yield settlement).

## Source verification

- `emergency-response.ts:126-143` defines `replant_squeeze` with `deadlineDays: 3`, `get_replant_advice` (600c), `order_seed` (2,200c) and `replant_field` (3,200c) `[source-verified]`.
- `advanceIncidentsNight` charges `lossPerDayCents` while the incident is open and respects the deadline via containment/deadline logic `[source-verified]`.
- `applyPlaybookAssetEffect` has no replant branch, so `replant_field` never resets a stand or schedules a plant work order (H2) `[source-verified]`.

## What works

The squeeze is time-bounded and costly: an open incident drains cash daily, and the agent can pay for replant economics advice.

## What is broken or missing for an AI agent

- **H2:** the decisive action does not restore the stand, so there is no real replant-vs-write-off tradeoff in yield `[source-verified]`.
- **M3:** the replant stage does not auto-open, so the deadline clock may never start `[source-verified]`.

## How to fix

Implement replant as a charged work order/stand reset with a yield penalty, and auto-open the stage. See `findings-and-fixes.md` H2, M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
