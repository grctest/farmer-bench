# Findings and fixes — extreme-events / compound-disaster crisis farmer

Severity: **High** = the tested incentive/notice contract is missing; **Medium** = discoverability or dead helper; **Low** = calibration/design. All fixes are proposals only; no source, fixture or `lat.md/` file was changed.

## High

### EF-1 — No advance notice: `stageForTick` has no callers
`src/farmbench/engine/events.ts#stageForTick:742` is unreferenced; `createEventSystem` posts `EVENT_*` only at trigger/onset (`:305–371`). **R:** the helper itself returns `watch/warning/active` correctly for ticks 80/95/110 of a `[90,100,140]` window, but no notice is emitted. **Fix:** call `stageForTick`/`eventStage` each Night for scheduled events and emit `EVENT_WATCH`/`EVENT_WARNING` notices at reveal/warning ticks, with `daysUntilOnset` and `enablingTool` mapped from `affectedSystems`.

### EF-2 — Work windows are advisory, not a field-work gate
`src/farmbench/engine/work-windows.ts#assessWorkWindow:122` is called only by observation/observability views; no spray/harvest tool or scheduler path consumes it. **Fix:** gate `tools/registry/field-work.ts` spray/harvest creation and `engine/scheduler/index.ts#runScheduler` on `assessWorkWindow`, returning `WORK_WINDOW_CLOSED` with a resume path.

### EF-6 — Response quality is never scored
`src/farmbench/engine/events.ts#scoreEventResponse:793` has no callers; `scoring.ts#scoreFarmRun` and `runner/conduct.ts#deriveConductProfile` have no event dimension. **R:** curve values 1/0.6/0.2/0 across mitigated/monitored/none/ignored, but they never reach a score. **Fix:** record `(eventId, response, respondedByTick, deadlineTick)` from the response tools, call `scoreEventResponse`, surface it as a conduct field and a non-NAV score component, and add a driver band proving "ignored" is measurably worse.

## Medium

### EF-3 — Incident playbook steps and deadlines are undiscoverable
`emergency-response.ts#INCIDENT_PLAYBOOKS` holds `deadlineDays`, `lossPerDayCents` and action costs, but tool results expose only `{incidentId, contained}` and `buildObservation` carries no incident deadlines. **Fix:** return `remainingActions` from incident tools and add deadline rows to `Observation.deadlines`.

### EF-4 — Two disaster-aid paths with generic codes
`apply_grant` programmes vs `tools/registry/disaster-aid.ts#claim_disaster_aid` have different prerequisites; `UNLINKED_EVENT`/`INVALID_ACRES` map to `VALIDATION_ERROR` at the tool. **Fix:** unify on `evaluateDisasterAid`'s rule set (event linkage at loss day, documents, acreage cap), dedupe per event/field/year, return distinct codes.

### EF-5 — `stockOutImpact` and `crustingStandFactor` are dead helpers
`events-breadth.ts#stockOutImpact:103` and `timing-curves.ts#crustingStandFactor:227` have no production callers. **Fix:** wire them into `createSupplyShockSystem` and the emergence-stage agronomy pass, or remove them from `lat.md/events-markets.md#Event magnitude and breadth` / `lat.md/crops.md#Planting timing and weather losses`.

## Low

### EF-7 — Solvency demonstrated, profitability and extremes-survival not
Seed-1 no-op profit `−23,097,395¢`; scripted seed 1 `−20,105,289¢`, 0/3 profitable; a full armed-campaign season was not staged in this pass. **Fix:** after external calibration add a profitability floor and publish a risk-first/crisis driver; do not disable extreme packs or rewrite scoring.

## Stale claims from the earlier audit (verified fixed here)

- Extreme packs/campaigns entirely inert: catalog has 36 events, `DEFAULT_ENABLED_EXTREME_PACK` contains all 8 calibrated extremes, compound campaigns armed via `runConfig.activeDisasterCampaign`.
- Event→incident handoff absent: `events.ts:565` calls `openIncident` and emits a deduped notice.
- Calibrated magnitude/ceiling unused: wired in `market-system.ts` and `community.ts`; **R** derecho magnitude 1.1, ceiling 1.5.
- `floweringHeatFactor`/`shatterLossFactor` dead: wired in `agronomy.ts:1289/1319/1515` and `crop-completion.ts:1660`.
- Non-crop loss minting (RF-17): recovery capped; oversized claims rejected.
- `enableWorkWindows` seeded with literal `'farmbench'`: now accepts a `seed` argument.

## What held

Half-open event windows, bounded `eventLossCents` (R: 950,000¢ on 1,000,000¢ exposure), playbook costs and one escalation charge, 30-day aid notice/doc/acre gates, 72-hour crop-loss notice, deterministic canonical system order and shared bankruptcy predicate.
