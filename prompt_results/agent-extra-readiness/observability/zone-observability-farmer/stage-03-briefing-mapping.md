# Stage 3 — Briefing mapping

**Claim under test:** trace `zoneBriefingAlerts` to confirm cause chain and severity survive into the observation.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (lines 36–48) maps each `ZoneAlert` to `{id, kind:'event', message: '[TYPE] <message> Cause: <chain joined by " <- ">', severity: critical→high, warn→medium, else low}`. `src/farmbench/engine/observe-views.ts#buildObservationTail` line 2865 assigns it to `zoneAlerts`, which is spread into `allAlerts` at line 2871; `src/farmbench/engine/observe.ts#buildObservation` appends the result to `Observation.alerts`. `lat.md/engine-support.md#Zones and spatial readers` line 73 says "zoneBriefingAlerts flattens cause chains into briefing lines" — verified.

**Runtime-probed.** Realism-style `--seed 1`: briefing entries were `[ZONE_STRESS_ALERT] Zone Z1 on F-001 stressed (pest 0.9, ...). Cause: zone Z1 stress max=90% <- no zone scout ... <- sensor noise preserved...` with severity `high`; pen health → `high`; withdrawal → `medium`. Observed `Observation.alerts` carried the same ids/severities.

**Verdict:** PASS — cause chain text and severity mapping survive end-to-end into the observation.
