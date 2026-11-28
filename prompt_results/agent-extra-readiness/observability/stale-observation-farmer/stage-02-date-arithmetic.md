# Stage 2 — Date arithmetic

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — date arithmetic is shared and live..

## What works
- `src/farmbench/engine/info-state.ts#infoNotExpired` (285–293) compares absolute day ordinals with `<=`, so a record is fresh through its expiry day.
- `#offsetInfoDays` (296–304) shifts by signed days clamped at day zero; `#addInfoDays` (268–277) rejects negative offsets.
- Live callers of `infoNotExpired`: `imagery.ts#imageryFresh`, `info-sensors.ts#activeSensors`, `consultation.ts`, `info-subscriptions.ts`, `letters.ts`, `market-advice.ts`, `observe-alerts.ts` (1753), `tools/registry/info-advice.ts`, `tools/registry/machinery.ts` (1059).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/info-state.ts#infoNotExpired`, `#offsetInfoDays` with nine live call chains.

## Stage verdict
PASS — date arithmetic is shared and live.
