# Findings and fixes — notice-cap farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical finding was confirmed: the count is honest, ids are unique, and the cap is a real view-only slice; the confirmed defects concern which notices survive the view.

---

## F1 — High: enabling-tool notices are silently dropped at both the 100-cap and the provider prompt's 25-trim

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1006-1021` — `state.notices.slice(-MAX_OBSERVED_NOTICES).map(…).sort(byId)` with `MAX_OBSERVED_NOTICES = 100` (`:42`), and `#noticeEnablingTool:2165-2179` (the only source of `enablingTool`, mapped for five codes). `src/farmbench/providers/prompt.ts#buildDayPrompt:312-319` trims `value.notices.slice(-25)` when the rendered prompt overflows.

**Live-caller chain:** `src/farmbench/tools/registry/observe.ts#get_observation:251-273` → `buildObservation`; dispatcher `src/farmbench/runner/dispatcher.ts#invokeTool` → observe handler; provider path `src/farmbench/providers/session.ts#runProviderDay` → `buildDayPrompt` → `render` → `trimSteps` (`:380-388`). `noticeEnablingTool` has exactly one caller (`buildObservation:1009`).

**`--seed 1` probe:** with `set_automation(ruleType:'frost_heater')`, the season emits 365 `AUTOMATION_EXECUTED` notices carrying `enablingTool:'get_action_capacity'`; at season end `noticeCount:822`, `visible:100`, `enableNoticesVisible:37`, `enableNoticesDropped:328`, and the first notice `NOTICE-AUTO-0-1-0` (day 1, tick 4) is dropped (`noticecap.ts` stage3/5/6). Second-stage confirmation: `buildDayPrompt(session,0,12000)` reports `window.trimmedSections:['notices','yesterday']`, `overflow:true`, prompt notice count **25**, notice count with `enablingTool` **0** (`prompt-trim.ts`). `severitiesSeen:[false]` — no severity exists to prioritize survivors (`NoticeState` in `src/farmbench/engine/state/record-state.ts#NoticeState:33-41`; `NoticeObservation` in `observe.ts:308-320`).

**Impact:** `noticeCount` stays honest (822), but a model playing a full season never sees an enabling-tool notice at decision time. A stalled automation or work order loses its recovery hint silently; the benchmark measures an agent handicap, not a farm mechanic.

**Fix:** (1) retain `noticeEnablingTool(code) !== undefined` notices first in both `buildObservation`'s 100-slice and `buildDayPrompt`'s 25-trim; (2) add `severity` to `NoticeState`/`NoticeObservation` and sort survivors by severity then id; (3) add `hasUnseenActionableNotice` to `Observation` so the gap is explicit; (4) pin with a regression test that a season with an enabling notice keeps it visible after both truncations.

---

## F2 — High: `get_notices` is the full-history recovery path but drops the `enablingTool` annotation

**File/symbol:** `src/farmbench/tools/registry/observe.ts#observeToolEntries:385-407` (`get_notices`, order 4) returns `state.notices` verbatim via `optionalPage`. The annotation is computed only in `src/farmbench/engine/observe.ts#noticeEnablingTool:2165-2179`, a private function with no other caller.

**Live-caller chain:** dispatcher `invokeTool(session,'get_notices',…)` → observe handler → `optionalPage(state, input, state.notices)` → raw `NoticeState[]`. No path from `get_notices` reaches `noticeEnablingTool`.

**`--seed 1` probe:** after a frost_heater rule produces notices, `get_notices` returns 7 rows with keys `[id,day,yearIndex,phase,code,message]`; `NOTICE-AUTO-0-1-0` has `hasEnablingTool:false`, while `get_observation` gives the same id `enablingTool:'get_action_capacity'` (`raw-notices.ts`). No prompt or tool description directs the agent to page `get_notices` to recover dropped actionable notices.

**Impact:** the only escape hatch from the 100-cap cannot restore the actionable hint; a text-only agent must infer the enabling tool from the free-text `message`.

**Fix:** export `noticeEnablingTool` (or a `toNoticeObservation(notice, clock)`) from `src/farmbench/engine/observe.ts` and apply it in `get_notices` so the full-history tool returns the same annotated shape as the observation slice; document `get_notices` as the recovery path in `lat.md/tools.md#Observations`.

---

## F3 — Medium: two of the five enabling-tool mappings are dead — no notice ever carries those codes

**File/symbol:** `src/farmbench/engine/observe.ts#noticeEnablingTool:2172-2176` has `case 'MACHINE_BREAKDOWN': return 'repair_machine'` and `case 'ELEVATOR_REJECTED': return 'manage_storage'`. Neither string is a `NoticeState.code`: `MACHINE_BREAKDOWN` appears only as a tool result code (`src/farmbench/tools/tool-codes.ts:144`); `ELEVATOR_REJECTED` only as a tool result code (`src/farmbench/tools/registry/markets.ts:363`) and in consumers (`src/farmbench/runner/scripted.ts:610`, `src/farmbench/runner/lifecycle-drivers.ts:1299`).

**Live-caller chain:** `buildObservation:1009` → `noticeEnablingTool` is the sole consumer; no emitter creates `code:'MACHINE_BREAKDOWN'` or `code:'ELEVATOR_REJECTED'` in `state.notices` (grep across `src/`). Breakdown recovery is actually surfaced through the work-order alert at `observe.ts:910`, a different channel.

**`--seed 1` probe:** across 822 retained notices, `deadMappings.MACHINE_BREAKDOWN:0`, `deadMappings.ELEVATOR_REJECTED:0`, and `enablingToolCodesObserved:['AUTOMATION_EXECUTED']` (`noticecap.ts` stage6).

**Impact:** the advertised `repair_machine`/`manage_storage` notice hints can never fire; tests that enumerate `noticeEnablingTool` cases would pass without a producer.

**Fix:** either emit notices with these codes at the machinery-breakdown and elevator-rejection sites (wiring `uniqueNoticeId` and the enabling projection), or delete the two cases and document that those recoveries arrive via work-order alerts/tool results. Add a test asserting every switch case has a live emitter.

---

## F4 — Medium: id-sort is stable but non-chronological, and the prompt's last-25 cut inherits that order

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:1006-1021` sorts the slice with `#byId:2194-2196` using `compareCodeUnits`; `src/farmbench/providers/prompt.ts#buildDayPrompt:318` then keeps `slice(-25)`.

**Live-caller chain:** `get_observation`/`buildBriefing` → `buildObservation` → `byId` → observation JSON → `runProviderDay` → `buildDayPrompt` → `trimSteps`. `byId` is also used for fields, herds, work orders and alerts (`observe.ts:707,748,880,922,972`), so the order reaches prompts and hashes.

**`--seed 1` probe:** `idsSortedById:true` but `daysInVisibleAreMonotonic:false` — visible ids run `NOTICE-AUTO-0-329-0…` through `NOTICE-WELLBEING-0-363…365`, with day values jumping backward across id families (`noticecap.ts` stage4). `stableAcrossRebuild:true` confirms determinism. The prompt's 25 survivors begin `NOTICE-WELLBEING-0-341…` (`prompt-trim.ts`), i.e. last-by-id, not newest-by-time.

**Impact:** the agent cannot infer recency from list position, and the second truncation preferentially keeps a lexically late id family rather than the most recent events.

**Fix:** make `(yearIndex, day, phase)` the primary sort key with `byId` as a stable tie-breaker, and apply that order before the prompt's 25-item trim. Note the contract change in `lat.md/design-decisions.md#Hash order` (notice order enters hashes).

---

## F5 — Low: `delayed` observability drops every notice at the year rollover

**File/symbol:** `src/farmbench/runner/observability.ts#applyObservability:198-222` filters `observation.notices.filter((notice) => notice.day < observation.date.runDay)` — a day-only comparison that ignores `notice.yearIndex` (present on `NoticeObservation`, `observe.ts:314`).

**Live-caller chain:** `applyObservability` is applied at the prompt boundary (`src/farmbench/providers/session.ts#runProviderDay` via `options.observability`/`session.observability`, documented in `lat.md/providers.md#Fidelity and perturbation`).

**`--seed 1` probe:** at the natural season end (clock year 1, day 1, `date.runDay:1`), all 100 visible notices are from year 0 with days 1–365; `applyObservability(level:'delayed')` returns `0` notices (`delayed.ts`). The documented note "current-day notices are delayed by one day; earlier records remain complete" is false at this boundary.

**Impact:** a delayed-fidelity agent closes the year with an empty notice view even though the count and state are intact.

**Fix:** compare `(yearIndex, day)` tuples: keep notices with `yearIndex < obs.yearIndex`, or `yearIndex === obs.yearIndex && day < obs.date.runDay`. Add a regression test at the tick-1460→1461 rollover.

---

## F6 — Low: the total-vs-visible gap is not surfaced as a field

**File/symbol:** `src/farmbench/engine/observe.ts#Observation:476-477` exposes `noticeCount` and `notices` independently; `#observationDelta:1452-1454` exposes only `noticeCountDelta`.

**Live-caller chain:** `buildObservation` → `get_observation`/`buildDayPrompt`; `observationDelta` → replay/fidelity consumers (`runner/dispatcher-transcript.ts`).

**`--seed 1` probe:** `noticeCount:822` beside `visible:100` and `dropped:722` (`noticecap.ts` stage5). The count is honest (no undercount), but nothing in the schema says "722 retained notices were not shown, including actionable ones."

**Impact:** an agent must notice the arithmetic gap on its own; with a 12k prompt window it sees 25 of 822 (3%) and has no explicit signal.

**Fix:** add `noticesDropped: number` and `oldestVisibleNoticeDay: number | null` to `Observation`, computed from the same slice, and surface them in the prompt template line that describes notices.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Enabling-tool notices dropped at the 100-cap (37/365 survive) and again by the prompt 25-trim (0 survive) |
| F2 | High | `get_notices` returns raw notices with no `enablingTool`; recovery path loses the actionable hint |
| F3 | Medium | `MACHINE_BREAKDOWN` / `ELEVATOR_REJECTED` enabling mappings have no notice emitter |
| F4 | Medium | Id-sort is stable but non-chronological; prompt's last-25 cut inherits that order |
| F5 | Low | `delayed` observability empties the notice view at the year rollover (day-only filter) |
| F6 | Low | `noticesDropped` / `hasUnseenActionableNotice` not exposed; the honest gap is implicit |
