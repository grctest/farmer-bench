# 02 — Descriptive vs real: `get_value_of_information` vs the purchase tools

**Question.** Is `get_value_of_information` descriptive only, and are the real purchase tools the four in `infoEconomyToolEntries`?

**Stage verdict: PASS.** `get_value_of_information` is read-only (it never debits cash, NAV or changes sensor/subscription state), and the four real purchase tools (`buy_sensor`, `subscribe`, `scout_field_visit`, `run_strip_trial`) are the ones that debit cash and persist state.

## Source trace

| Symbol | File | What it does |
|---|---|---|
| `infoValueToolEntries` | `src/farmbench/tools/registry/info-value.ts` | Registers `get_value_of_information` (order 85.5) plus three alias entries `list_sensors`, `get_strip_trials`, `set_marketing_plan` (orders 96/99/100) spread from `infoEconomyToolEntries`. The `get_value_of_information` invoke only reads `readInfo(state)` and computes a portfolio summary; it returns `{ state, code: 'OK', data: ... }` with the *same* `state` reference. No `payCash`, `withInfo`, `addOwnerHours`, or ledger entry appears anywhere in the handler. |
| `infoEconomyToolEntries` | `src/farmbench/tools/registry/info-economy.ts` | Registers the real purchase tools at orders 79–83: `buy_sensor` (79), `get_sensors` (79.5), `subscribe` (80), `get_subscriptions` (80.5), `scout_field_visit` (81), `get_scouting_history` (81.5), `run_strip_trial` (82), `get_trial_results` (82.5). Each purchase invoke calls `payCash(...)` (which posts a ledger entry and debits `state.finance.cashCents`) and `withInfo(...)` (which writes `state.extendedSystems.infoNetwork`). |

**Live caller chain.**
- `infoValueToolEntries` → `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (assembled registry) → `availableToolsForState` → dispatcher `invokeTool` → `get_value_of_information` handler (`info-value.ts`).
- `infoEconomyToolEntries` → `TOOL_REGISTRY` → `availableToolsForState` → dispatcher `invokeTool` → `buy_sensor`/`subscribe`/`scout_field_visit`/`run_strip_trial` handlers in `info-economy.ts` (each calling `payCash`).
- `get_value_of_information` also calls `readInfo` from `src/farmbench/tools/registry/info-common.ts`, which is a pure read.

## Runtime evidence (seed 1, dispatcher)

Probe `probes/probe-01-orientation-exposures.seed1.ts` (output `probe-01-orientation-exposures.seed1.out`):

- `valueOfInformation`: `code: "OK"`, `cashBefore: 10000000`, `cashAfter: 10000000`, `navBefore: 22137700`, `navAfter: 22137700`, `mutatedCash: false`, `mutatedNav: false`, `sensorCountBefore: 0`, `sensorCountAfter: 0`.
- Its structured payload is genuinely descriptive: `summary` (counts only), `sensors`, `subscriptions`, `scouting`, `trialEstimates`, `forecastCalibration`, `pricing` (with per-row `enablingTool`).
- The purchase tools in the same probe produce real debits and state writes:
  - `buy_sensor` (`soil_moisture_probe`, field `F-001`): `code: OK`, `cashDelta: -24000`, `installedSensorsInInfo: 1`, `sensorsInState: 1`, `navDelta: 0` (cash converts to an at-cost sensor asset).
  - `subscribe` (`agronomy_service`): `code: OK`, `cashDelta: -42000`, `subscriptionRecords` length 1.
  - `scout_field_visit` (`F-001`, focus `nutrient`): `code: OK`, `cashDelta: -2500`, `recordPrecision: 0.778`, `historyCount: 1`.
  - `run_strip_trial` (`corn`, `corn_early_95rm` vs `corn_full_110rm`, 1 year, 2 reps): `code: OK`, `cashDelta: -8200`, `stripTrialsInInfo: 1`, `stripTrialsInState: 1`.

## Notes / smaller defects

- `infoValueToolEntries` also registers `list_sensors`, `get_strip_trials` and `set_marketing_plan` — aliases pointing at the same handlers as `get_sensors`, `get_trial_results` and `record_marketing_plan`. They are not additional purchase channels; they are surface duplication. (`probes/probe-06-catalog-and-duplicates.seed1.out` lists all three at orders 96/99/100.)
- The `pricing` block of `get_value_of_information` is complete for sensors, subscriptions and scouting, but `pricing.trials` is only populated from existing trial records and `pricing.forecast` has only `enablingTool` with no price (`probe-01` → `pricingTrialFirst: null`). It describes plans, not full pricing.
- No mutation path exists in the `get_value_of_information` handler; there is no hidden "buy on read" side effect to suspect.

## How to fix

- No functional blocker in this stage. Optionally remove the `list_sensors` / `get_strip_trials` / `set_marketing_plan` duplicates from `infoValueToolEntries` so the descriptive tool group only describes.
- Add the trial and forecast price rows to the `pricing` block (same recommendation as stage 01).
