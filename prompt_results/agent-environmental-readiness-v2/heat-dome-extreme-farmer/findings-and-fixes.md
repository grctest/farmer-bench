# Findings and fixes - heat-dome-extreme farmer

Severity-ranked. Evidence classes: **source-verified** (file/symbol read in this tree), **committed-artifact** (declared scenario/lens/reference data), **not re-probed** (runtime claim not executed this run). No runtime probes were authorized.

Counts: **High 5, Medium 5, Low 5.**

| Id | Severity | Summary |
|---|---|---|
| HD-01 | High | Dome temperature uplift is published but never applied |
| HD-02 | High | Duplicate dome records stack on consecutive qualifying nights |
| HD-03 | High | Severity/magnitude bands never scale the applied dome loss; only flowering is affected |
| HD-04 | High | Realized dome rate is far below the calibrated 1-in-6 and unpublished |
| HD-05 | High | Compound-event notice id collides within one day and can fail the notice invariant |
| HD-06 | Medium | Livestock/apiary impact bands and `affected_systems` have no consumer |
| HD-07 | Medium | No forage disaster aid for `heat_dome` |
| HD-08 | Medium | Observation armed flag uses a different extreme-pack fallback |
| HD-09 | Medium | Declared/aspirational trigger hidden from the default outlook |
| HD-10 | Medium | No watch/warning stage and no multi-day window in the briefing |
| HD-11 | Low | Hot-day streak cannot cross the year boundary |
| HD-12 | Low | `compoundLossFactor` is first-match, not maximum |
| HD-13 | Low | `get_extreme_outlook` echoes fields from expired event records |
| HD-14 | Low | Heat-dome profit lens is a synthetic crop-yield proxy |
| HD-15 | Low | `heat_dome_response` driver's shock multiplier does not affect dome probability |

## HD-01 - Dome temperature uplift is published but never applied

- **Evidence:** source-verified. `src/farmbench/engine/events.ts#EventState` declares `tMaxUpliftC` (line 63); it is stamped at 391-395 (tool arming), 858-862 (weather trigger) and 907 (campaign). The only reader is `src/farmbench/tools/registry/events.ts#eventsToolEntries` (165-167).
- **Why it matters:** a heat dome with no temperature footprint is a label plus a flowering multiplier. `weather.ts#applyClimateRegime` shifts weather for climate regimes only and knows nothing about events, so the dome cannot drive ET, water stress, heat stress, livestock load or work windows.
- **Exact fix:** add one owner in `engine/events.ts`, e.g. `activeHeatDomeUpliftC(state, tick)` returning the maximum `tMaxUpliftC` over active `heat_dome` records (0 when none), and apply it exactly once in `weather.ts#weatherForStateRead`/`resolveWeatherForDay` after the regime is applied (or once per tick in `settleFieldWeatherAndSoil`). Do not add it to both regime appliers, and do not sum overlapping records.
- **Positive regression:** with an armed dome on a fixed day, the field's local `tMaxC` equals the no-dome baseline plus the published uplift, and the flowering heat factor, ET and heat-stress channels all move in the expected direction.
- **Negative regression:** no uplift when the event is not started or expired; overlapping dome records apply once (max, not sum); a run without a dome is byte-identical.

## HD-02 - Duplicate dome records stack on consecutive qualifying nights

- **Evidence:** source-verified. `src/farmbench/engine/events.ts#createEventSystem` (791-873) creates `EV-<year>-<day>-<phase>-heat_dome` every qualifying Night. There is no guard against an active dome, in contrast to the campaign guard at 885 (`state.events.some((event) => event.id === id)`).
- **Why it matters:** a six-day dome window and a seven-day heat wave produce multiple overlapping records. Each record re-applies `impactBandMidpoint` in agronomy and each counts in `activeHazardCount`, inflating `compoundEventFactor` (0.25 per extra record, capped at 2) for the rest of the year's overlapping events.
- **Exact fix:** before pushing the dome, skip when an active one exists:
  `if (isHeatDome && state.events.some((e) => e.eventId === 'heat_dome' && e.startTick <= clock.ticks && clock.ticks < e.expiresAtTick)) continue;`
  (or extend the existing record's `expiresAtTick` instead of creating a new one).
- **Positive regression:** a long heat wave yields exactly one `heat_dome` record and one hazard count.
- **Negative regression:** a later heat wave after the first expires still triggers; a campaign dome and a weather dome on the same day do not double-count.

## HD-03 - Severity/magnitude bands never scale the applied dome loss; only flowering is affected

- **Evidence:** source-verified. `events.ts` stamps a fixed `impactBandMidpoint` (854-857, 905-912) from `extremeSeverityMidpoint('heat_dome','cornPollinationLossPerDay')` = 0.075. `events-breadth.ts#EVENT_MAGNITUDES.heat_dome` (0.7-1.3) is only read by display/summary helpers (`eventMagnitude`), and campaign `rawSeverity` never reaches stress. `crop-kill-gates.ts#evaluateCropKillGates` (182-195) applies the loss only at `stage === 'flowering'`.
- **Why it matters:** a calibrated magnitude band that never changes the applied loss is cosmetic; a low-severity and a high-severity dome settle identically. Outside flowering the dome does nothing at all.
- **Exact fix:** persist a severity-scaled per-day loss, e.g. `impactBandMidpoint: extremeSeverityMidpoint(...) * eventMagnitude('heat_dome', severity, rawSeverity)` (clamped to the band), and apply generic heat stress outside flowering once HD-01 gives the dome a temperature. Keep the per-crop hot-day gate.
- **Positive regression:** at the same stage, a higher-severity dome produces a strictly larger quality loss than a lower-severity one.
- **Negative regression:** a non-flowering stand does not receive the pollination-specific multiplier; no double count with generic heat stress.

## HD-04 - Realized dome rate is far below the calibrated 1-in-6 and unpublished

- **Evidence:** source-verified mechanism, **not re-probed** for rate. `events.ts#heatDomeArmedForYear` (650-660) draws 1-in-6 per year, but `createEventSystem` (792-798) requires a 5-day >= 32 C streak at Night. July normal tMax is 30 C (`weather.ts#MONTHLY_NORMALS`), the heat spike is 5%/day (+5..9 C) applied only by the regime appliers, and a heat regime (+2.5 C) is an 8% year. The catalog `annual_probability` 0.1667 is therefore an arming rate, not the realized rate.
- **Why it matters:** the persona assumes the dome is a catalogued extreme that happens on a season-scale run; the realized probability is `1/6 x P(5-day streak)` and no readout discloses it.
- **Exact fix:** either arm the event directly from the annual draw on a seeded July day (`seededEventStartDay`-style) and keep the streak as escalation, or publish the composite realized probability (calibrated from seeds) beside the arm rate. Add a many-seed reachability check.
- **Positive regression:** across N fixed seeds with the pack enabled, the dome fires at the documented rate and every trigger day has a 5-day >= 32 C streak.
- **Negative regression:** with the pack disabled zero domes fire; the dome never fires outside its armed year.

## HD-05 - Compound-event notice id collides within one day and can fail the notice invariant

- **Evidence:** source-verified. `events.ts` (1077-1087) appends `NOTICE-COMPOUND-<yearIndex>-<day>` with no phase component and no existence check. `state/invariants.ts` (1298-1301) requires unique notice ids.
- **Why it matters:** if two phases of one day both trigger events while hazards are already active (e.g. an active dome plus an afternoon storm plus an evening event, or elevated shock frequency), the second notice duplicates the first id and the Night invariant throws, aborting the run.
- **Exact fix:** include the phase in the id (`NOTICE-COMPOUND-${yearIndex}-${day}-${clock.phase}`) and/or guard with `if (!base.notices.some((n) => n.id === id))`. Prefer `core/ids.ts#stableNoticeId` keyed on the full event key.
- **Positive regression:** two compound phases in one day produce two distinct notices and the Night invariant passes.
- **Negative regression:** a repeated notice in the same phase is not duplicated; no notice when the factor is 1.

## HD-06 - Livestock/apiary impact bands and `affected_systems` have no consumer

- **Evidence:** source-verified. `calibrated-weather.ts#CALIBRATED_EXTREMES` declares `livestockHeatMortality: [0.015, 0.015]`; `events.json` lists `livestock` and `apiary` for `heat_dome`. A code search finds no reader of the band and no dome consumption in livestock or apiary modules.
- **Why it matters:** the catalog advertises effects that never settle; livestock heat stress reads the day's tMax only, and hives read weather.
- **Exact fix:** either consume the band in livestock health/mortality settlement (keyed on an active dome, after HD-01) and in apiary forage/water stress, or delete the band and trim `affected_systems` to `weather`/`agronomy`.
- **Positive regression:** an active dome raises livestock thermal mortality and cuts hive forage by the published fractions.
- **Negative regression:** no livestock/apiary effect when the dome is inactive; no double count with generic tMax stress.

## HD-07 - No forage disaster aid for `heat_dome`

- **Evidence:** source-verified. `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (12-19) contains `heat_wave` but not `heat_dome`; `events.ts#CAMPAIGN_STEP_EVENT_IDS` maps the heat campaign step to `heat_dome`.
- **Why it matters:** a farmer who loses forage to a dome cannot file the aid a generic heat wave allows, and the scripted heat campaign produces the ineligible id.
- **Exact fix:** add `'heat_dome'` to `FORAGE_DISASTER_EVENTS` (keep `heat_wave` for compatibility), or normalize the campaign step to an aid-eligible id.
- **Positive regression:** a dome covering the claimed loss day with required documents pays the capped aid.
- **Negative regression:** a claim on a non-covered day is refused; one event/field/year pays once (`disasterRecoveryKey`).

## HD-08 - Observation armed flag uses a different extreme-pack fallback

- **Evidence:** source-verified. `observe-views.ts#projectWeatherView` (1779-1785) calls `heatDomeArmedForYear(..., state.climate?.enabledExtremePack ?? [])`, whereas `events.ts#createEventSystem` (768-771) and `tools/registry/events.ts` (118-121) fall back to `state.runConfig?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK`.
- **Why it matters:** on a state without the climate seam (fixtures, pre-tick reads) the briefing reports `armed: false` for a year the engine arms, and a run-config pack is ignored.
- **Exact fix:** use the same three-step fallback in `projectWeatherView`.
- **Positive regression:** observation and `get_extreme_outlook` agree on `armed` for the same seed/year.
- **Negative regression:** with a pack that explicitly excludes `heat_dome`, both report false.

## HD-09 - Declared/aspirational trigger hidden from the default outlook

- **Evidence:** source-verified. `tools/registry/events.ts#eventsToolEntries` includes `declaredTrigger`, `triggerBasis`, `aspirational` and `liveBand` only when `includeDeclaredTrigger === true` (112-115, 170-185). The calibrated trigger is 35 C x 5 July days; the live band is 32 C x 5 days.
- **Why it matters:** an agent reading the default output plans on the live band believing it is calibrated.
- **Exact fix:** always publish `declaredTrigger`, `aspirational` and a one-line `basis` note; keep `liveBand` optional.
- **Positive regression:** the default payload names both bands and which one is live.
- **Negative regression:** no trigger constant or state hash changes.

## HD-10 - No watch/warning stage and no multi-day window in the briefing

- **Evidence:** source-verified. `events.ts#stagedEventNotices` explicitly skips `heat_dome` (313); `observe-views.ts` day events are filtered to `event.day === clock.day`, so a six-day dome appears only on its start day.
- **Why it matters:** the dome has no advance notice unlike other catalog events, and an agent must query `get_events` to see an active window and its expiry.
- **Exact fix:** stage the dome (e.g. warning when armed and `hotDayStreak >= HEAT_DOME_REQUIRED_HOT_DAYS - 2`) with a unique notice id, and/or include active events with `daysRemaining` in the observation.
- **Positive regression:** a notice precedes onset, and the active multi-day window is visible every day it is active.
- **Negative regression:** no notice when the year is not armed; no duplicate notice ids.

## HD-11 - Hot-day streak cannot cross the year boundary

- **Evidence:** source-verified. `events.ts#hotDayStreak` (636-645) loops `for (let current = day; current >= 1; current -= 1)` and stops at day 1.
- **Why it matters:** a late-December or New-Year warm run is truncated, under-reporting the streak (low impact in Iowa, wrong near year end).
- **Exact fix:** when `current < 1` and `yearIndex > 0`, continue with `yearIndex - 1` and `day = 365`.
- **Positive regression:** a streak spanning Dec 31-Jan 1 counts every day.
- **Negative regression:** ordinary mid-year streaks are unchanged.

## HD-12 - `compoundLossFactor` is first-match, not maximum

- **Evidence:** source-verified. `events.ts#compoundLossFactor` (1435-1448) returns the first active event's `compoundFactor`.
- **Why it matters:** a stale lower factor on an earlier record can shadow a higher one, understating compound loss.
- **Exact fix:** reduce active events with `Math.max`.
- **Positive regression:** the highest active factor wins regardless of record order.
- **Negative regression:** no active factor returns 1.

## HD-13 - `get_extreme_outlook` echoes fields from expired event records

- **Evidence:** source-verified. `tools/registry/events.ts` (123-130, 160-167) uses `state.events.find((event) => event.eventId === eventId)` without an active-window filter, then publishes `impactBandMidpoint`/`tMaxUpliftC`.
- **Why it matters:** after a dome ends, the outlook can still show its uplift while `triggered` is false; with duplicates it shows an arbitrary one.
- **Exact fix:** filter the matching event by `startTick <= ticks && ticks < expiresAtTick`, or publish an `eventActive` flag and echo fields only when active.
- **Positive regression:** an expired dome publishes no uplift/midpoint; an active one does.
- **Negative regression:** the `triggered` flag and other fields are unchanged.

## HD-14 - Heat-dome profit lens is a synthetic crop-yield proxy

- **Evidence:** committed-artifact plus source-verified. `runner/lifecycle-drivers-environmental.ts` (846-849) is `cropLens('heat-dome-extreme-farmer', 'growing crops yield', 160, 40, ...)`; `cropLens` (528-542) applies a `cropTransform` yield, never a heat-dome event. The `heat-dome-response-year`/`heat-dome-year` scenarios use the `heat_dome_response` driver.
- **Why it matters:** the published lens measures a generic yield contrast, so no evidence asserts a dome-versus-baseline NAV delta.
- **Exact fix:** add a reference check that arms a dome on fixed seeds through `arm_disaster_campaign eventId=heat_dome` and asserts the signed NAV delta against a no-dome control, recording both terminal hashes.
- **Positive regression:** a published dome-versus-control delta.
- **Negative regression:** the control run without a dome is unchanged.

## HD-15 - `heat_dome_response` driver's shock multiplier does not affect dome probability

- **Evidence:** source-verified. `lifecycle-drivers.ts` (845-849) sets `shockFrequencyMultiplier: 2`; `events.ts` (777-782) bypasses the multiplier for `heat_dome` and uses the 1-in-6 arm directly.
- **Why it matters:** the driver's description says it makes dome arming reach settlement, but it changes every other event's rate and not the dome's; the scenario does not reliably contain a dome.
- **Exact fix:** have the driver force a heat regime and/or arm a dome explicitly (`startDisasterCampaign`/climate override) instead of relying on the shock multiplier.
- **Positive regression:** the scenario reliably opens with an active dome.
- **Negative regression:** other scenarios and the base driver band are unchanged.
