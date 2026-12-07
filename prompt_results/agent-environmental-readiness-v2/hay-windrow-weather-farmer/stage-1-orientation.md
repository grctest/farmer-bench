# Stage 1 — Orientation

Do status tools expose seeded cuts, windrow moisture, storage lots and capacity, and the feed budget before a cut is chosen?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_forage` status action |
| Reachable | Yes | field_work domain, phase M/A/E |
| Executed | Read-only branch | source-verified |
| Effective | Yes | moisture, lots, capacity, cover days |
| Observable | Yes | `forageAlerts` in observation |
| Settled | n/a | read |
| Repeatable | Yes | pure read |

## Trace

- Tool: `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:34`), read branch returns alerts (`:347`).
- Cut window surfaced from forecast in `buildObservation` (`src/farmbench/engine/observe.ts:544`, `forageCutWindow`).
- `forageAlerts` (`src/farmbench/engine/forage.ts:1595`) is spread into observation (`src/farmbench/engine/observe-views.ts:3411`).
- Source symbols: `src/farmbench/tools/registry-work-order-forage.ts:34`; `src/farmbench/engine/observe.ts:544`; `src/farmbench/engine/forage.ts:1595`.
- Evidence class: source-verified.

## Notes

Orientation is adequate: the agent can see windrow moisture/status, stored lots, storage capacity via bale refusals, cover days and alerts. Capacity is only fully visible when a bale is attempted, since the status read is lighter than the intake gate.
