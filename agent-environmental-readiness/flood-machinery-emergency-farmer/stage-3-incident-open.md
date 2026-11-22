# Stage 3 — Incident open

Does a flood auto-open a real incident? **No.** `openIncident` correctly creates a bounded incident record and a high-severity notice, but its only production caller is the manual `open_incident` tool handler. No weather, event, or simulation system calls it. The agent must notice the `Flash flood` alert and explicitly report the incident itself; a neglected flood may damage fields but never produces an incident, an `INCIDENT_FLOOD` notice, or an escalation charge.

## What works

- `INCIDENT_PLAYBOOKS.flood` is fully specified: `label: 'Field or yard flooding'`, `lossPerDayCents: 22_000`, `deadlineDays: 2`, and three priced actions — `move_machinery` ($35), `sandbag` ($25), `pump` ($30) (`src/farmbench/engine/emergency-response.ts:15-39`). `isIncidentKind` validates the closed kind set (`:91-94`). [[lat.md/runner-scripts#Emergency response playbooks]] (as annotated at `emergency-response.ts:13`)
- `openIncident` writes real state: a seeded `INC-<year>-<day>-<n>` id drawn on the `events` RNG stream, an `open` incident in `state.extendedSystems.incidents` (capped by `MAX_INCIDENTS = 12`), and a high-severity `INCIDENT_FLOOD` notice (`emergency-response.ts:135-178`, constants `:86-89`). It returns `{ incidentId, contained: false }`.
- The `open_incident` tool is reachable: registered in the operations domain at phase `M/A/E` (`src/farmbench/tools/registry/emergency-response.ts:17-41`), present in the canonical registry (`src/farmbench/tools/registry.ts:30,155`), and the fallback schema exposes `kind`/`incidentKind` (`src/farmbench/tools/input-schema-fallbacks.json`, key `tools.open_incident`). [[lat.md/tool-domains#Schema fallbacks]]
- The incident seam is invariant-checked: `assertIncidentState` (`src/farmbench/engine/state/invariants-extra.ts:1372-1392`) validates id uniqueness, kind, day bounds, action cap, and `lossPosted`, and is imported by the invariant hub (`src/farmbench/engine/state/invariants.ts:48`). [[lat.md/invariants#Foundation and extra]]

## What is broken or missing for an AI agent

- **F-01 (critical) — no auto-open.** Caller trace for `openIncident`: only `src/farmbench/tools/registry/emergency-response.ts:35`. Grep across `src/` finds no call in `events.ts`, `weather.ts`, `agronomy.ts`, `labor-system.ts`, or any tick system. `createEventSystem` adds `EventState` + notice for flood (`events.ts:127-142,210,227-236`) but never touches `extendedSystems.incidents`. So a flood is *notice-only with respect to the incident system*, which is exactly the behavior this lens was designed to uncover.
- **No trigger rule or enabling alert.** `incidentAlerts` only reports incidents that already exist (`emergency-response.ts:308-325`); the `Flash flood` event alert (`observe.ts:886-892`) carries no `enablingTool: 'open_incident'`. The agent has no machine-readable prompt to open one, and opening is voluntary and unverifiable — `open_incident` does not check that a flood event is active, so floods can be reported on clear days and real floods can go unreported.
- **Result is thin.** `open_incident` returns only `{ incidentId, contained }` (`emergency-response.ts:176`); it does not echo the remaining playbook action ids, deadline, or loss exposure, so the agent cannot plan mitigation from the call result (F-06).

## How to fix

1. In `createEventSystem` (`events.ts:84-288`), call `openIncident(next, 'flood', clock, seed)` when a `flood` event first triggers (on `onset`), taking the returned state forward, with a dedupe guard (e.g., one open flood incident per `event.id`) so replays and multi-phase windows cannot mint duplicates.
2. Optionally gate manual `open_incident flood` on an active/recent flood event, returning a domain `PRECONDITION_FAILED` with `code` and a clear message otherwise; keep manual opening for other kinds.
3. Return `deadlineDay`, `lossPerDayCents`, and `remainingActions` from `openIncident`/the tool result, and add `enablingTool:'open_incident'` to flood event alerts in `buildObservation`.
4. Add an integration test that rolls seed 1 through a flood event and asserts `extendedSystems.incidents` gains exactly one `flood` incident with an `INCIDENT_FLOOD` notice.

## Evidence

Source-verified: `emergency-response.ts:13-39,86-94,135-178,308-325`; `registry/emergency-response.ts:17-41`; `registry.ts:30,155`; `input-schema-fallbacks.json` key `tools.open_incident`; `invariants-extra.ts:1372-1392`; `invariants.ts:48`; `events.ts:84-288`; `observe.ts:886-892`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
