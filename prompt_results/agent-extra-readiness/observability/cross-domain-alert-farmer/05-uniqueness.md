# 05 — Uniqueness

**Question:** are duplicate ids collapsed without losing distinct alerts?

## Source (source-verified)

- `src/farmbench/engine/observe-alerts.ts:6058` `mergeAlertsById`:
  iterates the list, keeps a `Map<id, alert>`; on a repeated id it replaces the
  stored row only when the new row has a strictly lower `alertPriority`
  number (i.e. strictly higher severity), otherwise keeps the first row.
  Result preserves first-seen insertion order and one row per id.
- It is called at the fan-in: `observe-views.ts:7670`
  (`allAlerts = mergeAlertsById(alertFanIn)`), in the final observation merge
  `observe.ts:6549`, and inside `domainObservationAlerts`
  (`observe-alerts.ts:3731`).
- The prompt path collapses duplicate ids too: `selectPromptAlerts`
  (`providers/prompt.ts:296-305`) returns `unique` by ranked id and reports
  `duplicates`.
- **The prompt's suspicion that `buildObservation` never de-duplicates is
  false for the current tree** — de-duplication exists at three live sites.

### Ordering nuance (not a live defect)

Because `mergeAlertsById` keeps a Map entry in its first-insertion slot and
only swaps the value, calling it *after* the tail sort
(`observe-views.ts:7666` then `:7670`) could leave `allAlerts` unsorted if a
later duplicate had a higher severity. The final `buildObservation` merge is
followed by a re-sort (`observe.ts:6558-6563`), so the published observation is
always ordered. Only a caller that consumes `buildObservationTail(...).allAlerts`
directly without re-sorting could observe the nuance (Finding F3).

## Live evidence (runtime-probed, `--seed 1`)

- Day 1: 18 alerts, `duplicateIds: []`.
- Day 3 after buy + treat: 36 alerts, `duplicateIds: []`,
  `sortedByPriority: true`.
- Injected duplicate probe on the live seed-1 state: two events with the same
  `id: 'PROBE-DUP'` (one `low`, one `high`) produce exactly one published row
  (`event:PROBE-DUP`, severity `high`) and the full list remains sorted:
  `dedupeProbe rows: 1 severity: high`, `allAlertsSortedAfterDedupe: true`.
- 36 distinct alerts remained 36 after `selectPromptAlerts`
  (`unique=36, duplicates=0`), so distinct alerts are not lost.

## Tests that pin it

- `tests/unit/engine/wave4-observation-fixes.test.ts:127` — one stable alert
  id keeps the highest-severity row; distinct ids survive.
- `tests/unit/engine/wave4-observation-fixes.test.ts:151` — duplicate event ids
  collapse in the published alert list.

## Status

- **Pass.** Duplicate ids collapse to the highest-severity row and distinct
  alerts are preserved; no live duplicates were observed in seeded probes.
- Evidence class: `runtime-probed` + `source-verified` + `test-backed`.

