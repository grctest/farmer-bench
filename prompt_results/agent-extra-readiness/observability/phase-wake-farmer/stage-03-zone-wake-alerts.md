# Stage 3 — Zone wake alerts

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — filter is live and correctly scoped..

## What works
- `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` (62–69) filters `ZONE_STRESS_ALERT`/`PEN_HEALTH_ALERT` at `critical` severity plus any `WITHDRAWAL_ACTIVE`.
- Severity labels originate in `engine/zone-observability.ts#buildZoneAlerts` (e.g. stress >= 0.7 -> critical at 575; pen health < 40 -> critical at 600).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/realism/zone-observation.ts#criticalWakeAlerts`, `engine/zone-observability.ts#buildZoneAlerts`.
- runtime-probed: stressed field (pest 0.85) yielded one critical `ZONE_STRESS_ALERT` with cause chain and `scout_field` enabling tool.

## Stage verdict
PASS — filter is live and correctly scoped.
