# Stage 3 - Trigger

Question: when the multi-day trigger band is met, does an event actually arm and fire across consecutive days?

## Trigger path (source)

In `events.ts#createEventSystem`, for the `heat_dome` catalog definition:

1. `annualProbability = extremeAnnualProbability('heat_dome')` (1/6).
2. `triggeredNow = clock.phase === 'night' && heatDomeArmedForYear(seed, clock.yearIndex, enabledExtremePack) && hotDayStreak(seed, state.climate, clock.yearIndex, clock.day) >= HEAT_DOME_REQUIRED_HOT_DAYS` (5).
3. If `liveHazardTriggersEnabledFor(state.runConfig)` is true, a dome outside `HEAT_DOME_LIVE_MONTHS` ([7]) is refused. The flag defaults off, so in a default run a 5-day 32 C streak in any month fires.
4. The event is appended with `id: EV-<year>-<day>-<phase>-heat_dome`, `startTick = clock.ticks`, `expiresAtTick = startTick + max(HEAT_DOME_MIN_DURATION_TICKS (20), duration_ticks (24)) = +24` ticks (six days), `impactBandMidpoint = 0.075` and `tMaxUpliftC = 9` (high severity).

`hotDayStreak` (`events.ts`) walks backwards from the current day using `weatherForRunDay` (regime-aware through `weatherForStateRead`) and counts consecutive days with `tMaxC >= max(30, 32) = 32`.

## Is the multi-day band reachable?

[Not re-probed] Mechanically yes, practically marginal:

- July `MONTHLY_NORMALS` tMax is 30 C (`weather.ts`). `dailyWeather` adds a 5-day persistent innovation offset (`persistentTemperatureOffset`, each innovation `(u-0.5)*4`, AR weight 0.65) plus `(u1-0.5)*2` noise. Reaching 32 C needs roughly +2 C from persistence plus noise, and five consecutive such days needs a sustained warm persistence run.
- `heatSpikeUpliftC` (+5..9 C at 5%/day, months 6-8) is applied by the regime appliers, not by `dailyWeather`, and it is drawn per day, so it can bridge single days but not reliably a five-day run.
- A `heat` regime year (+2.5 C) makes the streak substantially more likely, but heat regimes are 8% of years.
- The 1-in-6 arm multiplies on top. The realized rate is low and unmeasured.

The prompt's caveat "the dome still cannot fire from weather on the audit seeds" is consistent with this mechanism but was not re-probed.

## Firing across consecutive days

The event lasts 24 ticks, but there is **no active-dome guard** (HD-02). On every Night of a longer heat wave that satisfies arm+streak, a new event id is appended, so a 7-day streak produces several overlapping domes. That is not "one multi-day event"; it is stacked records that each re-apply the flowering loss and each count in `activeHazardCount`.

The streak reader also stops at day 1 and never continues into the previous year (HD-11), so a streak spanning New Year is truncated.

## Public arming path

`arm_disaster_campaign` with `eventId: heat_dome` (phase M/A/E) calls `events.ts#armCatalogEvent` for a future day `1..365`, creating `EV-<year>-armed-heat_dome-<day>` at the morning tick with the same impact fields and a 24-tick window. This path is deterministic and does not require the weather streak, so a dome is always reachable by explicit tool call even when the weather trigger is not. It is a player action, not a simulation draw.

## Stage verdict

Trigger: exposed and implemented (arm + streak + Night creation), but the realized firing rate is unmeasured/marginal, duplicates stack, and there is no advance watch/warning stage (HD-10).
