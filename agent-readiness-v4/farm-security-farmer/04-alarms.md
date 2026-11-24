# Stage 4 — Alarms (v4)

**Fixed since v3 (FS-01).** `raiseSecurityAlarm` now deduplicates ids with `uniqueNoticeId(\`ALARM-${year}-${day}-${Math.floor(draw*1e6)}\`, alarms)` (`src/farmbench/engine/farm-security.ts:254-264`), eliminating the same-site/same-day collision that crashed the next phase tick via `assertSecurityState`. Probe-confirmed: two identical raises produced `ALARM-0-1-555893` and `ALARM-0-1-555893-2`, both `OK`. Unknown sites are rejected (`:247`). `investigateSecurityAlarm` (`:300+`) clears an open alarm at a real labour cost, and uninvestigated alarms surface as high-severity alerts (`:378-392`).

**Still-open (FS-08).** No world trigger raises an alarm on a theft night; investigation is agent-authored. No neighbour-standing effect from alarms/patrols (`src/farmbench/engine/community.ts` has no hooks).

**Fix.** Add a reactive alarm world-trigger and bounded neighbour deltas, or document alarms as role-play; see `findings-and-fixes.md#FS-08`.
