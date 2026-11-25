# Stage 4 — Mitigation

**Question:** can the agent move machines and sandbag stores, and does it mutate state (`respondToIncident`)?

## What works

- `respondToIncident` (`src/farmbench/engine/emergency-response.ts:318-409`) charges each action to `repairs` and `cash`, appends a bounded action record, and updates incident status; it accepts `open` and `escalated` incidents (`:328`), so late response is possible at 1.5× cost (`:334-335`).
- Asset effects are real: `applyPlaybookAssetEffect` (`:171-206`) sets `floodSafe: true` on every machine for `move_machinery` and `floodProtected: true` on every structure for `sandbag`; the result echoes those flags (`:401-406`). The declared augmentations live in `state/land-state.ts` and `state/storage-state.ts` (`emergency-response.ts:13-25`).
- Containment is **partial**, not all-or-nothing: `incidentContainmentFraction` (`:160-168`) scales the eventual loss by completed actions (`advanceIncidentsNight` at `:429-432`).
- Playbook ids are discoverable in both the tool description and `remainingActions` (`tools/registry/emergency-response.ts:50-51`; `emergency-response.ts:309,397`), and `get_incident_status` exposes remaining actions.

## What is broken / missing for an agent

- Protection is blanket, not targeted: `move_machinery` marks *all* machines flood-safe and `sandbag` marks *all* structures flood-protected (`emergency-response.ts:176-195`), regardless of location/exposure. A more precise alternative exists — `infrastructure-assets.ts#protectAssetsFromFlood` (`:427-455`) accepts explicit asset ids — but the incident handler does not use it. The agent cannot triage which assets are actually at risk.
- There is no flood-specific cold-store action. `sandbag` protects every structure via `floodProtected`, but the `coldStore` flag is only written by the power-outage playbook (`:196-204`); an agent expecting to "sandbag the cold store" gets a generic structure flag with no cold-chain semantics (F-48-06).
- Result data has no `assetIdsProtected` count, so the agent cannot verify what succeeded.

## How to fix

Route flood actions through `protectAssetsFromFlood` with agent-supplied `assetIds` (add `assetIds` to the fallback schema), return `protectedMachineIds`/`protectedStructureIds`, and add a flood playbook action `protect_cold_store` that sets `coldStore` on the named structures.

**Docs:** `lat.md/runner-scripts#Emergency response playbooks`, `lat.md/land-water.md#Farm utilities`.
