# Stage 6 — Late-activating seams

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: PARTIAL — reachable but not severity-ordered..

## What works
- `domainObservationAlerts` (`observe-alerts.ts#domainObservationAlerts`, 1724+) pulls `haulOrderAlerts`, `reserveAlerts`, `farmPlanAlerts`, `contractorBookingAlerts`, `tillBookingAlerts` and verification/stale-advice alerts — including domains that only activate later.
- These alerts are reachable and carry `enablingTool` (validated in `domainAlert`, 1584–1598).

## What is broken / missing for an AI agent
- Because they are appended after the sorted `allAlerts`, late-domain critical alerts can be buried beneath routine warnings (see stage 04).

## How to fix
- Apply the stage-04 final sort fix; no new feed wiring is needed.

## Evidence
- source-verified: `engine/observe-alerts.ts#domainObservationAlerts`, `#domainAlert`.
- runtime-probed: tail-appended `farmplan:unfiled` and `power:generator_fuel` present at day 360 (reachable) but mis-ordered.

## Stage verdict
PARTIAL — reachable but not severity-ordered.
