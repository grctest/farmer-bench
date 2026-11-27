# Findings and fixes — observation-surface farmer

Severity: MEDIUM = actionable state present but cannot drive a decision from one view; LOW = doc/clarity or robustness.

## MEDIUM-1 — `pendingInputs` carries no enabling tool

`src/farmbench/engine/observe.ts#Observation:1773-1779` defines `pendingInputs` entries as `{productId, quantity, dueDay, dueYearIndex}` with no `enablingTool`. `buildObservationContext` (`observe-views.ts:2408-2422`) builds them from `state.scheduled` without one, while `v6ObservationViews` (`observe.ts:250-253`) publishes a separate pending-inputs view *with* `enablingTool:'schedule_delivery'`. The two surfaces disagree.

**Fix**: add `enablingTool` to each main `pendingInputs` entry in `observe-views.ts:2408-2422` using `schedule_delivery` (or the tool resolved by `validateRegisteredToolReference`), keeping the field optional for compatibility.

## MEDIUM-2 — Readiness items have no enabling tool

`CrewReadinessObservation` (`observe.ts:1005`) and `HerdCareObservation` (`:1154`) report fatigue/skill/care-due reasons but no `enablingTool` (e.g. `hire_worker`, `husbandry_task`). `Observation.readiness` is built in `observe-views.ts` and assigned at `observe.ts:2588`.

**Fix**: add optional `enablingTool` to both item types and populate from the same tool-code maps used by alerts (`observe-alerts.ts#NOTICE_TOOL_BY_CODE`, `salesAlertEnablingTool`), validated with `validateRegisteredToolReference`.

## MEDIUM-3 — Some active domains have no first-class observation slice

`Observation` has `herds`, `apiary`, `ponds`, `storage`, `capacity` but no `machinery`, `bees`-distinct or `manure` slice, even though `Observation.domains` lists them (`buildObservation:2441`). Those domains are visible only via alerts or separate `get_*` tools.

**Fix**: add optional `machinery`, `bees` and `manure` fields to `src/farmbench/engine/observe.ts#Observation`, populated in `buildObservation` from `get_machinery_status`-style projections, `state.apiary` and `manureAlerts`, and gated on state presence so standard hashes stay stable.

## LOW-1 — Opportunity cap mismatch

`observe.ts#MAX_OBSERVED_OPPORTUNITIES = 8` (line 58); runtime probe returned 8. `lat.md/tools.md#Observations` says "up to four". Persona-critical reservation (608–625) may crowd out domain levers.

**Fix**: set the constant to 4 or update the doc; do not change `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` semantics.

## LOW-2 — `MACHINE_GROUNDED` notice has no enabling tool

Emitted by `machinery-system.ts:499-510` but absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2208-2310`), unlike `MACHINE_BREAKDOWN → repair_machine`. Probe confirmed no `enablingTool` on those notices.

**Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to the map.

## Non-findings (verified working)

- `get_observation` is registered in `observeToolEntries` and routed by the dispatcher — runtime-probed.
- `buildObservation` is called directly by `get_observation`, so tool reads are fresh — source-verified and probe-observed.
- `cachedObservation` is identity-keyed with a full options/transcript key and bounded FIFO; no stale cross-phase reuse found — source-verified.
- `cashFlow`, `domains`, `capacity`, `notices` and `opportunities` were all populated on seed 1 — runtime-probed.
