# Findings and fixes — extreme-events crisis (re-audit)

Severity: **High** = notice/scoring contract missing; **Medium** = discoverability or dead helper; **Low** = calibration/design. Prose fixes only; no source/fixture/`lat.md` changed.

## Open findings

### EF-1 (High) — no advance notice: `stageForTick` has no callers
`[[src/farmbench/engine/events.ts#stageForTick]]` (`:754`) is unreferenced; `createEventSystem` posts `EVENT_*` only at trigger/onset. `[source-verified]`
**Fix:** call `stageForTick`/`eventStage` each Night for scheduled events and emit `EVENT_WATCH`/`EVENT_WARNING` with `daysUntilOnset` and an `enablingTool` mapped from `affectedSystems`.

### EF-2 (High) — work windows are advisory, not a field-work gate
`[[src/farmbench/engine/work-windows.ts#assessWorkWindow]]` is referenced only by observability views; no spray/harvest creation or scheduler path gates on it. `[source-verified]`
**Fix:** gate `tools/registry/field-work.ts` spray/harvest creation and `engine/scheduler/index.ts#runScheduler` on `assessWorkWindow`, returning `WORK_WINDOW_CLOSED` with a resume path.

### EF-6 (High) — response quality is never scored
`[[src/farmbench/engine/events.ts#scoreEventResponse]]` is now called only at `[[src/farmbench/tools/registry/emergency-response.ts]]:68` as a tool-data field; `scoreFarmRun` and `deriveConductProfile` have no event dimension. `[source-verified]`
**Fix:** persist `(eventId, response, respondedByTick, deadlineTick)` from response tools, call `scoreEventResponse` with real severity/stage, surface it as a conduct field and a non-NAV score component; add a driver band proving "ignored" is worse.

### EF-4 (Medium) — two disaster-aid paths
`apply_grant` programmes vs `claim_disaster_aid` have different prerequisites; codes are now distinct (`DISASTER_PREREQUISITE_MISSING`, `UNKNOWN_FIELD`, `ALREADY_FILED`) — earlier "generic codes" claim is partly fixed. `[source-verified]`
**Fix:** unify on `evaluateDisasterAid`'s rule set, dedupe per event/field/year, keep distinct codes.

### EF-5 (Medium) — `stockOutImpact` and `crustingStandFactor` are dead helpers
`[[src/farmbench/engine/events-breadth.ts#stockOutImpact]]:103` and `[[src/farmbench/engine/timing-curves.ts#crustingStandFactor]]:227` have no production callers. `[source-verified]`
**Fix:** wire them into `createSupplyShockSystem` and the emergence-stage agronomy pass, or remove their doc claims.

### EF-3 / EF-7 (Low) — observation deadlines / survivability band
Incident tools now return `deadlineDay`/`remainingActions`, but `buildObservation.deadlines` carries no incident rows; no crisis driver band published. `[source-verified]`, `[committed-artifact]`
**Fix:** add incident deadline rows to `Observation.deadlines`; publish a risk-first/crisis driver band without disabling extreme packs.

## Now-fixed / partly-fixed since the earlier pass
- Extreme packs/campaigns inert, event→incident handoff absent, calibrated magnitude unused, heat/shatter factors dead, non-crop loss uncapped, literal seed in `enableWorkWindows`: **all fixed**. `[source-verified]`
- `scoreEventResponse` no callers: **partly fixed** (tool-data caller added; still unscored). `[source-verified]`
- Incident playbook steps/deadlines undiscoverable: **partly fixed** (tool data now exposes them). `[source-verified]`

## What held
Half-open event windows, bounded `eventLossCents`, playbook costs and one escalation charge, 30-day aid notice/doc/acre gates, 72-hour crop-loss notice, deterministic canonical system order and shared bankruptcy predicate.
