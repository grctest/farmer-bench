# Stage 3 - Briefing mapping

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

`lat.md/engine-support.md#Zones and spatial readers` says
`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`
"flattens cause chains into briefing lines". The mapping is expected to
preserve the cause chain and severity into the observation, and to stay empty
when no zone/pen detail exists.

## What the code does

`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`
(45-69) maps each `ZoneAlert` to an `AlertObservation`:

- `message`: `[TYPE] <message> Cause: <chain joined by " <- ">`.
- `severity`: `critical` -> `critical`, `warn` -> `medium`, else `low`
  (50-55).
- `requires`, `causeChain` (copied), `zoneAlertType`, optional `enablingTool`,
  and `data: { zoneAlertType, causeChain, zoneId?, fieldId? }`.

It is merged into the observation alert fan-in at
`src/farmbench/engine/observe-views.ts#buildObservationTail` (5034) and reaches
`Observation.alerts` after `src/farmbench/engine/observe-alerts.ts#mergeAlertsById`
and severity ordering (`observe.ts:4679-4687`). The provider prompt ranks the
same list with `src/farmbench/providers/prompt.ts#selectPromptAlerts` (282-290).

## What works

- The cause chain is preserved three ways: in the message text, as
  `AlertObservation.causeChain`, and in `data.causeChain`. It is not lost.
- `requires` and the validated `enablingTool` survive.
- The observation merge keeps the whole row (`mergeAlertsById` replaces only on
  strictly higher severity), and the prompt ranking understands `critical`
  (`alertPriority` at `observe-alerts.ts:4674-4684`, `isCriticalAlert` at
  `prompt.ts:270-276`).
- In a state with no zones, cohorts or grid and no treatment record, the
  mapping returns an empty array, so the observation is unchanged.

## What is broken or missing

- **ZO-M7 (Medium): `critical` is published through a cast, outside the
  declared union.** `AlertObservation.severity` is typed as
  `EventState['severity']` (`observe.ts:2012`), and `EventState.severity` is
  exactly `'low' | 'medium' | 'high'` (`src/farmbench/engine/state/record-state.ts:122-134`).
  `zoneBriefingAlerts` writes `'critical' as NonNullable<...>` (50-52). Two
  consumers special-case it, but any switch on the declared union will miss
  it.
- **ZO-M7 (Medium): `warn` loses its severity.** A warn zone alert becomes
  `medium`; there is no field carrying the original `warn`, so a consumer
  cannot recover the zone severity from the observation (only
  `zoneAlertType`).
- **ZO-M8 (Medium): structured ids are missing for most alert types.** The
  `AlertObservation.data` contract is "structured ids/kinds an enabling tool
  needs, without message parsing" (`observe.ts:2019-2020`). Only
  `FLOWER_CUT_STATUS` publishes `zoneId`/`fieldId` (637-657); `ZONE_COMPLETE`
  (570-584), `ZONE_STRESS_ALERT` (606-619), `PEN_HEALTH_ALERT` (668-681) and
  both `WITHDRAWAL_ACTIVE` branches (698-709, 713-724) publish none.
- **ZO-M6 (Medium): the "empty without zone/pen detail" claim is false for a
  treated herd.** See [06-fidelity-split.md](06-fidelity-split.md).

## Fix

- Widen the published severity union to include `'critical'` (or add a
  dedicated `zoneSeverity: 'info' | 'warn' | 'critical'` field) and stop the
  cast.
- Attach ids per type: `{zoneId, fieldId}` for complete/stress,
  `{herdId, cohortId}` for pen health, `{herdId}` for withdrawal.
- Keep the flattened message for text-only models but treat `causeChain` as
  the structured source.
