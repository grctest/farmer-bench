# Stage 1 — Orientation

Before winter, the agent needs to see colony strength, feed stores, queen status, and mite load. The read surface is largely healthy: a real apiary tick publishes a compact colony view and the same state feeds alerts and a quality read tool. The gaps are that winter *risk* and the feed *reserve in kg* are not surfaced, and `get_bee_treatment_guard` is a pure echo of caller input rather than a state read.

## What works

- `get_apiary_quality` is registered as a real read (`src/farmbench/tools/registry/foundation.ts:95-100`, handler at `:574-581`) and `apiaryQuality()` returns `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`, `honeyWithdrawalActive`, `placement`, honey grade, buyer standing, and chain audit rows (`:382-427`). [[lat.md/tool-catalog#Observation and memory]]
- `buildObservation` publishes an `apiary` slice only when colonies exist: `ApiaryObservation` carries colony id, health, population, honey, mite, queen status, feed ETA, withdrawal, buyer standing, placement, and `inBloom` (`src/farmbench/engine/observe.ts:212-225`, built at `:749-763`, attached at `:1249`). [[lat.md/tools#Observations]]
- `apiaryAlerts(state)` is a real alert source in `buildObservation` (`src/farmbench/engine/observe.ts:959`): it warns on dead/low-health colonies, mite load >0.4, queenless status, a feed ETA below 56 ticks, and active treatment withdrawal (`src/farmbench/engine/bees.ts:513-592`). The mite and queen alerts name the enabling action `manage_bees action:treat` / `action:requeen` (`:556,564`).
- Colony state is genuinely simulated, not a static display: `createApiarySystem` mutates population, honey, mites, health, and queen status every tick and persists `syrupReserveKg`, `winterFeedDeficitKg`, `beeFeedTicksRemaining`, and `valueCents` (`src/farmbench/engine/bees.ts:595-1113`). [[lat.md/livestock#Apiary]]
- The generic `get_field_status` / `get_weather_forecast` surface is unchanged and usable: bloom placement can be checked against field crop stands through `bloomBonusForField` (`src/farmbench/engine/bees.ts:716-736`) and `apiaryBloomActive` (`:390-400`). [[lat.md/weather#Forecasts]]

## What is broken or missing for an AI agent

- **No winter-risk view.** `ApiaryObservation` and `apiaryQuality()` expose current stores and an ETA but no `syrupReserveKg`, `winterFeedDeficitKg`, days-to-winter, or calibrated winter-loss exposure. The only forward-looking signal is `feedEtaTicks` (`observe.ts:220,756`), which is a ration projection, not a risk forecast (see [stage 3](stage-3-feed-shortfall.md)).
- **`get_bee_treatment_guard` does not read state.** Its handler takes `input['supersOn']` from the caller and returns `{ condemns }` via `forcedTreatmentCondemnsLot` (`src/farmbench/tools/livestock/bees.ts:11-20`); it never inspects `state.apiary`. An agent cannot ask "is this colony's honey inside a withdrawal window?" through it (withdrawal is only visible in `get_apiary_quality` / observation).
- **No alert for an un-fed hive before the penalty.** The feed alert fires at `beeFeedTicksRemaining < 4*14` (`bees.ts:568-577`); a colony with zero honey and zero syrup has ETA 0, so the alert appears — but it never says how many kilograms to buy or which inventory lot to use, so the enabling tool is incomplete (`manage_bees action:feed` also needs `colony_id`, `lot_id`, and `quantity`).
- **No state-backed winter-loss signal.** Because `apiaryWinterSurvivors` is never called (see [stage 2](stage-2-winter-survival-curve.md)), there is nothing for an observation to publish as "expected spring survivors" — the agent cannot compare its prepared stores against a published risk target.

## How to fix

- Add `syrupReserveKg`, `winterFeedDeficitKg`, `daysToNectarSeason`, and `expectedSpringSurvivors` to `ApiaryObservation` (`observe.ts:212-225`) and populate them from the apiary tick and the wired winter-loss curve.
- Turn `get_bee_treatment_guard` into a state read: accept `colonyId`, look up `state.apiary`, and return the real `honeyWithdrawalUntilTick`, `miteLevel`, and condemns result from `forcedTreatmentCondemnsLot(supersOn)`; keep the pure helper for previews.
- Extend the feed alert (`bees.ts:568-577`) with the exact `manage_bees` arguments (`action:'feed'`, `colonyId`, `inventoryLotId`, recommended `quantityKg` = target − current reserve) and add a `get_input_orders`-style hint naming `order_input product:'sugar-syrup'` when no syrup lot exists.

## Evidence

Source-verified: `foundation.ts:95-100,382-427,574-581`; `observe.ts:212-225,749-763,959,1249`; `bees.ts:390-400,513-592,595-1113`; `tools/livestock/bees.ts:7-23`; `scenario.ts:82-111,429`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
