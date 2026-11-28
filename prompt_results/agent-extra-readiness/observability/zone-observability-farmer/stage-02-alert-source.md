# Stage 2 — Alert source

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — cause chains and severity labels are live..

## What works
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (525+) emits `ZONE_COMPLETE`, `ZONE_STRESS_ALERT`, `PEN_HEALTH_ALERT` and withdrawal alerts with `causeChain` arrays and severity `critical`/`warn`/`info` (e.g. 575, 600).
- `zoneAlertGuidance` (515–521) supplies validated `enablingTool` and `requires`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/zone-observability.ts#buildZoneAlerts`, `#zoneAlertGuidance`.
- runtime-probed: synthetic stress 0.85 produced `ZONE_STRESS_ALERT:F-001:Z-STRESS`, severity `critical`, cause chain of 3 entries, `enablingTool: scout_field`.

## Stage verdict
PASS — cause chains and severity labels are live.
