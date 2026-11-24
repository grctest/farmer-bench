# Stage 1 — Orientation (v4)

**Question:** can the agent see controls, coverage, power needs and deterrence before a theft night?

**Works now.** All five security tools are registered (`src/farmbench/tools/registry/farm-security.ts:18-126`) with expressible fallback schemas (`siteId`, `controlId`, `alarmId`). `get_security_status` (`:104-124`) returns controls, alarms, open-alarm count and the live `theftDeterrenceFactor`; seed-1 probe confirmed those four keys. `securityAlerts` reach observation (`src/farmbench/engine/observe-views.ts:1767`).

**Still-open (FS-05).** No coverage/power/persistence/cost fields, no patrol-days-remaining, and no security-catalog tool. The agent cannot see which powered control will fail under a grid outage or that a camera's condition is decaying. Source-verified + probe-confirmed.

**Fix.** Extend `get_security_status` data and add a `security` observation view; see `findings-and-fixes.md#FS-05`.
