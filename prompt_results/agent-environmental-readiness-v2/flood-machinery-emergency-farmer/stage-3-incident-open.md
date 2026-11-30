# Stage 3 — Incident open (flood-emergency farmer)

Verdict: **Works** — floods auto-open real incidents.

## What works

- **[S]** `events.ts:751-784` maps a triggered `flood` to incident kind `flood`, calls `emergency-response.ts#openIncident:280`, and emits an `INCIDENT_FLOOD_OPENED` notice with `respond_to_incident` as the enabling tool. A handoff-notice id deduplicates repeated calls.
- **[S]** `INCIDENT_PLAYBOOKS.flood` supplies real response actions with costs (`emergency-response.ts:29+`).

## What is broken / missing for an AI agent

- **[S]** `F-02`: the cold-chain action stamps `coldStore` on structures (`:196-205`) but nothing consumes it, so a flood incident cannot differentiate cold stores.
- **[S]** `F-03`: once an incident is `escalated`, nightly losses stop (`advanceIncidentsNight:464`), so the open incident ceases to be economically live.

## Fix

Wire `coldStore` into incident effects and make losses recur per night up to a cap.

## Evidence

[S] `src/farmbench/engine/events.ts:751-784`, `src/farmbench/engine/emergency-response.ts:29+,196-205,280,451-505`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Incident open'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `compoundLossFactor`, `REPLANT_SEED_UNITS`. Leading caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
