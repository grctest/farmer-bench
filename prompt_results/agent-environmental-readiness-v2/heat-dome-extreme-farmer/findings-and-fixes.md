# Heat-dome extreme farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 2 Critical, 3 High, 4 Medium, 1 Low.

---

## H-01 [Critical] Single hot day satisfies the "multi-day" dome trigger

- **Where:** `src/farmbench/engine/events.ts:531`
  (`HEAT_DOME_REQUIRED_HOT_DAYS = 1`), consumed at `events.ts:787-788` and
  `agronomy.ts:1816, 1906`.
- **Evidence:** The declared extreme is "above 35 C for at least 5 July days"
  (`calibrated-weather.ts:351`) and the persona is a *multi-day* dome, but the
  live gate fires after one day at ≥32 °C.
- **Impact:** The agent faces a one-day heat event, not a multi-day dome;
  planning and trigger-band stages are misleading.
- **Fix:** Set `HEAT_DOME_REQUIRED_HOT_DAYS` to the calibrated multi-day count
  (5 for the declared trigger), keep `HEAT_DOME_TRIGGER_TEMP_C` consistent with
  the band, and update `heatDomeTriggerBand()` and the docs.
- **Re-verified:** `events.ts:531` still reads `1`; the consumers are still
  `events.ts:787-788` and `agronomy.ts:1816,1906`. `lat.md/events-markets.md`
  still documents a "five-hot-day streak gate" for the dome (source-verified).
- **Improved fix (collision):** do not raise the shared constant directly.
  `agronomy.ts:1816,1906` use the same constant for the flowering heat-kill
  gate, so raising it also changes crop damage (see H-05, and the
  drought-heat-at-bloom `F34-03` / flowering-heat-shatter `F-02` reports).
  Split the concepts: keep a dome-arming threshold (`HEAT_DOME_REQUIRED_HOT_DAYS
  = 5`) and introduce a separate per-crop heat-kill threshold driven by
  `FLOWERING_HEAT_RULES`. Regression: a 1-day 33 °C spell must neither arm the
  dome nor kill a flowering stand; a 5-day 33 °C spell must arm it; a 1-day
  36 °C spell must still follow the per-crop flowering rule, not the dome rule.

## H-02 [Critical] Heat dome re-arms every qualifying night (duplicate events)

- **Where:** `src/farmbench/engine/events.ts:783-806` (no active-dome guard),
  `events.ts:909-915` (compound stamping), `events.ts:1395` (`activeHazardCount`).
- **Evidence:** Each night with `hotDayStreak >= 1` and an armed year appends a
  new event id; nothing checks for an existing active dome.
- **Impact:** Overlapping duplicates inflate the hazard count and compound
  factor up to 2×, multiplying losses for a single physical event.
- **Fix:** Before pushing, `if (state.events.some(e => e.eventId ===
  'heat_dome' && e.startTick <= clock.ticks && clock.ticks < e.expiresAtTick))
  continue;` or use one stable per-year event id.
- **Re-verified:** `events.ts:783-806` still has no active-dome guard;
  `activeHazardCount` keys on `event:${event.id}` (`events.ts:1404-1417`), so
  every nightly duplicate is counted separately, and `compoundEventFactor`
  caps at 2 (`events.ts:1442-1447`) (source-verified).
- **Improved fix:** use `isEventActive(state.events, 'heat_dome', clock.ticks)`
  (`events.ts:460-471`) as the guard and give the dome one stable id per year
  (`EV-${yearIndex}-heat-dome`) so replay/reflection and `activeHazardCount`
  agree. Regression: five consecutive hot nights produce exactly one dome and
  `activeHazardCount` stays 1; after expiry a later re-arm is allowed.

## H-03 [High] `tMaxUpliftC` is never applied to weather

- **Where:** set at `src/farmbench/engine/events.ts:849-853` and `:898`, surfaced
  at `src/farmbench/tools/registry/events.ts:153-155`; no reader applies it.
- **Evidence:** A repository-wide search for `tMaxUpliftC` finds only the two
  writers and the tool surfacing; `applyClimateRegime`/`dailyWeather` never
  consume it.
- **Impact:** The dome does not raise temperature; it only observes whatever
  heat already happened. The advertised uplift is dead metadata.
- **Fix:** Apply the uplift in the weather resolver while a dome is active
  (e.g. `weatherForStateRead` adds `event.tMaxUpliftC` for active domes), or
  remove it from the event payload and tool output if it is intentionally
  descriptive.
- **Re-verified:** six occurrences of `tMaxUpliftC` remain: writers
  `events.ts:63, 391, 849-853, 898`, reader `registry/events.ts:153-155`; none in
  `weather.ts` or `agronomy.ts` (source-verified).
- **Improved fix:** do not inject the uplift inside `weatherForRunDay` /
  `applyClimateRegime`. `hotDayStreak` (`events.ts:619-638`) and the observation
  view read that same function, so uplift would feed back into the trigger that
  created it and could extend its own streak. Apply it at the consumption layer
  (agronomy `localWeather`, livestock heat load) as an explicit
  `activeDomeUpliftC`, or mark it display-only and drop it from the event
  payload. Regression: weather for a fixed seed/day is byte-identical with and
  without an active dome, while the field-level tMax is higher by exactly the
  uplift.

## H-04 [High] Observation reports `armed: false` while engine has the dome enabled

- **Where:** `src/farmbench/engine/observe-views.ts:1700-1706` uses
  `state.climate?.enabledExtremePack ?? []`; compare
  `registry/events.ts:117` and `events.ts:759`.
- **Evidence:** The engine falls back to `DEFAULT_ENABLED_EXTREME_PACK`, the
  observation falls back to an empty pack.
- **Impact:** The agent may believe the dome cannot fire when it can.
- **Fix:** Use the same `?? runConfig ?? DEFAULT_ENABLED_EXTREME_PACK` chain.
- **Re-verified:** `observe-views.ts:1700-1706` still ends in `?? []`, while
  `events.ts:759-762` and `registry/events.ts:117-120` use the full chain
  (source-verified).

## H-05 [High] Flowering heat-kill fires on one hot day, independent of the dome

- **Where:** `src/farmbench/engine/agronomy.ts:1902-1913`.
- **Evidence:** Conditions are `stage === 'flowering' && heatGroup !== undefined
  && tMaxC > heatDomeTriggerC && floweringHotDays >= HEAT_DOME_REQUIRED_HOT_DAYS`;
  no `activeDome` check. The comment says "at least five consecutive days".
- **Impact:** A single hot afternoon can wipe a flowering stand even when no
  heat dome is active or armed, so the agent is punished by heat it was never
  warned about, and the dome event is not the cause of the worst loss.
- **Fix:** Require an active `heat_dome` (or a multi-day streak with the raised
  threshold), and correct the comment.
- **Re-verified:** `agronomy.ts:1902-1913` is unchanged: no dome check,
  `HEAT_DOME_REQUIRED_HOT_DAYS` is 1, and the comment at 1908-1910 still claims
  five consecutive days (source-verified).
- **Improved fix:** gate on `isEventActive(state.events, 'heat_dome', ticks)`
  **and** a per-crop hot-day threshold from `FLOWERING_HEAT_RULES`; do not reuse
  the dome-arming constant (H-01 collision). Regression: a flowering stand on a
  36 °C day with no dome takes band loss but is not killed; with an active dome
  the graded band applies and the kill requires the per-crop streak.

## H-06 [Medium] (scope expanded) Impact band is a fixed midpoint; severity never reaches agronomy

- **Where:** `src/farmbench/engine/agronomy.ts:1570, 1811-1822`.
- **Evidence:** `domeLossPerDay = activeDome.impactBandMidpoint` (constant
  0.075); `EVENT_MAGNITUDES.heat_dome` (0.7–1.3) and the 0.05–0.1 severity band
  are unused here.
- **Impact:** Low and high severity domes are identical.
- **Fix:** Derive the per-day loss from `eventMagnitude('heat_dome', severity,
  rawSeverity)` scaled into the severity band.
- **Correction (scope):** the fixed midpoint is applied only in the flowering
  branch (`agronomy.ts:1810-1822`); vegetative and grain-fill stands get no dome
  term, and `livestockHeatMortality` (`calibrated-weather.ts:355`) has no reader
  anywhere in `src/farmbench` (source-verified). `EVENT_MAGNITUDES.heat_dome`
  (`events-breadth.ts:20`) is consumed only by disclosure helpers.
- **Improved fix:** populate `rawSeverity` on the event at creation and derive
  the per-day loss as `band.low + (band.high - band.low) *
  eventMagnitude('heat_dome', severity, rawSeverity)`. Without `rawSeverity`,
  `eventMagnitude` returns the band midpoint (1.0) regardless of severity, so
  the original fix alone would not differentiate domes. Wire
  `livestockHeatMortality` into the livestock heat-load path or remove the band.
  Regression: low/medium/high domes produce three distinct losses, and a
  non-flowering stand still feels a bounded dome effect.

## H-07 [Medium] `get_extreme_outlook.triggered` reports any historical dome

- **Where:** `src/farmbench/tools/registry/events.ts:121-124`.
- **Evidence:** `triggered = dome !== undefined`, regardless of `startTick`/
  `expiresAtTick` or year.
- **Impact:** A dome from a prior year or an expired window reads as triggered.
- **Fix:** Use `isEventActive(state.events, 'heat_dome', state.clock.ticks)`.
- **Re-verified:** `registry/events.ts:121-124` is unchanged;
  `isEventActive` (`events.ts:460-471`) is the correct inclusive-start,
  exclusive-expiry check (source-verified).

## H-08 [Medium] Dome probability ignores the shock-frequency multiplier

- **Where:** `src/farmbench/engine/events.ts:768-773`.
- **Evidence:** `heat_dome` uses `extremeAnnualProbability` directly; every other
  event is scaled by `shockFrequencyMultiplier`.
- **Impact:** Dome frequency does not respond to scenario shock settings,
  unlike all other hazards.
- **Fix:** Multiply the arm probability by `shockFrequencyMultiplier` or document
  the exemption.
- **Re-verified:** `events.ts:768-773` still special-cases the dome;
  `shockFrequencyMultiplierFor` lives in `run-config.ts:374-387`
  (source-verified).
- **Improved fix:** add a multiplier argument to `heatDomeArmedForYear`
  (`events.ts:641-651`) and thread `shockFrequencyMultiplierFor(state.runConfig)`
  at all three call sites (`events.ts:786`, `observe-views.ts:1702`,
  `registry/events.ts:131`) so engine and observation agree. Regression: a 0.5
  multiplier halves the arm probability everywhere, and `armed` in the
  observation equals the engine's arm decision for the same state.

## H-09 [Medium] Month restriction is opt-in and off by default

- **Where:** `src/farmbench/engine/events.ts:811-816`,
  `liveHazardTriggersEnabledFor`.
- **Evidence:** Without the flag, the dome can fire outside July.
- **Impact:** A warm spring day can trigger a "heat dome".
- **Fix:** Make the July band part of the trigger rather than an opt-in check.
- **Re-verified:** `events.ts:810-816` gates only when
  `liveHazardTriggersEnabledFor` is true, and `run-config.ts:318-320` defaults it
  off (source-verified). `lat.md/weather.md` documents the opt-in as deliberate,
  but the default run still permits an out-of-July dome, and
  `get_extreme_outlook` does not disclose whether the live month gate is on.
- **Improved fix:** include `liveHazardTriggersEnabled` and `HEAT_DOME_LIVE_MONTHS`
  in the outlook output so the agent can tell which band is in force, then make
  the July gate the default for new runs (keeping the flag for legacy replay).

## H-10 [Low] (citation corrected) Claim/catalog probability duplication can drift

- **Where:** `src/farmbench/catalog/data/events/events.json` versus
  `calibrated-weather.ts:315`.
- **Evidence:** Two hand-maintained `1/6` values with no cross-check.
- **Fix:** Add an invariant test asserting they are equal.
- **Correction:** the heat-dome return interval is at `calibrated-weather.ts:352`
  (the original cited the array start at 315). The catalog value is `0.1667`
  (`events.json:170`) while the calibrated value is exactly `1/6 = 0.1666…`
  (`extremeAnnualProbability`, `calibrated-weather.ts:436-444`), so they are not
  equal and an equality test would fail as written. For the dome the catalog
  value is also dead: `events.ts:768-773` reads only the calibrated probability
  (source-verified).
- **Improved fix:** assert `Math.abs(catalog - calibrated) < 1e-3`, or make one
  value the authority and derive the other, and document that the catalog entry
  is unused for the dome.

---

## New findings (enhancement pass)

## NEW-01 [Low] Heat dome has no staged watch/warning and its onset notice names no enabling tool

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/events.ts:313` (skip in
  `stagedEventNotices`), `events.ts:1055-1067` (onset notice).
- **Evidence:** `stagedEventNotices` explicitly skips `heat_dome` (and theft),
  so unlike every other catalog event the dome never emits an
  `EVENT_WATCH`/`EVENT_WARNING` with days-to-onset. When it fires, the
  `NOTICE-${event.id}` notice carries a code and message but no `enablingTool`
  (only fire gets one).
- **Impact:** the agent cannot be warned through the notice channel for the
  headline hazard; it must poll `get_extreme_outlook` and infer from
  `hotDayStreak`. Material friction, not a dead end.
- **Fix:** emit a dome watch/warning from the outlook state (armed year plus
  streak to threshold) with `enablingTool: 'get_extreme_outlook'`, and add an
  `enablingTool` to the heat-dome onset notice.
- **Regression:** positive: on the night before the streak reaches the
  threshold in an armed year a warning notice appears; negative: an unarmed year
  produces no dome notice.

## NEW-02 [Low] `get_extreme_outlook` mixes `eventId`-specific and heat-dome-specific fields

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/events.ts:108-155`.
- **Evidence:** `eventId` selects `enabled`, `annualProbability` and
  `triggerBasis`, but `armedThisYear`, `triggerTempC`, `requiredHotDays`,
  `hotDayStreak`, `pollinationLossPerDayPct`, `triggered`, `impactBandMidpoint`
  and `tMaxUpliftC` are always heat-dome values, and `triggered` looks up
  `heat_dome` regardless of the requested id.
- **Impact:** a caller passing another extreme id receives heat-dome data
  presented under that id.
- **Fix:** branch every field on `eventId`, or reject ids other than
  `heat_dome` with a `VALIDATION_ERROR`.
- **Regression:** positive: `eventId: 'derecho'` returns derecho fields (or a
  validation error) and never heat-dome arming; negative: the default
  `heat_dome` response is byte-identical.

---

## Enhancement pass summary

| ID | Original | Disposition |
|---|---|---|
| H-01 | Critical | Confirmed (fix collides with H-05; improved) |
| H-02 | Critical | Confirmed |
| H-03 | High | Confirmed (fix improved to avoid trigger feedback) |
| H-04 | High | Confirmed |
| H-05 | High | Confirmed (fix collides with H-01; improved) |
| H-06 | Medium | Corrected (scope expanded; fix improved) |
| H-07 | Medium | Confirmed |
| H-08 | Medium | Confirmed (fix improved) |
| H-09 | Medium | Confirmed (documented opt-in; fix improved) |
| H-10 | Low | Corrected (citation and invariant tolerance) |
| NEW-01 | — | New (Low) |
| NEW-02 | — | New (Low) |

Counts: 8 confirmed, 2 corrected, 0 invalidated, 2 new.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| H-01 | Critical | FIXED | FIX-HEAT-SPLIT: `HEAT_DOME_REQUIRED_HOT_DAYS` is now 5 (`events.ts:536`), `heatDomeTriggerBand` publishes it (`events.ts:548-559`), and flowering heat-kill is decoupled to per-crop rules; test `tests/unit/engine/enh-heat-thresholds.test.ts`. |
| H-02 | Critical | OPEN | Still no active-dome guard before push (`events.ts:792-797`); the id is per night (`events.ts:835`) and `activeHazardCount` keys `event:${event.id}` (`events.ts:1412-1426`), so overlapping domes inflate compounding. No register fix. |
| H-03 | High | OPEN | `tMaxUpliftC` still has only writers (`events.ts:63, 391, 858, 907`) and the tool readout (`registry/events.ts:153-155`); no weather or agronomy reader applies it. |
| H-04 | High | OPEN | `observe-views.ts:1700-1706` still resolves the pack as `state.climate?.enabledExtremePack ?? []`, while `events.ts:768-771` and `registry/events.ts:117-120` use the full fallback chain. |
| H-05 | High | FIXED | FIX-HEAT-SPLIT: the kill gate now uses `floweringHeatMinimumHotDays` per crop (`agronomy.ts:1810, 1920-1931`), not the dome-arming constant; `enh-heat-thresholds.test.ts` covers soybean surviving one hot day and corn's calibrated one-day minimum. Dome independence is now explicit by design (`agronomy.ts:1926-1928`). |
| H-06 | Medium | OPEN | `domeLossPerDay` is still `activeDome?.impactBandMidpoint` (`agronomy.ts:1585`), the fixed 0.075 midpoint; event severity/magnitude never reaches agronomy, and `livestockHeatMortality` still has no reader. |
| H-07 | Medium | OPEN | `registry/events.ts:121-124` still sets `triggered = dome !== undefined` with no active-window or year check. |
| H-08 | Medium | OPEN | `events.ts:776-782` still special-cases the dome to `extremeAnnualProbability('heat_dome')`, not scaled by `shockFrequencyMultiplier`. |
| H-09 | Medium | BY-DESIGN | Opt-in July gate is documented deliberate behaviour: `lat.md/weather.md:15` ("Live-hazard enforcement is opt-in"); the flag defaults off at `run-config.ts:318-320`. Residual: `get_extreme_outlook` does not disclose whether the gate is on. |
| H-10 | Low | OPEN | `events.json:170` is `0.1667` versus exact `1/6` from `calibrated-weather.ts:352, 436-444`; no invariant test, and the catalog value is unused for the dome (`events.ts:776-782`). |
| NEW-01 | Low | OPEN | `stagedEventNotices` still skips `heat_dome` (`events.ts:313`); the onset notice still carries no `enablingTool` except fire (`events.ts:1064-1076`). |
| NEW-02 | Low | OPEN | `registry/events.ts:108-155` still branches only `enabled`/`annualProbability`/`triggerBasis` on `eventId`; arming, streak, impact band and `triggered` remain heat-dome values for any requested id. |

Counts: 12 dispositioned - 2 fixed, 0 duplicate, 1 by-design, 0 deferred, 9 open, 0 needs-runtime.
<!-- closure-pass:end -->
