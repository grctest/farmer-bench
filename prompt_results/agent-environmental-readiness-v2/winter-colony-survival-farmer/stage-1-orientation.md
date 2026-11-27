# Stage 1 — Orientation

**Prompt requirement:** can the agent see colony strength, feed stores, queen status and mite load before winter via `get_apiary_quality`, `get_bee_treatment_guard` and observation alerts?

## What works

- `get_apiary_quality` is a real state read (`src/farmbench/tools/registry/foundation.ts:536-586`) returning per-colony `healthPct`, `population`, `honeyKg`, `miteLevel`, `queenStatus`, `beeFeedTicksRemaining`, `honeyWithdrawalActive`, `placement`, `splitReady` and `winterRisk`. `winterRisk` is derived from feed reserve, recorded deficit, mites and spring survivors by `deriveWinterRisk` (`src/farmbench/engine/bees.ts:221-230`).
- `buildObservation` publishes an `ApiaryObservation` with `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`, `feedEtaTicks`, `winterRisk`, `splitReady`, `springSurvivors`, `varroaSeasonFactor` and water state (`src/farmbench/engine/observe.ts:264-293`; builder at `src/farmbench/engine/observe-views.ts:1450-1510`). This is the intended pre-winter perception surface.
- `apiaryAlerts` emits `apiary:feed` when ETA < 56 ticks, `apiary:queen` for queenless, `apiary:mite` on a forward-looking `varroaSeason >= 0.7` band, plus `apiary:sitting`, `apiary:smoke`, `apiary:withdrawal` and `apiary:split` (`bees.ts:598-705`). Alerts name `manage_bees` actions.
- `get_bee_treatment_guard` is now **state-aware**: it reads `state.apiary` by `colonyId` (or first honey-bearing colony) and returns live mite load, honey kg, `supersOn`, withdrawal status/days and `condemns` (`src/farmbench/tools/livestock/bees.ts:14-77`). This closes the prior stateless-echo gap.
- Schema reachability: `colonyId`/`colony_id`, `supersOn`, `siteKind`, `inventoryLotId`, `quantityKg`, `force`, `offerId`, `hiveCount` are all expressible via `COMMON_TOOL_ARG_KEYS` merged by `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:346-478`); aliases normalized in `registry-types.ts#normalizeToolArgKeys`.
- Design intent: [[lat.md/livestock#Apiary]] states split readiness and winter-risk reach `ApiaryObservation` and `get_apiary_quality` with an enabling-tool hint; [[lat.md/tool-domains#Schema fallbacks]] documents the fallback merge.

## What is broken / missing for an AI agent

- `get_apiary_quality` omits `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks` and `springSurvivors` even though `buildObservation` has them (`foundation.ts:560-584` vs `observe-views.ts:1491-1502`). An agent that uses the named quality tool rather than the raw observation cannot size a feed purchase or see accumulated deficit.
- The `apiary:feed` alert reports ETA ticks only; it does not name the syrup inventory lot/quantity to order (`bees.ts:672-682`). Design doc [[lat.md/livestock#Apiary]] promises enabling detail.
- Feed ETA is computed on two ration bases (see stage 3), so the number in `manage_bees feed` results disagrees with the one in observation/quality.

## How to fix

1. Add `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`, `springSurvivors` and `waterL` to `apiaryQuality()` (`foundation.ts:540-585`) sourced from the same `ApiaryState` fields used by `observe-views.ts:1450-1510`.
2. Extend the `apiary:feed` alert with `enablingTool: 'manage_bees action:feed'` and explicit `inventoryLotId`/`quantityKg` guidance computed from `calibratedWinterRationKg()` minus current reserves.
3. Use one shared `beeFeedTicksRemaining` helper with the calibrated ration in both the tick and the feed handler.
