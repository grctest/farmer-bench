# Stage 6 — Replant squeeze

**Question:** does the final squeeze leave a real, time-bounded replant decision with yield consequences?

## Source-verified facts

- `INCIDENT_PLAYBOOKS.replant_squeeze` (`src/farmbench/engine/emergency-response.ts:126-143`) has `deadlineDays: 3`, `lossPerDayCents: 10_000`, and actions `get_replant_advice` (600c), `order_seed` (2,200c), `replant_field` (3,200c).
- The timeline is real: `openIncident` publishes `deadlineDay = clock.day + 3`; `advanceIncidentsNight` escalates an open incident after the deadline and posts a containment-scaled daily loss (`emergency-response.ts:425-455`).
- Campaign scheduling genuinely fires a `replant_squeeze` step (via `CAMPAIGN_STEP_EVENT_IDS`, `events.ts:286`) for `hail_replant_squeeze` day+2 (3 days) and `wind_derecho_chain` day+2 (3 days) (`weather-compound-disasters.ts:118-123,156-160`).
- `get_replant_advice` exists as a separate read tool (`src/farmbench/tools/registry/observability.ts:2429-2431`).

## Gaps / broken

- **`replant_field` is a no-op on crop state.** `respondToIncident` only appends an action record, posts the ledger charge and calls `applyPlaybookAssetEffect`, which has no replant branch (`emergency-response.ts:345-408`, `:170-206`). No work order is created, no stand is replanted, and no seed inventory is consumed. The player pays 3,200 cents for a bookkeeping entry.
- `order_seed` likewise does not create an inventory lot or input-delivery obligation.
- No automatic handoff from a `replant_squeeze` event to an incident (stage 5), so the 3-day clock does not start unless the agent manually opens one.

**Verdict:** broken — a time-bounded decision exists on paper, but the settlement path has no yield consequence. **Runtime-probed: none.**
