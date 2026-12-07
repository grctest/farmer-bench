# Stage 3 — Briefing mapping

Trace `zoneBriefingAlerts` to confirm the cause chain and severity survive into the observation.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `zoneBriefingAlerts` (zone-observation.ts:36) |
| Reachable | Pass | observe-views.ts:3390 feeds allAlerts |
| Executed | Not re-probed | — |
| Effective | Pass | maps each ZoneAlert to AlertObservation |
| Observable/recoverable | Pass | message embeds `Cause: ...`; enablingTool preserved |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure map |

- Severity mapping: critical→high, warn→medium, info→low (zone-observation.ts:41-46).
- Cause chain is joined into the message (` <- `), not dropped.
- Source symbol: `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`.
- Evidence class: source-verified.
