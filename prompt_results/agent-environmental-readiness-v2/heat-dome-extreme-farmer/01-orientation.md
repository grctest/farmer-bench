# Stage 1 - Orientation

Question: before impact, can an agent see the climate regime, the dome trigger bands, and the return interval?

## Tool surface an agent has

- `get_climate` (`tools/registry/advanced-systems.ts#advancedSystemsToolEntries`) returns the persisted regime, history, catalog definition and last update. It does **not** mention events or extremes.
- `get_extreme_outlook` (`tools/registry/events.ts#eventsToolEntries`, order 5.05) is the dome-specific read: `enabled`, `annualProbability`, `triggered`, `armedThisYear`, `triggerTempC` (32), `requiredHotDays` (5), `minDurationTicks` (20), `hotDayStreak`, `pollinationLossPerDayPct` (0.075) and, when a matching event record exists, `impactBandMidpoint`/`tMaxUpliftC`. `declaredTrigger`, `triggerBasis`, `aspirational` and `liveBand` appear only when `includeDeclaredTrigger: true`.
- `get_observation` publishes `weather.heatDome = { armed, hotDayStreak, triggerTempC, requiredHotDays }` (`observe-views.ts#projectWeatherView`, typed in `observe.ts#Observation`). It does not publish the return interval.
- `get_events` returns event records with a stage; `get_events_summary` adds stage/magnitude rows.

## What the agent can actually know

1. The regime is visible through `get_climate`; in a `heat` regime the catalog definition (+2.5 C nominal temperature delta, `catalog/data/climate/regimes.json`) is readable, which is the main honest hint that a dome year is more likely.
2. The arming state is visible: `armedThisYear` is a pure seeded read of `heatDomeArmedForYear`, so once the year is armed the agent can know it *before* the streak completes. The observation repeats it.
3. The live trigger is visible as a running `hotDayStreak` against 32 C x 5 days.
4. The calibrated return interval is visible only through `get_extreme_outlook` (`annualProbability: 0.1667`); it is absent from the observation.

## Gaps

- **Declared versus live trigger is hidden by default (HD-09).** The default outlook shows the live 32 C x 5-day band; the declared "above 35 C for at least 5 July days" trigger and its `aspirational` flag appear only with an opt-in argument. An agent can plan on 32 C believing it is the calibrated band.
- **No advance watch/warning for the dome (HD-10).** `stagedEventNotices` explicitly skips `heat_dome` (and theft), so unlike other catalog events the dome has no `EVENT_WATCH`/`EVENT_WARNING` notice before onset.
- **Multi-day active window is not in the briefing.** `DayEventObservation` is filtered to events whose `day === clock.day` (`observe-views.ts`), so a six-day dome appears in the day result only on its first day; an agent must call `get_events` to see the active window and expiry.
- **`tMaxUpliftC` is advertised as an impact but changes nothing (HD-01).** The outlook shows it when an event record exists, which suggests a physical heat effect that the engine never applies.
- **Stale event fields can be shown (HD-13).** `matchingEvent` is the first event with the id, active or expired, so `impactBandMidpoint`/`tMaxUpliftC` can be echoed from a finished dome while `triggered` is false.

## Stage verdict

Exposed: yes, on the read surface (observation + outlook + events). Reachable: yes. Functional: partially - the numbers the agent sees are not all the numbers the engine uses, and the calibrated band is hidden by default.
