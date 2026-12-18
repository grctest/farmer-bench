# Findings and fixes - readiness names the exact due chore and enabling tool

**Verdict: NOT READY for this slice.** Readiness is live and reaches observation,
but a due row cannot be acted on as published: its reason ids are not accepted
chore ids, several reasons collapse into one due day, the enabling tool is
generic and often outside the text prompt's tool slice, and the declared
blocked-capability alternatives have no producer.

Evidence basis: source-verified in this checkout plus committed artifacts
(`docs/reference/tools.json`). No tests, season simulations or provider calls
were run (operator constraint); the prompt's fixed-seed probe is replaced by
file/symbol live-caller chains, which section 6 of the prompt allows.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 4 |
| Medium | 8 |
| Low | 6 |

---

## High

### H1 - Readiness reason ids are not accepted chore ids

**Evidence**

- `src/farmbench/engine/care.ts#careStatus` pushes `pen_cleaning_due`
  (care.ts:420), `inspection` (care.ts:426), `feed_reserve_empty`
  (care.ts:433) and `water_reserve_empty` (care.ts:436) into
  `CareStatus.reasons` (`readonly string[]`, care.ts:372-383).
- `src/farmbench/engine/care.ts#CARE_TASKS` (care.ts:18-35) accepts
  `pen_cleaning`, `inspect`, `feed`, `water` - none of those four strings.
- `src/farmbench/engine/observe-views.ts#herdCare` copies the reasons verbatim
  into `HerdCareObservation.due` (observe-views.ts:4773, 4805) and
  `src/farmbench/engine/observe.ts#herdCareWithDueDay` republishes them
  (observe.ts:3794-3845).
- `src/farmbench/tools/registry/animal-care.ts#husbandry_task` rejects any
  non-`CareTask` with `VALIDATION_ERROR` (animal-care.ts:396-404 via
  `isCareTask`, care.ts:169-171).
- `src/farmbench/tools/registry/workforce.ts#manage_workforce` `roster` uses
  the same `isCareTask` gate (workforce.ts:92-103, check at line 100), so an
  agent cannot even roster the published reason.
- No producer maps the reason strings anywhere: a repo-wide search finds them
  only in `care.ts` (and assertions in `tests/unit/engine/p0-observation-pipeline.test.ts`
  and `tests/unit/w4-care.test.ts`).

**Live-caller chain**: Night tick / welfare read -> `careStatus` ->
`herdCare` -> `Observation.readiness.herdCare` -> provider prompt (JSON body
via `src/farmbench/providers/prompt.ts#buildDayPrompt`, prompt.ts:626-628) ->
agent copies `due[i]` into `husbandry_task.task` -> `isCareTask` false ->
`VALIDATION_ERROR`.

**Impact**: The one value the agent is told is due is unusable at the tool
that is named beside it. The agent must guess `pen_cleaning_due` ->
`pen_cleaning`/`clean`, `inspection` -> `inspect`, `feed_reserve_empty` ->
`feed`, `water_reserve_empty` -> `water`.

**Fix**: Make the vocabulary one authority. In
`src/farmbench/engine/care.ts`, type `CareStatus.reasons` as a closed union and
return the executable task ids (or add `dueTasks: readonly CareTask[]` beside
human-readable reasons). If the reason labels must stay, add a published
`CARE_REASON_TO_TASKS: Readonly<Record<CareReason, readonly CareTask[]>>` in
`care.ts` and consume it in `observe-views.ts#herdCare`,
`observe.ts#herdCareWithDueDay` and the `husbandry_task` validator.

---

### H2 - Every reason collapses into one minimum due day

**Evidence**

- `src/farmbench/engine/observe.ts#HerdCareObservation` has one
  `dueDay`/`dueYearIndex` pair for the whole row (observe.ts:1927-1949).
- `src/farmbench/engine/observe.ts#herdCareWithDueDay` folds all reasons into
  one `due = min(...)` (observe.ts:3794-3843); a reason with no entry in
  `CARE_DUE_INTERVAL_DAYS` (observe.ts:3786-3792: only feed, water, bedding,
  vet, inspection) sets `due = now` (observe.ts:3812-3815).
- `pen_cleaning_due`, `feed_reserve_empty` and `water_reserve_empty` have no
  interval, so they contribute `now` to the minimum; when a dated reason (for
  example `bedding`, which always co-fires with `pen_cleaning_due`) is also
  present, that earlier date wins and the undated reason is not separately
  attributable.

**Live-caller chain**: `careStatus` reasons -> `herdCare` -> `herdCareWithDueDay`
-> `Observation.readiness.herdCare` -> prompt.

**Impact**: "Feed is due on day 9 and the pen is due today" is unrecoverable
from the row. A herd with `feed_reserve_empty` plus an overdue inspection shows
only the inspection day when that is earlier - the agent cannot tell which
reason the date belongs to. `dueDay` can also be in the past with no overdue
marker.

**Fix**: Replace the scalar with per-reason rows, e.g.
`due: readonly { reason: CareReason; task: CareTask; dueYearIndex: number;
dueDay: number; enablingTool: string; alternatives?: readonly string[] }[]`
computed in `observe.ts#herdCareWithDueDay`, keeping a scalar
`nextDueDay` for compatibility. Map `pen_cleaning_due` to
`lastBedding + PEN_CLEANING_INTERVAL_DAYS`, and reserve reasons to "now".

---

### H3 - Blocked-capability alternatives are declared but never emitted

**Evidence**

- Declared on `HerdCareObservation` (observe.ts:1944-1945),
  `CrewReadinessObservation` (observe.ts:1815-1816) and the `owner` view
  (observe.ts:3359-3360).
- No engine writer sets either field: a search of `src/farmbench` finds only the
  declarations (plus unrelated `elevator.ts`/`info-network.ts` locals). The
  `herdCare` builder sets only `enablingTool` (observe-views.ts:4815), the crew
  builder sets neither, and the owner object is `ownerStatusPayload` +
  `ownerHoursForState` (observe.ts:4640-4665; `scheduler/capacity.ts:549-567`),
  which carry no capability fields.
- The dashboard already reads the fields and always gets empty arrays:
  `src/_astro/src/game/herd-plan.ts:133-134` and
  `src/_astro/src/game/crew-plan.ts:1021-1022`.
- The alternatives exist only after a failed call, inside handler refusals:
  `husbandry_task` returns `enablingTool: 'manage_water_ops'` /
  `'repair_infrastructure_asset'` on water blockers (animal-care.ts:405-443),
  `'hire_worker'`/`'manage_workforce'` on operator blockers (444-495),
  `'assign_task'` on crew-hour exhaustion (496-535) and `'order_input'` when no
  ration lot exists (563-583).

**Live-caller chain**: readiness builders -> `Observation.readiness` ->
prompt. No path writes `blockedCapabilities`/`alternatives`; the only source of
alternatives is a rejection the agent has to provoke first.

**Impact**: A blocked chore is a dead end at decision time. The agent is told
`enablingTool: husbandry_task`, tries it, and only then learns the real route
(water system, input order, hire, task assignment). The owner view has the same
hole for injury/fatigue blocks.

**Fix**: Populate the fields from the same gates the handlers use:
`husbandry_task` water branch (`stockWaterOutage`, `waterSystemStatus`), feed-lot
resolution, `careTaskBlocker`/`bindChoreCrew` and the owner-capability gate.
Publish `blockedCapabilities` plus concrete `alternatives` (tool + optional
action) on each readiness row. Move the shared gate predicates out of
`animal-care.ts` into an engine module so observation and handler cannot
disagree.

---

### H4 - The prompt front-loads `manage_livestock`, not the readiness-named `husbandry_task`

**Evidence**

- `lat.md/providers.md` (line 81) claims `visibleToolNames` front-loads
  "enabling tools named by severity-ranked alerts, deadlines, notices and due
  herd care".
- `src/farmbench/providers/prompt.ts#visibleToolNames` (prompt.ts:321-371)
  does the opposite: for a due herd it pushes the literal
  `'manage_livestock'` (prompt.ts:350-352), ignoring `row.enablingTool`
  (`husbandry_task`, observe-views.ts:4815).
- `MAX_PROMPT_TOOL_NAMES` is 200 (prompt.ts:217). In the committed
  `docs/reference/tools.json` order (`toolCount: 517`), `husbandry_task` is at
  index 351 (position 352), `manage_livestock` at 317, `get_herd_status` at 452
  and `get_observation` at 0.
- `husbandry_task` is not in `EXPANSION_TOOL_NAMES` (prompt.ts:236-268) and is
  not in `CORE_TOOL_ARGUMENTS` (prompt.ts:161-204, which teaches
  `manage_livestock` at line 196). No care alert promotes it except a
  `BEDDING_SHORT` notice (observe-alerts.ts:4508).
- Text-only callers rely on the `Available tools:` line; native schemas carry
  the full surface (`lat.md/providers.md` line 81, `lat.md/tool-catalog.md`
  line 168).

**Impact**: For a text-only agent the readiness row names a tool that is
absent from its 200-name tool list, while a different tool is advertised. The
named chore may be impossible to discover (`bedding`, `vaccinate`, `shear`
have no `manage_livestock` action).

**Fix**: In `prompt.ts#visibleToolNames`, push `herd.enablingTool` (and each
per-reason enabling tool after H1/H2) instead of the hard-coded
`manage_livestock`; add `husbandry_task` to `EXPANSION_TOOL_NAMES` and to
`CORE_TOOL_ARGUMENTS` (`herdId`, `task`, `operatorId`, `inventoryLotId`).

---

## Medium

### M1 - `husbandry_task`'s accepted surface is undiscoverable

**Evidence**: The description lists only 11 of the 16 `CARE_TASKS`
(animal-care.ts:370-375 vs care.ts:18-35); `pen_cleaning`, `milking`,
`tank_check`, `breeding` and `pond` are accepted but never advertised. The
provider schema comes from `fallbackArgKeysFor` (input-schema-fallbacks.ts:
1401-1420) and `toolArgSchema` (1841-1859): `task` is a bare string with no
enum, so the only enum is the prose. The natural match for `pen_cleaning_due`
(`pen_cleaning`) is exactly one of the omitted tasks.

**Fix**: Publish `enum: [...CARE_TASKS]` on `task` through
`TYPED_TOOL_ARGS` (or an explicit hand-written schema on the entry), and list
every task in the description. Keep one source: import `CARE_TASKS` rather
than retyping prose.

---

### M2 - Crew readiness does not mirror herd readiness

**Evidence**

- `HerdCareObservation` has no assignee/qualified-hand field
  (observe.ts:1927-1949); `CrewReadinessObservation` has no herd or care-task
  link (observe.ts:1767-1826).
- `src/farmbench/engine/observe-views.ts#crewReadiness` (4571-4747) derives
  `stockChoresQualified` only from `SPECIALTY_TASK_REQUIREMENTS` task kinds
  (`night_check`, `lambing_watch`, `feeding_assist`) and only for a
  `stockperson` (4586-4594); it never reads
  `SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK`
  (workforce.ts:103-131), which gate `vaccinate`, `deworm`, `foot_trim`,
  `vet`, `inspect`, `shear` and `inspect`; `milking` requires `milker`
  (task-assignments.ts:447-456) and is also absent.
- `standingDuties` drops `StandingDutyRecord.herdId` (workforce.ts:136-145)
  even though it exists, and is sliced to eight (observe-views.ts:4714-4728).
- `CrewReadinessObservation.alerts` (observe.ts:1916-1922) has no producer in
  observe-views.ts.
- At a fresh opening `readiness.crew` is empty (no employed hands) while
  `readiness.herdCare` already has H-001 with empty feed/water reserves
  (scenario.ts:223-237), and nothing says the owner can cover it.
- The dairy `parlourCrew` view (observe-views.ts:5352-5380) is the one place
  that joins a herd chore to qualified crew, showing the missing pattern.

**Fix**: Join herd care to crew in `observe-views.ts`: add `herdId` to the duty
projection, list per-herd qualified hands using
`SKILL_REQUIRED_FOR_CARE_TASK`/`SPECIALTY_FOR_CARE_TASK`, include the owner,
and emit the care-task set in `stockChoresQualified` for every specialty
(including `milker`). Populate or delete `alerts`.

---

### M3 - Crew duty `dueDay` loses the year and can be day 0

**Evidence**: `src/farmbench/engine/observe-views.ts#crewReadiness` computes
`due = lastDoneYearIndex * 365 + lastDoneDay + intervalDays`, then
`dueYearIndex = floor(due/365)` and `dueDay = due - dueYearIndex * 365`
(observe-views.ts:4714-4721). `dueDay` is published without `dueYearIndex`.
For `lastDoneYearIndex: 0, lastDoneDay: 364, intervalDays: 1`, `due = 365`,
so the row says year 1 day 0 instead of year 1 day 1. By contrast
`herdCareWithDueDay` uses `absoluteRunDay(...)` and `+ 1`
(observe.ts:3809, 3842), and `tests/unit/engine/enh-slice-12.test.ts` pins
"rolls into the next crop year as day 1, never day 0" for herd care only.

**Fix**: Reuse one conversion helper, e.g.
`{ dueYearIndex: Math.floor((due - 1) / 365), dueDay: ((due - 1) % 365) + 1 }`,
add `dueYearIndex` to the row, and add the boundary case to the crew spec.

---

### M4 - `CARE_OVERDUE` is a generic, passive, tool-less notice

**Evidence**: `src/farmbench/engine/livestock-tick.ts#careOverdueNotice`
(livestock-tick.ts:443-459) emits `code: 'CARE_OVERDUE'`, message
"Herd X has overdue husbandry duties", no task, no due day, no
`enablingTool`; it is pushed once per night per herd (livestock-tick.ts:606).
`NOTICE_TOOL_BY_CODE` (observe-alerts.ts:4406+) has no `CARE_OVERDUE` entry, so
`noticeEnablingTool` returns undefined. In `observe-views.ts` (5186-5233) a
notice without `enablingTool` is classified passive, deprioritised behind
actionable notices and dropped first at `MAX_OBSERVED_NOTICES` = 100.

**Fix**: Give the notice a task and tool (or replace it with the per-reason
rows), e.g. `code: 'CARE_OVERDUE'`, `enablingTool: 'husbandry_task'`, plus
`data: { herdId, tasks, dueDay }`, and add it to `NOTICE_TOOL_BY_CODE`. Emit
once per herd per reason rather than one generic row per day.

---

### M5 - An `OK` care task can leave `feed_reserve_empty` due

**Evidence**: `husbandry_task` picks any kg ration lot with `quantity > 0`
(animal-care.ts:563-583), then calls `creditCareReserves`
(animal-care.ts:601-611). `creditCareReserves` silently returns the state
unchanged when `lot.quantity + 1e-9 < wantKg` (care.ts:653-666). The handler
still returns `OK` with `care: careStatus(next, ...)` (animal-care.ts:860-872),
which can still contain `feed_reserve_empty`. The task record and last-fed
stamp are written regardless (care.ts:515-592).

**Fix**: Resolve the lot and required kg before recording, and refuse with
`PREREQUISITE`/`PARTIAL_RESERVE` naming `order_input` when the lot cannot cover
the day; or return the post-credit delta and keep the reason until it clears.

---

### M6 - Two chore authorities with different accounting

**Evidence**: `manage_livestock` runs `recordDirectHerdChore` for direct
actions (`feed`, `water`, ...), which charges overtime past
`HERD_CHORE_PHASE_CAP` (registry-livestock.ts:355-365; herd-work.ts:143-190).
`husbandry_task` never calls it (animal-care.ts imports only `vaccineEfficacy`
from herd-work.ts at line 38), although `lat.md/scheduler.md` line 13 says
routine care increments the per-herd phase counter. Conversely, a rostered
standing duty records both `herd.care` and the duty completion through
`runDutyRound` (workforce.ts:527-585), while `husbandry_task` records only
`herd.care`, so a rostered duty stays overdue after the chore is done.

**Fix**: Route every direct care action through one engine entry point that
owns the chore counter, overtime and optional duty completion, or explicitly
document and expose the difference. At minimum have `husbandry_task` clear a
matching open duty for the herd.

---

### M7 - Readiness is not preserved under prompt or tool-result truncation

**Evidence**: `readiness` is near the end of the `Observation` JSON (after
contractor, at observe.ts:4625-4635; object starts at 4331).
`src/farmbench/providers/prompt.ts#truncatePromptToFloor` (prompt.ts:378-480)
preserves only critical alerts/deadlines, memory and opportunities - not herd
care. `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview`
has a herd-care branch (dispatcher-transcript.ts:232-241) but reads
`record['herdCare']`, while the rows live at `record['readiness']['herdCare']`;
no tool returns a top-level `herdCare`, so the branch is dead and the 512 KiB
tool cap (runner/limits.ts:20) keeps only a 2,000-char head preview
(dispatcher-transcript.ts:246-280).

**Fix**: In `decisionCriticalPreview`, read
`readiness.herdCare` (and include `dueDay`, `enablingTool`), and add the same
rows to the `truncatePromptToFloor` critical payload. Consider moving
`readiness` earlier in the observation order or publishing a compact
`readinessDigest` at the front.

---

### M8 - No end-to-end evidence that readiness drives correct chores

**Evidence**: The fixed-seed scripted year feeds and waters through
`manage_livestock` (scripted-day-loop.ts:34-56 and 149-160), never reads
`observation.readiness`, and the only `husbandry_task` call is deadstock
disposal (scripted-day-loop.ts:546-551). The only readiness assertions are
`tests/unit/engine/p0-observation-pipeline.test.ts` (reason strings present) and
`tests/unit/engine/enh-slice-12.test.ts` (due-day arithmetic); no test maps a
reason to an accepted task or exercises the row-to-tool loop.

**Fix**: Add one scripted-year scenario that reads `readiness.herdCare` each
phase and performs the row's chore through the row's enabling tool, asserting
the reason clears on the next observation; also add a unit test asserting every
`careStatus` reason maps to at least one `CARE_TASKS` entry.

---

## Low

### L1 - Never-inspected herd never reports inspection due

**Evidence**: `careStatus` guards the inspection reason on
`lastInspectionDays !== null` (care.ts:425-427), unlike the reserve reasons
which fire without a ledger (care.ts:428-437). A herd that has never been
inspected therefore has no inspection due row.

**Fix**: Treat a missing inspection stamp like a missing reserve (reason only,
no penalty) or expose a `neverDone` marker per task.

---

### L2 - Readiness is not transformed by observability levels

**Evidence**: `applyObservability` transforms fields, herds, alerts and
notices (runner/observability.ts:185-275) but never `readiness`; at the
`missing` level whole herd records are dropped from `herds` while
`readiness.herdCare` still publishes their ids and care rows.

**Fix**: Apply the same per-id omission policy to `readiness.crew`/
`readiness.herdCare`, or label readiness as exempt by design.

---

### L3 - Duty lists are silently sliced at eight

**Evidence**: `overdueDutyIds` (`.slice(0, 8)`, observe-views.ts:4598-4607)
and `standingDuties` (`.slice(0, 8)`, 4714-4728) drop the remainder with no
count; `decisionCriticalPreview` and notices have explicit dropped counts for
comparison.

**Fix**: Add `overdueDutyCount`/`standingDutiesDropped` or page the lists.

---

### L4 - Dead exports in the care module

**Evidence**: `daysSinceShear` (care.ts:386-395), `hasCareLedger`
(care.ts:206-208), `recentCareTasks` (care.ts:706-708) and the aliases
`logCareTask`/`recordHusbandryTask` (care.ts:755-757) have no live callers in
`src/farmbench` (all sheep shearing reads use
`livestock-husbandry.ts#daysSinceShearFor`).

**Fix**: Delete them or add the missing caller/BACKLOG entry.

---

### L5 - `careDutyCoverage` is incomplete without saying so

**Evidence**: `careDutyCoverage` (care.ts:760-777) filters to duties with at
least one mapped task. `CARE_TASK_SPECS` gives no `dutyId` to `clean`,
`deworm`, `foot_trim`, `dispose` or `breeding`, and the livestock-herd `health`
duty has no task mapped, so the published map omits them. It is surfaced in
`get_herd_status` (foundation.ts:514) and `get_welfare_report`
(animal-care.ts:898, 915).

**Fix**: Publish `uncoveredDuties`/`unmappedTasks` alongside the map, or fill in
the missing `dutyId`s.

---

### L6 - Herd readiness omits the neglect magnitude the status tool publishes

**Evidence**: `CareStatus` carries `healthPenaltyPerDay` (care.ts:381) and
`get_herd_status` returns the whole object (foundation.ts:488-514), but
`HerdCareObservation` publishes only `neglected: boolean`
(observe.ts:1927-1949). The readiness row cannot say how bad the neglect is
while the second surface can.

**Fix**: Add `healthPenaltyPerDay` (and the care component it feeds in
`livestock-welfare.ts:166`) to the readiness row, or make `get_herd_status`
reuse the same row shape.
