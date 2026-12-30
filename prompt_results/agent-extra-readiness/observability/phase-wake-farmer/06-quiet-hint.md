# 06 — Quiet hint

Question: is `quietDayHint` null whenever a warn-or-worse alert or near deadline exists, and does the morning hint reach the agent?

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p03-quiet-hint.ts`, `/tmp/pw_probes/p04-sleep.ts`, `/tmp/pw_probes/p07-alert-hint-coherence.ts`).

## Contract

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint` returns non-null only when:

1. no work order is in a non-terminal status (`TERMINAL_WORK_ORDER_STATUS`),
2. no obligation or scheduled item is due within 3 days (with an annual wrap for obligations), and
3. no `buildZoneAlerts(state)` entry has severity `warn` or `critical`.

## What was verified (seed 1)

```
quiet:            true
warnZone:         false   (pestLevel 0.5 -> no quiet hint)
nearObligation:   false   (dueDay = day + 2)
farObligation:    true    (dueDay = day + 5)
nearScheduled:    false   (dueDay = day + 1)
openWorkOrder:    false   (status: queued)
doneWorkOrder:    true    (status: complete)
quietEndPhase:    { hasHint: true }   (morning, quiet)
warnEndPhase:     { hasHint: false }  (morning, warn zone)
```

Live callers: `src/farmbench/tools/registry/clock.ts:101` (emitted as `quiet_day_hint` on a morning `end_phase` result) and `src/farmbench/runner/dispatcher.ts:1715` (emitted as `sleep.quietDay` boolean in the sleep outcome).

## Findings

1. **Hint is not on the observation** (`runtime-probed`). `buildObservation` returns 62 top-level keys and none of them is `quiet_day_hint` / `quietDay` (`p01-exposure.out`). The hint is only returned by an `end_phase` call — i.e. by the tool an agent calls to *leave* the current phase. The morning an agent wakes into after a multi-day sleep never announces the hint, because the sleep result's `quiet_day_hint` was computed on the pre-sleep morning state and the new morning's observation carries nothing. Fix: add `quietDay` (or `quiet_day_hint`) to `Observation` in `src/farmbench/engine/observe.ts#buildObservation`.
2. **Hint ignores non-zone alerts** (`runtime-probed`, seed 1 day 1). At seed 1 day 1 morning `quietDayHint` is non-null while `get_observation` contains 18 alerts, including one `severity: "high"` (`reserve:feed:H-001`) and 11 `medium` alerts (`p07-alert-hint-coherence.out`). The hint text is scoped ("zone, work-order and near-term deadline checks") so it is technically honest, but an agent that reads "quiet" and calls a multi-day sleep will not be woken for a high feed-reserve warning (wake is critical-only by design). Fix: either include critical/high observation alerts in the quiet check or state the scope in the message.
3. **Sleep `quietDay` is pre-sleep** (`runtime-probed`). In `dispatcher.ts:1715`, `quietDay: quietDayHint(nextState) !== null` reads the state captured *before* `advanceSleepDays`; the post-sleep state is `outcome.run.state`. Probe F in `p04-sleep.out`: an obligation due day 6 made day 1 quiet (`preQuiet: true`, `reportedQuietDay: true`), but after a 2-day sleep day 3 is within 3 days of the deadline and is **not** quiet (`postQuiet: false`). Fix: compute `quietDay` from `outcome.run.state`.
4. **`wake_in_days: 1` quiet hint is for the wrong phase** (`runtime-probed`). When `wake_in_days: 1` is passed at morning, the result carries `quiet_day_hint` (computed at morning) plus a `sleep` block, but the dispatcher advances only one phase (to afternoon) because `parseSleepRequest` rejects `<= 1` — the hint describes a state the call is leaving, not the new phase.

## Verdict

**PARTIAL.** The predicate itself correctly refuses to claim quiet for warn-or-worse zone/pen alerts, unfinished work orders and near deadlines, and the end-of-morning `end_phase` result toggles correctly. The surface is incomplete: the hint is absent from observations, the sleep summary boolean is stale, and the hint does not consider non-zone warnings.

