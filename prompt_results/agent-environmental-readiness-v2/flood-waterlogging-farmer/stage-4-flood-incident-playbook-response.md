# Stage 4 — Flood incident playbook response

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL — real costs and asset protection.**

- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.flood` (`:40-53`) defines loss 22,000 cents/day, 2-day deadline and three actions: `move_machinery` (3,500), `sandbag` (2,500), `pump` (3,000). `isIncidentKind` accepts `flood`.
- Public tools: `open_incident` (`src/farmbench/tools/registry/emergency-response.ts:22-41`) and `respond_to_incident` (`:46-79`) expose the playbook; `get_incident_status` (`:85-`) reports remaining actions and containment. The schema fallback table includes both tool keys (`tools/input-schema-fallbacks.json`).
- `respondToIncident` (`:318-409`) posts a real ledger debit/credit (`postLedgerEntry`, `:360-376`), recomputes `cashCents` from the ledger (`:387`), marks the incident contained when all actions are done (`:354-359`), and applies asset effects (`applyPlaybookAssetEffect`, `:379`; `move_machinery → floodSafe`, `sandbag → floodProtected` at `:401-406`). Escalated (late) actions cost 1.5× (`:335`).
- Flood events auto-open incidents at `src/farmbench/engine/events.ts:565`; magnitude comes from `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`, 0.65-1.25) via `eventMagnitude` (`:56-67`).

Design intent: `lat.md/environmental-systems.md#Environmental readiness integration`; `lat.md/tool-catalog.md#Info, compliance, and systems`.
