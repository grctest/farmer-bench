# 1. Orientation

Scope: `get_field_status`, `get_climate`, event reads — does the agent see the
climate regime, the dome trigger bands, and its return interval?

## What works

- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  order 5.05, phase `*`, read-only) is callable with no arguments and returns the
  live dome band from the engine:
  `eventId: "heat_dome"`, `enabled: true`, `annualProbability: 0.16666…`,
  `armedThisYear`, `triggerTempC: 32`, `requiredHotDays: 5`,
  `minDurationTicks: 20`, `hotDayStreak`, `pollinationLossPerDayPct: 0.075`.
  Verified with a seeded dispatcher call on seed 1 (`runtime-probed`).
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation` →
  `observe-views.ts#projectWeatherView`) publishes
  `weather.heatDome = { armed, hotDayStreak, triggerTempC, requiredHotDays }`
  and `climate.enabledExtremePack` (the full extreme pack incl. `heat_dome`).
  Verified: on seed 3 (an armed seed) `weather.heatDome.armed === true`.
- `get_events` (raw list + `action: summary` staged breadth) exposes the event
  record including `impactBandMidpoint` and `tMaxUpliftC` once armed or active.
  Verified on a dispatched `arm_disaster_campaign` probe.
- `get_climate` (`src/farmbench/tools/registry/advanced-systems.ts`, order 114)
  returns the persisted regime, bounded history, and the matching catalog
  definition. Verified after the first climate tick.

## What is broken or missing for an AI agent

1. **The declared trigger band and basis are unreachable.**
   `get_extreme_outlook` reads `includeDeclaredTrigger` and `eventId` from its
   arguments, but the generated provider schema and dispatch validation for the
   tool expose only generic read filters
   (`days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`). The
   fallback table in `src/farmbench/tools/input-schema-fallbacks.json` records
   `"get_extreme_outlook": ["action","fieldId","field_id"]`.
   A dispatched call with `{ includeDeclaredTrigger: true }` or
   `{ eventId: "heat_dome" }` fails with
   `VALIDATION_ERROR: must NOT have additional properties` (`runtime-probed`).
   Consequence: `declaredTrigger` ("above 35 C for at least 5 July days"),
   `triggerBasis`, `aspirational`, and `liveBand` are never published. The agent
   sees the live 32 °C × 5-day band but cannot tell it is provisional/aspirational
   or reconcile it with the documentation.
2. **`get_climate` does not publish the extreme pack or any extreme/return
   interval.** `climate.enabledExtremePack` is only on `get_observation`, so the
   "regime" read alone does not tell the agent which extremes are live. Before
   the first climate tick `get_climate` returns `regime: null` (the starting
   state has the pack but no regime).
3. **No dome dates or forward look.** `armedThisYear` is a boolean; `hotDayStreak`
   is a backward-looking count. Nothing tells the agent whether a dome is likely
   to land in the July flowering window, so "stage planting to avoid the window"
   has no dates to plan against.
4. **`get_field_status` carries no weather / dome context at all** — it returns
   field stand state (including `floweringHotDays`, `predictedFloweringDay`) but
   no dome arming or active-state flag. The agent has to combine
   `get_field_status` + `get_observation` + `get_extreme_outlook` manually; that
   is workable but the dome is not surfaced on the field card an agent reads
   first.

## Evidence

- Runtime: dispatcher calls on seed 1 and seed 3 for `get_extreme_outlook`,
  `get_observation`, `get_climate`, `get_field_status`, `get_events`; schema
  export and rejection of `includeDeclaredTrigger` / `eventId`.
- Source: `src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  `src/farmbench/engine/observe-views.ts#projectWeatherView`,
  `src/farmbench/tools/registry/advanced-systems.ts` (`get_climate`),
  `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.
- Docs: `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-catalog.md`.

## Stage verdict

**Partial.** The armed/streak band and return-interval probability are readable;
the declared trigger, extreme-pack on `get_climate`, and any forward planning
signal are not.
