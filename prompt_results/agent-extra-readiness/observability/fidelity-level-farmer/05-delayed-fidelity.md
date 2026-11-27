# Stage 5 — Delayed fidelity

## Question

Does the delayed view never surface a record dated later than the simulated current day, and do withheld records keep their counts consistent?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` says fidelity changes only what the model sees; `lat.md/tools.md#Observations` lists notices, postings, events, alerts and deadlines as separate slices. `src/farmbench/runner/observability.ts#applyObservability:216-219` states the intended guarantee in its own notes: "Current-day postings and events are withheld until the next day close" and "Current-day notices are delayed by one day; earlier records remain complete." The audit prompt sharpens this: "confirm delayed views never surface a record dated later than the simulated current day."

## What works

- **The main observation path is correct.** `applyObservability` delayed filters `notices` with `notice.day < observation.date.runDay` (`observability.ts:200-203`) — this hides both current-day *and* future notices — and empties `activity.postings` and `activity.events` entirely (`:204-208`). Alerts without `expiresAtTick` are retained; those with an expiry past the tick are dropped (`:209-213`).
- **Probe confirmation:** at the `--seed 1` opening (runDay 1), `delayed postings=0 events=0` (raw had 1 posting), and a synthetic 3-notice view containing past/today/future notices returned only `N-PAST` (`delayed notices=["N-PAST"]`).

## What is broken or missing for an AI agent

- **`noticeCount` is not recomputed after filtering.** `applyObservability` delayed builds `notices` but never updates `noticeCount` (contrast the `missing` branch at `:246`). With the 3-notice probe, `delayed notices=["N-PAST"]` but `noticeCount=3` — `DESYNC=true`. An agent that trusts `noticeCount` believes three notices exist while only one is visible (finding F3).
- **`applyAgentObservability` leaks future-dated records.** `isCurrentDayRecord` (`observability.ts#isCurrentDayRecord:427-442`) returns true only when `day === context.currentDay`; a record with `day > currentDay` is kept. The `--seed 1` probe passed `{notices:[N-PAST(day=cd-1), N-TODAY(day=cd), N-FUTURE(day=cd+3)]}` with `currentDay=cd`; the delayed projection returned `notice ids=N-FUTURE,N-PAST` — `futureNoticeKept=true`. Only `N-TODAY` was hidden. This directly violates the stated guarantee (finding F2).
- **`postings` and `events` leak through the read-tool path.** `CURRENT_DAY_KEYS` (`observability.ts:263-269`) names `postings`, `events`, `transcript`, `activity`, but `withoutCurrentDay` only inspects `record['day']`. The probe passed a current-day posting `{id:'P-CURRENT', tick:raw.tick, phase:'morning'}` and event `{id:'E-CURRENT', …}`; both survived (`currentPostingKept=true`, `currentEventKept=true`) because those record shapes carry `tick`/`phase`, never `day`. `DayPostingObservation` and `DayEventObservation` in `src/farmbench/engine/observe.ts:469-481` confirm the shapes.
- **Live caller makes this observable.** `src/farmbench/runner/dispatcher.ts#invokeTool:852` → `dispatcher-transcript.ts#observationWithSessionContext:48-54` applies `applyAgentObservability` to every read tool except `get_observation`, so any read tool returning a `postings`/`events`/`notices` key is affected.

## Fix

1. In `isCurrentDayRecord`, compare `day >= context.currentDay` (still requiring matching `yearIndex`) so future-dated records are withheld, not just same-day ones.
2. In `withoutCurrentDay`, derive the day for `postings`/`events` from `tick` using `clockAtTick` (`src/farmbench/engine/clock.ts#clockAtTick`) or compare `tick >= dayStartTick`, so current-day postings/events are actually withheld.
3. Recompute `noticeCount = notices.length` in the delayed branch of `applyObservability`, and add tests asserting both the future-record and count invariants.

## Evidence citations

`src/farmbench/runner/observability.ts#applyObservability:198-222`, `#isCurrentDayRecord:427-442`, `#withoutCurrentDay:407-425`, `#CURRENT_DAY_KEYS:263-269`; `src/farmbench/engine/observe.ts#DayPostingObservation:469-475` / `#DayEventObservation:477-481`; `src/farmbench/runner/dispatcher-transcript.ts:48-54`; `--seed 1` probe fields `delayed notices=[...] noticeCount=3 DESYNC=true`, `proj delayed notice ids=N-FUTURE,N-PAST futureNoticeKept=true`, `currentPostingKept=true`, `currentEventKept=true`.
