# Stage 3 — Briefing mapping

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — cause chain and severity survive into the observation..

## What works
- `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (36–52) maps `critical -> high`, `warn -> medium`, else `low`, and embeds the cause chain in the message as `Cause: a <- b <- c`.
- Live caller: `observe-views.ts#buildObservationTail` (2914) spreads `zoneAlerts` into `allAlerts`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/realism/zone-observation.ts#zoneBriefingAlerts` -> `engine/observe-views.ts#buildObservationTail`.
- runtime-probed: briefing alert message preserved the full cause chain and mapped severity to `high`, `enablingTool: scout_field`.

## Stage verdict
PASS — cause chain and severity survive into the observation.
