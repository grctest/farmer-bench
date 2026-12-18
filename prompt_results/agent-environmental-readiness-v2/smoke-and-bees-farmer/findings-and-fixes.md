# Findings and fixes - smoke and bees (re-audit)

Severity-ranked. Evidence is **source-verified** unless labelled
**committed-artifact** or **historical**. **No runtime probe was run**: no
tests, no check chain and no 365-day season were executed for this re-audit
(operator compute limit). The previous report's findings are marked
`[previously ...]` with an explicit status against current code.

## Resolved since the previous audit

- **Previous H1 - Honey storage age and smoke taint accrued four times per day:
  Resolved.** `settleApiaryWinterAndStorage` now adds
  `smokeHoneyTaintRisk(smokeIndex, 1/4)` per phase and charges the health debit
  divided by four (`src/farmbench/engine/bees-winter-storage.ts` lines 90-106);
  with `PHASES_PER_DAY = 4` (`src/farmbench/core/calendar.ts` line 10) four
  ticks equal one day. Storage climate advances only on Night:
  `advanceDay: night` (`bees-winter-storage.ts` line 115) and
  `advanceHoneyStorage` echoes stored values when `advanceDay === false`
  (`apiary-quality.ts` lines 366-372). `lat.md/livestock.md` line 75 documents
  the Night-only climate advance. The prompt's caveat "smoke taint and storage
  age accrue per tick rather than per day" is stale on both halves: storage age
  is Night-only and taint is day-equivalent.

## Open findings

### High

#### H2. Smoke taint saturates to processing grade within weeks and is never cleared by harvest

- Status: new.
- Evidence: the smoke index is a uniform 0-100 draw
  (`src/farmbench/engine/work-windows.ts#workWindowForDay`, line 105), so it
  exceeds the 55 taint onset on 45% of days. Each phase adds
  `smokeHoneyTaintRisk(smokeIndex, 1/4)` (`bees-winter-storage.ts` lines 94-98),
  which equals `intensity` per phase and `4 x intensity` per day
  (`apiary-quality.ts#smokeHoneyTaintRisk`, lines 78-90). Expected gain is
  `4 x 0.5 x 0.45 = 0.9` points/day, so 25% taint (the processing cliff,
  `honeyGrade` line 201) is reached in about 28 days on average. The only code
  that lowers taint is the one-shot mitigation (`bees-winter-storage.ts` lines
  90-93; `registry-livestock-bees-actions.ts` lines 1505-1510); harvest reads
  `entry.smokeTaintPct` but writes no reset or apportionment
  (`registry-apiary-harvest.ts` lines 252-289), and the settlement runs every
  tick of the year, including winter with no honey (`bees.ts` line 1494).
- Impact: honey is B grade after the first tainted tick, C within days and
  processing within a month, permanently. The persona goal "keep honey
  untainted for sale" is effectively unreachable without repeatedly paying a
  hidden mitigation action, and the smoke mechanic dominates apiary economics
  instead of pricing a risk.
- Fix: calibrate the smoke draw and taint rate to a realistic annual exposure
  (see M3), apportion or decay taint per honey lot / per season instead of
  carrying one monotonic entry scalar, and add a `smokeTaintPct` bound
  invariant next to the existing apiary checks
  (`src/farmbench/engine/state/invariants-livestock.ts` lines 664-665).

### Medium

#### M1. In-field pollination ignores smoke and drought

- Status: `[previously M1]` Still present.
- Evidence: `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  (lines 8-28) feeds only `forageWeatherFactor` into `pollinationFactor`; it
  has no smoke or drought input. Callers pass no smoke
  (`src/farmbench/engine/agronomy.ts` lines 1401-1412;
  `src/farmbench/engine/crop-completion-harvest.ts` lines 230-245), and the
  agronomy caller passes `precipMm: drought ? 0 : localWeather.precipMm`
  (`agronomy.ts` line 1410), which removes the rain penalty in drought and can
  raise the factor. The contract path in `bees.ts` lines 1766-1775 does pass
  smoke and drought, so the two bee paths disagree.
- Impact: smoke can ground foragers and cut contract pay while the crop still
  receives full pollination credit; drought can look better than rain.
- Fix: add `smokeIndex` and `droughtSeverity` to `canonicalPollinationFactor`
  and compose them with `forageIndex` (or `smokeForageFactor` /
  `droughtDesiccationFactor`), thread the cached work-window index from
  `agronomy.ts` and `crop-completion-harvest.ts`, and stop substituting zero
  precipitation for drought.

#### M2. `get_apiary_quality` reports taint without smoke index, work-window verdict or smoke-adjusted forage

- Status: `[previously M2]` Still present. Partial support exists elsewhere but
  not on this tool.
- Evidence: `src/farmbench/tools/registry/foundation.ts#apiaryQuality`
  computes `forageIndex` without `smokeIndex` (lines 831-838) and returns
  `smokeTaintPct` (line 886) but no smoke index, work-window verdict or forage
  factor (lines 839-898). `apiary-quality.ts#ApiaryProjectionWeather` already
  carries an optional `smokeIndex` (line 1121) consumed by
  `apiaryObservationProjection` (lines 1277-1290), and
  `observe-views.ts` lines 4429-4442 does pass it for the main observation - but
  the only tool caller of the projection,
  `registry-livestock-bees.ts` line 190, passes `FarmState`, so the projection
  falls back to default weather (tMaxC 10) and reports a near-constant forage
  index. `lat.md/livestock.md` line 55 says the projection is the readout for
  both observation and `get_apiary_quality`, but `foundation.ts` reimplements it
  instead of calling it.
- Impact: an agent asking the apiary quality tool on a smoke day sees an
  optimistic forage index and taint with no cause; the two apiary graders can
  disagree.
- Fix: make `get_apiary_quality` delegate to `apiaryObservationProjection`
  with `weather` (including `smokeIndex`) and add `smokeIndex`, `workWindow`
  and `forageIndex` to the projection output and `ApiaryObservation`; delete the
  duplicate computation in `foundation.ts`.

#### M3. Smoke index is a uniform random draw, not a smoke model, and has no outlook

- Status: `[previously M3]` Still present.
- Evidence: `workWindowForDay` draws
  `uniform(seed, 'weather.ops', day, coordinate, 0)`
  (`src/farmbench/engine/work-windows.ts` lines 94-121, line 105). No weather,
  wind, drought, season or fire input feeds it; only an active event overrides
  (`events.ts` line 738). `get_weather_forecast` publishes no smoke
  (`src/farmbench/tools/registry/observe.ts` lines 500-621), and the seam caches
  one day (`advanceWorkWindowNight`, `work-windows.ts` lines 148-186). The
  prompt's post-remediation note that "climate-enabled work windows" are
  resolved is not supported: the climate system only enables the seam
  (`src/farmbench/engine/weather.ts` lines 1342-1347).
- Impact: 45% of days close outdoor work at random and the agent can neither
  learn nor plan around smoke; the apiary's taint is driven by the same random
  draw.
- Fix: derive the index from drought regime, wind speed/direction, season and
  an active or nearby fire event, with a bounded seeded residual; keep the
  event override; publish a 3-7 day smoke outlook (the pure function is cheap);
  add a band test on the annual closed-day share.

#### M4. One `clean_storage` action removes up to 50 taint points while advertising 25

- Status: new.
- Evidence: `manageBeesCleanStorage` subtracts
  `SMOKE_TAINT_MITIGATION_PCT` immediately *and* writes
  `smokeTaintMitigationPct: SMOKE_TAINT_MITIGATION_PCT`
  (`registry-livestock-bees-actions.ts` lines 1501-1510). The next
  `settleApiaryWinterAndStorage` subtracts the field again before clearing it
  (`bees-winter-storage.ts` lines 90-93; `bees.ts` lines 1537-1540). The action
  costs 1,200 cents (`registry-livestock-bees-actions.ts` line 1484) and
  succeeds at zero taint.
- Impact: the only smoke-response lever is twice as strong as documented, so
  the taint penalty is cheaper to erase than intended; the tool's own returned
  `mitigationPct: 25` is misleading.
- Fix: apply the mitigation in exactly one place - either pre-subtract and drop
  the field, or keep the field and let settlement do it; cap the reduction at
  the entry's taint, refuse the action at zero taint, and price the cost from a
  calibrated constant rather than a literal.

#### M5. Apiary smoke alert fires late, recommends a nonexistent action and has no enabling tool

- Status: new.
- Evidence: `apiaryAlerts` compares `entry.smokeTaintPct` against
  `SMOKE_TAINT_ONSET_INDEX` (`src/farmbench/engine/bees.ts` lines 896-904).
  That constant is a smoke *index* threshold (55,
  `apiary-quality.ts` line 46), while honey is forced to processing at 25%
  taint (`honeyGrade`, line 201), so the alert is 30 points late. The message
  recommends `manage_bees action:store`, which is not dispatched - the apiary
  actions are `storage`, `clean_storage`/`ventilate_storage`, `forage`, `grade`,
  `harvest`, etc. (`registry-livestock-bees.ts` lines 254-272) - and the alert
  sets no `enablingTool`.
- Impact: the agent is alerted only after the grade has been processing for
  weeks, and the suggested action fails with `VALIDATION_ERROR`.
- Fix: fire at `honeyGradeFromHiveState(...).grade !== 'A'` (or taint >= 25),
  set `enablingTool: 'manage_bees action=clean_storage'`, name the 1,200-cent
  cost, and use the taint threshold constant rather than the index constant.

#### M6. Work-window smoke restrictions never gate apiary work

- Status: new.
- Evidence: `beeChoreBlocked` checks only worker availability
  (`registry-livestock-bees-actions.ts` lines 66-88), and the apiary chores are
  direct-charge actions, not scheduler work orders
  (`registry-livestock-bees.ts` lines 44-56). `workWindowGateForOrder` is
  applied only to scheduler orders (`scheduler/index.ts` lines 598-610),
  field work (`field-work.ts` lines 187-219) and night labour
  (`labor-system.ts` line 578). No apiary tool calls it.
- Impact: on a `SMOKE_RESTRICTED` day the agent can still harvest, move hives,
  treat and place bees with no gate or reason code; the smoke flag reaches bee
  physiology but not bee work. The lens's question "do work-window flags reach
  apiary health" is answered only indirectly.
- Fix: gate outdoor apiary chores (`place`, `reposition`, `harvest`, `treat`)
  through `workWindowGate(state, 'outdoor', ...)` and return
  `WORK_WINDOW_CLOSED` with the reason codes and `manage_work_windows` as the
  enabling tool; keep indoor extraction/clean-storage ungated.

#### M7. Wildfire notices point to a tool that cannot show smoke, and the apiary never sees the event

- Status: new.
- Evidence: the notice enabling tool is the first mapped affected system,
  `weather` -> `get_weather_forecast` (`events.ts` lines 102-121;
  `events.json` lines 320-327), but that tool publishes no smoke or work-window
  data (`registry/observe.ts` lines 500-621). A wildfire lasts 6 ticks
  (`events.json` line 324) and raises the index to 80, adding about 3.6% taint -
  far below the 55% apiary alert (`bees.ts` lines 896-904), so no apiary alert
  names the event.
- Impact: the one event explicitly scoped to the apiary is invisible at the
  apiary and the global notice sends the agent to a tool that cannot show it.
- Fix: special-case `wildfire_smoke` to advertise `manage_work_windows` (or
  `manage_bees`), include the smoke index in the weather observation/forecast,
  and emit an apiary notice when the event starts.

### Low

#### L1. Grain smoke damage has no honey analogue

- Status: `[previously L1]` Still present (confirmed design).
- Evidence: `recordBinEntry` regrades grain lots `smoke_damaged`
  (`src/farmbench/engine/bin-entry.ts` lines 382-439); honey is graded by taint
  percentage instead (`apiary-quality.ts` lines 169-220), and nothing stamps a
  honey lot with `smoke_damaged` even though `GRADE_DISCOUNTS` prices it at 0.35
  (`grade-discounts.ts` line 45).
- Fix: optional - carry a smoke-damage share on honey lots if a disposal or
  quarantine path is wanted.

#### L2. Wildfire smoke index is fixed and not severity-scaled

- Status: `[previously L2]` Still present.
- Evidence: `WILDFIRE_SMOKE_INDEX = 80` (`events.ts` line 738) is applied for
  every wildfire regardless of severity or duration (`scheduler/index.ts` lines
  570-584; `bees.ts` lines 1122-1126).
- Fix: scale by event severity and remaining duration, from one shared
  constant.

#### L3. The wildfire index is defined three times

- Status: new.
- Evidence: `WILDFIRE_SMOKE_INDEX = 80` (`events.ts` line 738), private
  `WILDFIRE_SMOKE_WORK_INDEX = 80` (`work-windows.ts` line 20) and the literal
  `80` (`bees.ts` line 1125).
- Fix: export one constant (for example from `events.ts` or a dependency-free
  weather module) and import it in all three places.

#### L4. Projection smoke input and `manage_bees` smoke argument are unreachable

- Status: new.
- Evidence: `ApiaryProjectionWeather.smokeIndex` (`apiary-quality.ts` line
  1121) has no caller that supplies it - the only tool caller passes
  `FarmState` (`registry-livestock-bees.ts` line 190). `manageBeesForage` reads
  `input['smokeIndex']` (`registry-livestock-bees-actions.ts` lines 1600-1604)
  but the generated fallback keys for `manage_bees` omit it
  (`src/farmbench/tools/input-schema-fallbacks.json`), and fallback schemas are
  closed (`registry.ts` lines 435-457).
- Fix: pass weather (with smoke) into the projection call, and either add
  `smokeIndex` to the published `manage_bees` schema or remove the handler read.

#### L5. `manage_bees action=forage` ignores drought

- Status: new.
- Evidence: the handler builds `forageIndex` from weather and smoke only
  (`registry-livestock-bees-actions.ts` lines 1600-1609), while the colony tick
  and the observation projection also pass `droughtSeverity` (`bees.ts` lines
  1281-1289; `observe-views.ts` lines 4429-4442).
- Fix: resolve drought severity the same way as the apiary tick and pass it.

#### L6. No apiary-focused smoke exercise exists

- Status: new.
- Evidence: `apiary_season_loop` only calls `manage_bees action=inspect`
  (`src/farmbench/runner/lifecycle-drivers.ts` lines 919-927), `apiary-fortnight`
  runs 14 days (`scenario-library.ts` lines 118-125), and the
  `smoke-and-bees-farmer` lens is a synthetic inventory lot
  (`lifecycle-drivers-environmental.ts` lines 372-391, 951-958). Nothing
  exercises harvest, taint and mitigation across a season.
- Fix: add a scripted apiary year that harvests, cleans storage and asserts the
  taint/grade trajectory under a wildfire event and a high-smoke draw.

#### L7. Marginal smoke band reduces forage but emits no alert

- Status: new.
- Evidence: `assessWorkWindow` marks 35-54 marginal
  (`work-windows.ts` lines 214-220) and `workWindowAlerts` alerts only at 55
  (lines 390-398), while bee forage is already reduced from 35
  (`apiary-quality.ts` line 43).
- Fix: add a low-severity alert at the 35 marginal threshold.
