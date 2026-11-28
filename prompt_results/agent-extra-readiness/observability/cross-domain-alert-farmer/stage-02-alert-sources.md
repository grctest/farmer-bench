# Stage 2 — Alert sources

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: PASS — all named feeds are pulled into the observation..

## What works
- `observe-views.ts#buildObservationTail` (2916–2964) enumerates ~40 `*Alerts` feeds: `zoneBriefingAlerts`, `wildlifeAlerts`, `herdHealthAlerts`, `incidentAlerts`, `imageryAlerts`, `lettersAlerts`, `standingDutyAlerts`, `weedManagementAlerts`, `enterpriseAlerts`, `environmentalReadinessAlerts`, etc.
- `observe.ts#buildObservation` tail (2762–2767) adds `cashFlowAlerts`, `domainObservationAlerts`, `copperRiskAlerts`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe-views.ts#buildObservationTail` (2916–2964), `engine/observe.ts` (2762–2767).

## Stage verdict
PASS — all named feeds are pulled into the observation.
