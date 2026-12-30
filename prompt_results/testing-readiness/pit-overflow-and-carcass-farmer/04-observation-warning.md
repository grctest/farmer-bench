# Observation warning before overflow

## Scope

`buildObservation` must warn the agent before the pit overflows, not only after.

Prompt anchor: `lat.md/environmental-systems.md#Manure storage and valorization`
(`manureAlerts` surfaces reconciliation, freeboard, MMP cadence and turn-due state).

Source anchors:
- `src/farmbench/engine/observe.ts:5509` `buildObservation`
- `src/farmbench/engine/observe.ts:5337` `manureReadinessObservation`
- `src/farmbench/engine/manure-storage.ts:698` `daysToFull`
- `src/farmbench/engine/manure-storage.ts:1162` `manureAlerts`
- `src/farmbench/engine/observe-views.ts:7625` alert fan-in
- `src/farmbench/engine/observe-alerts.ts:5676` `MANURE_OVERFLOW → manage_manure`

## Method

`probes/probe-pit-overflow.seed1.ts` built the observation before each of six days
on a 600-head / 15 kg pit; `probes/probe-invariants-dispatcher.seed1.ts` repeated the
check through the dispatcher (`manage_manure register`, three `advance_one_day` calls,
then `buildObservation` on the resulting state).

## Observed warning sequence

| Day | level/capacity | `daysToFull` | alerts | enabling tool |
|---|---|---|---|---|
| 1 (before fill) | 0% | 1 | `manure:full:PIT-1` (medium) | `manage_manure` |
| 2 (at/over cap) | 100% | 0 | `manure:full:PIT-1` (high), `manure:unsafe_freeboard:PIT-1` | `manage_manure` |
| 3–6 | 100% | 0 | same two alerts | `manage_manure` |

- The warning fires when `fill >= 0.8` **or** `daysToFull <= 7`
  (`manure-storage.ts:1181`); the freeboard alert is independent
  (`manure-storage.ts:1194-1203`).
- `manureReadiness.storage[]` publishes `capacityKg`, `levelKg`, `fillPct`,
  `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct` and the
  `manage_manure` enabling tool, so the agent can see the countdown before the
  Night overflow.
- After the overflow, the persisted `NOTICE-MANURE-OVERFLOW-…` is projected into the
  observation with `enablingTool: 'manage_manure'` via `noticeEnablingTool`
  (`observe-alerts.ts:5676`).

## Gap observed

The notice literal written by `advanceManureStorageNight`
(`manure-storage.ts:599-609`) omits `enablingTool`, unlike `DEAD_STOCK_OVERDUE`
written by `predation.ts`. The observation layer still derives the tool, so the
agent-visible warning is complete; only raw persisted notices lack the field.

## Score effect

None; alerts are observation-only. (The Night overflow charge is covered in
[01-pit-fill-and-overflow.md](01-pit-fill-and-overflow.md).)

## Status

- Evidence class: `runtime-probed` (seed 1) + `source-verified`
- Outcome: **works as designed**; one low-severity consistency finding recorded in
  [findings-and-fixes.md](findings-and-fixes.md).

