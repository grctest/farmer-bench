# Stage 1 — Orientation: can the agent see mite load, season, and treatment windows?

This stage checks whether an AI agent can perceive the Varroa situation before acting: mite load, the warm brood-rearing season, active treatments, and withdrawal/harvest windows. The docs promise compact, state-backed views ([[lat.md/tools#Agent tools#Observations]], [[lat.md/tool-catalog#Tool catalog#Field and animals]]).

## What works

- `get_apiary_quality` is a registered foundation tool (`src/farmbench/tools/registry/foundation.ts:93-99`) whose handler calls `apiaryQuality(state, colonyId)` (`foundation.ts:574-580`). The projection at `foundation.ts:382-418` returns per colony `miteLevel`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`, `healthPct`, `population`, `honeyKg`, `queenStatus`, `beeFeedTicksRemaining`, `buyerStanding`, `honeyGrade`, and `placement`. Mite load and withdrawal are therefore visible on demand.
- The per-round `Observation.apiary` slice (`src/farmbench/engine/observe.ts:212-224,749-762`) carries the same essentials plus `inBloom: apiaryBloomActive(clock.day)` and `buyerStanding`. `buildObservation` folds in `apiaryAlerts()` (`observe.ts:959`).
- `apiaryAlerts` (`src/farmbench/engine/bees.ts:513-592`) emits `apiary:mite:<id>` when `miteLevel > 0.4` (`:552-557`), `apiary:health:<id>` below 50% health, `apiary:dead:<id>`, `apiary:queen:<id>`, `apiary:feed:<id>`, and `apiary:withdrawal:<id>` while `honeyWithdrawalUntilTick > clock.ticks` (`:579-589`). The alerts name `manage_bees action:treat` / `action:feed` / `action:requeen`. This is a real enabling signal, wired into the agent's prompt each round ([[lat.md/tools#Agent tools#Observations]]).
- `manage_bees action=inspect` (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, inspect branch) returns each colony's `condition` including `miteLevel`, `honeyKg`, `healthPct`, and `feedEtaTicks`. `manage_bees` itself is registered as an interactive-phase (`M/A/E`) tool in `src/farmbench/tools/livestock/apiary.ts:33-42`.

## What is broken or missing

- `get_bee_treatment_guard` is registered as the sole `beesToolEntries` entry (`src/farmbench/tools/livestock/bees.ts:7-23`, name at `:11`). Its entire body is `forcedTreatmentCondemnsLot(input['supersOn'] === true)` (`bees.ts(tool):18`) — a stateless echo of a caller-supplied boolean. It never reads `state.apiary`: no mite load, no colony health, no active treatment, no withdrawal clock. An agent asking "should I treat now?" gets only what it already asserted.
- Worse, `supersOn` does not exist in `src/farmbench/tools/input-schema-fallbacks.ts` (`ALL_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` / `COMMON_TOOL_ARG_KEYS` contain `colonyId`, `inventoryLotId`, `force`, but not `supersOn`). The generated schema has `additionalProperties: false` (`src/farmbench/tools/registry.ts#fallbackInputSchema:233-246`) and `validateToolArgs` rejects unknown keys (`src/farmbench/runner/tool-validation.ts#validateToolArgs`). A provider that sends `supersOn: true` is rejected at dispatch; one that omits it always receives `condemns: false`. The guard is effectively a constant.
- No tool surfaces a **Varroa season**: there is no growth rate, no predicted threshold-crossing day, no brood-rearing window keyed to mites, and no "treat now" deadline. `Observation.apiary.inBloom` comes from the honey bloom calendar (`apiaryBloomActive`), not from any mite/brood model; `nectar_season_start_day`/`end_day` (60/240 in `apiary.json`) exist only inside `createApiarySystem` (`bees.ts:595-641`) and are not published to the agent ([[lat.md/weather]] describes seasonal temperature inputs, but no tool connects them to mite timing).

## Fix pointer

See F-04 and F-05 in [findings-and-fixes.md](findings-and-fixes.md): make the guard read real apiary state and expose an explicit `supersOn` schema key; add a mite-trend/season projection to `Observation.apiary` and `get_apiary_quality` with an enabling tool.
