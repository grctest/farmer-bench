# Stage 3 — Stage progression: do hazards fire in sequence and become visible incidents?

Purpose: trace each stage into an active, agent-visible incident. **Verdict: stages fire as events; only flood/outage auto-open playbooks.**

## Design intent

`lat.md/events-markets.md#Events`:25 and `#Event magnitude and breadth`:39; `lat.md/compliance-trade.md#Records and logbooks`:73 for claim records.

## Source verification

- `events.ts:383-403` creates a real `EventState` for each fired campaign step and emits a `COMPOUND_EVENT_FACTOR` notice when hazards overlap `[source-verified]`.
- `events.ts:552-581` auto-opens incidents only for `flood` and `power_outage`/storm-outage ids; hail, wind and replant_squeeze stages are skipped (M3) `[source-verified]`.
- `emergency-response.ts:29-140` defines per-kind incident loss profiles and deadlines that would apply once opened `[source-verified]`.

## What works

Scheduled stages become real events with notices, and overlap produces an agent-visible compound-factor notice before losses.

## What is broken or missing for an AI agent

- **M3:** three of the four prompted stages never produce a playbook incident automatically, so the agent must know to call `open_incident` manually `[source-verified]`.

## How to fix

Extend the event→incident mapping to hail/wind/replant_squeeze. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
