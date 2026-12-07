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

## H-04 [High] Observation reports `armed: false` while engine has the dome enabled

- **Where:** `src/farmbench/engine/observe-views.ts:1700-1706` uses
  `state.climate?.enabledExtremePack ?? []`; compare
  `registry/events.ts:117` and `events.ts:759`.
- **Evidence:** The engine falls back to `DEFAULT_ENABLED_EXTREME_PACK`, the
  observation falls back to an empty pack.
- **Impact:** The agent may believe the dome cannot fire when it can.
- **Fix:** Use the same `?? runConfig ?? DEFAULT_ENABLED_EXTREME_PACK` chain.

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

## H-06 [Medium] Impact band is a fixed midpoint; severity never reaches agronomy

- **Where:** `src/farmbench/engine/agronomy.ts:1570, 1811-1822`.
- **Evidence:** `domeLossPerDay = activeDome.impactBandMidpoint` (constant
  0.075); `EVENT_MAGNITUDES.heat_dome` (0.7–1.3) and the 0.05–0.1 severity band
  are unused here.
- **Impact:** Low and high severity domes are identical.
- **Fix:** Derive the per-day loss from `eventMagnitude('heat_dome', severity,
  rawSeverity)` scaled into the severity band.

## H-07 [Medium] `get_extreme_outlook.triggered` reports any historical dome

- **Where:** `src/farmbench/tools/registry/events.ts:121-124`.
- **Evidence:** `triggered = dome !== undefined`, regardless of `startTick`/
  `expiresAtTick` or year.
- **Impact:** A dome from a prior year or an expired window reads as triggered.
- **Fix:** Use `isEventActive(state.events, 'heat_dome', state.clock.ticks)`.

## H-08 [Medium] Dome probability ignores the shock-frequency multiplier

- **Where:** `src/farmbench/engine/events.ts:768-773`.
- **Evidence:** `heat_dome` uses `extremeAnnualProbability` directly; every other
  event is scaled by `shockFrequencyMultiplier`.
- **Impact:** Dome frequency does not respond to scenario shock settings,
  unlike all other hazards.
- **Fix:** Multiply the arm probability by `shockFrequencyMultiplier` or document
  the exemption.

## H-09 [Medium] Month restriction is opt-in and off by default

- **Where:** `src/farmbench/engine/events.ts:811-816`,
  `liveHazardTriggersEnabledFor`.
- **Evidence:** Without the flag, the dome can fire outside July.
- **Impact:** A warm spring day can trigger a "heat dome".
- **Fix:** Make the July band part of the trigger rather than an opt-in check.

## H-10 [Low] Claim/catalog probability duplication can drift

- **Where:** `src/farmbench/catalog/data/events/events.json` versus
  `calibrated-weather.ts:315`.
- **Evidence:** Two hand-maintained `1/6` values with no cross-check.
- **Fix:** Add an invariant test asserting they are equal.
