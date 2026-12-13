# Stage 8 — Evidence and settlement

Does information gathered through a visible info tool change a decision, not just post a
notice?

## What the source shows

- `get_info_network` returns live state-derived information: sensors, subscriptions,
  scouting history, trials, marketing plan and forecast calibration
  (`informationNetworkSnapshot`, `tools/registry/observe.ts:1525-1529`). It is read-only,
  so it changes no state itself; its purpose is to inform decisions.
- `scout_field_visit` is the paid counterpart: it returns a noisy observation, appends to
  per-field scouting history, and charges cash/owner hours
  (`tools/registry/info-economy.ts:591-...`). That history is persisted state, so the
  information is not notice-only.
- Advice and subscription noise feed the observation's advisory projections, which are
  labelled `settlementInput: false` and excluded from settlement
  (`engine/observe.ts#ADVISORY_PROJECTION_BASIS`).

No lever in this audit converts information into a forced decision; that is the agent's
role. The tools are functional and their data is real, which is the testable part.

## Evidence gaps

- No fixed-seed probe was run (batch rules forbid runtime probes), so "the agent decided
  differently after gathering information" is not demonstrated here.
- The strongest deterministic evidence would be a scripted dispatcher run that calls
  `get_info_network`, acts on a returned id, and shows the state change; none exists in the
  repository for these two tools.
- Alias tools (e.g. `request_consultation`) cannot contribute evidence at all because the
  dispatcher refuses them (06-canonical-alias.md).

## Settlement

Information tools never settle a sale; their outputs are advisory or paid scouting records.
Settlement remains governed by the engine's persisted-state paths, not by discovery
visibility.

**Runtime not re-probed.**
