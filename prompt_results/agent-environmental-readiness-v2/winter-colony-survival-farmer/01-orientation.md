# Stage 1 — Orientation

## Scope

Can an agent see **colony strength, feed stores, queen status and mite load** before winter, and does the observation surface point at an enabling action?

Tools examined: `get_apiary_quality`, `get_bee_treatment_guard`, and the observation alerts produced by `buildObservation`.

## Design intent

- `lat.md/livestock.md#Apiary` — site quality, winter risk, pollination and colony gates all reach `ApiaryObservation` and `get_apiary_quality`; `deriveWinterRisk` publishes a winter-risk band from feed reserve, recorded deficit, mites and survivors.
- `lat.md/livestock.md#Apiary#Shared apiary gates` — split readiness and its blockers must be published, not hidden.
- `lat.md/tool-catalog.md` — apiary read tools belong to the public tool surface; `lat.md/nutrient-herd-detail.md` — reserves are the shared feed/drinkability model.

## What is exposed (source-verified)

`src/farmbench/tools/registry/foundation.ts#get_apiary_quality` returns per-colony:

- `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`
- `beeFeedTicksRemaining`, `winterRisk`, `splitReady`, `splitBlockers`
- `forageIndex`, `forageDearthTicks`, `varroaSeasonFactor`, `miteDynamics`
- `honeyWithdrawalActive`, `storedGrade`, `storageLossPct`, `sitingHazardFactor`, `driftExposureFactor`

`src/farmbench/engine/observe.ts#ApiaryObservation` (built by `buildObservation` via `src/farmbench/engine/observe-views.ts`) additionally publishes:

- `hiveValueCents`, `feedEtaTicks`, `winterRisk`, `forageGates`
- `starvationTicks`, `syrupReserveKg`, `winterFeedDeficitKg`, `springSurvivors`
- `bloomCalendar`, `nectarWindow`, `driftGeometry`, `splitBlockers`

`src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard` reads live state rather than caller defaults: `miteLevel`, `healthPct`, `honeyKg`, `supersOn`, `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`, `honeySaleBlocked`, `lotHoldActive`, plus an `enablingTool`.

`src/farmbench/engine/bees.ts#apiaryAlerts` (wired into observation through `src/farmbench/engine/observe-views.ts`) emits actionable alerts with enabling tools:

- feed ETA below 56 ticks → `manage_bees action=feed`
- `queenStatus === 'queenless'` → `manage_bees action:requeen`
- mite load over the watch threshold → `manage_bees action:treat`
- forage dearth past grace → `manage_bees action=feed`
- dead colony, water stress, health < 50, withdrawal, smoke taint, hazardous siting, split ready

## Runtime probe (fixed seed `1`)

```text
get_apiary_quality -> OK
colonies[0] = {
  colonyId: "B-001", healthPct: 80, population: 20000,
  honeyKg: 0, miteLevel: 0.1, queenStatus: "queenright",
  beeFeedTicksRemaining: null, winterRisk: "medium",
  splitReady: false, splitBlockers: ["syrup reserve is below 5 kg"],
  varroaSeasonFactor: 0.081, forageIndex: 0.024
}
buildObservation.apiary[0] includes winterRisk, starvationTicks,
syrupReserveKg, winterFeedDeficitKg, springSurvivors, bloomCalendar
```

A newly established colony with zero stores correctly reads `winterRisk: "medium"` and a split blocker for low syrup.

## What works

- The agent can read every variable the overwintering model uses: population/health, honey and syrup reserve, feed ETA, deficit, mite load, queen status, winter risk.
- Alert hints name the exact registered tool and action that fixes the condition.
- `get_bee_treatment_guard` is state-derived (probe confirmed `supersOn` and `condemns` come from live honey load, not arguments).

## What is broken or missing

1. **Next queen checkpoint is not exposed (Medium).**
   The live failure schedule is hard-coded inside `createApiarySystem` as `const queenCheckpointDays = [30, 120, 240]` (`src/farmbench/engine/bees.ts`). Neither `ApiaryObservation` nor `get_apiary_quality` publishes the next checkpoint day or the per-checkpoint failure probability. An agent cannot pre-stock queens or time inspections around day 120/240, which are the pre-winter checkpoints.
   *Fix:* lift `[30, 120, 240]` into a shared exported constant in `src/farmbench/engine/bees.ts` (or `calibrated-livestock.ts`), compute `nextQueenCheckDay` against `state.clock.day`, and add it plus `queenFailureProbability` to `ApiaryObservation` and the `get_apiary_quality` projection.

2. **`deriveWinterRisk` ignores queen status (Medium).**
   `src/farmbench/engine/bees.ts#deriveWinterRisk` scores only `feedShort`, `mites` and `survivors`. Probe result for a fed, low-mite, **queenless** colony was `low`, even though `winterLossFraction` adds `+0.15` for `queenStatus === 'queenless'`. The orientation band therefore disagrees with the loss model.
   *Fix:* add `const queenless = entry.queenStatus === 'queenless';` as a risk term (or bump the score) in `deriveWinterRisk`, mirroring `winterLossFraction` in `calibrated-livestock.ts`.

3. **`get_apiary_quality` omits reserve fields that observation exposes (Low).**
   `syrupReserveKg`, `winterFeedDeficitKg` and `starvationTicks` exist in `ApiaryObservation` but are absent from the `get_apiary_quality` payload in `src/farmbench/tools/registry/foundation.ts`. The detailed read and the compact read disagree.
   *Fix:* add the three fields to the `get_apiary_quality` colony projection.

4. **Feed-ETA alert is computed with the winter daily ration all year (Low).**
   `apiaryAlerts` warns when `beeFeedTicksRemaining < 56` regardless of season. A summer colony harvested down to zero honey gets a "winter feed ETA is 0 ticks" alert for a condition that matters only after day 240.
   *Fix:* gate the alert with `!inNectarSeason(state.clock.day)` or rename/clarify the message as "reserve ETA".

## Stage verdict

**Works** for orientation on strength, stores, queen state and mite load; **incomplete** for pre-winter queen planning and for keeping the winter-risk band consistent with the live loss function.

## Evidence

- `source-verified`: `foundation.ts#get_apiary_quality`, `observe.ts#ApiaryObservation`, `bees.ts#apiaryAlerts`, `bees.ts#deriveWinterRisk`, `observation` wiring in `observe-views.ts`.
- `runtime-probed`: seed `1`, `get_apiary_quality` and `buildObservation` outputs above.
- `unit-test`: `tests/unit/engine/bees-w7-environmental.test.ts` (treatment guard reads colony state).
