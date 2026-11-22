# Stage 6 — Alerts

Warnings must precede losses. **They partly do:** `waterOpsAlerts` is wired into `buildObservation` and emits a freezing-stock-water warning whenever the last three trough checks contain a non-clear check, and `get_herd_status` emits reserve alerts. But the warning is generated only from a check the agent manually bought, has no `enablingTool`, is capped to a three-record window, and no alert forecasts a freeze before it arrives.

## What works

- `waterOpsAlerts` (`src/farmbench/engine/water-operations.ts:408-444`) emits a high-severity alert for due frost arms (`:421-432`) and a medium `Stock water freezing on <herd>` alert for the last three trough checks whose `clear` is false (`:433-441`). It is imported and spread into `buildObservation`'s sorted `allAlerts` (`src/farmbench/engine/observe.ts:154,963`), so the warning appears in `get_observation`. [[lat.md/tools#Observations]]
- Because `checkStockWater` is callable in M/A/E (`src/farmbench/tools/registry/water-operations.ts:30,58-72`) and `waterFreezeFraction` is evaluated from `dailyWeather` for the current day (`water-operations.ts:260-262`), a morning check on a freeze day produces the alert *before* that night's sufficiency/mortality fold.
- `get_herd_status` adds `RESERVE_ALERT` entries from `reserveQualityReport.alerts` with `enablingTool: 'manage_livestock'` (`src/farmbench/tools/registry/foundation.ts:248,288-290`), including `water frozen` and `water under one day` (`src/farmbench/engine/livestock-reserves.ts:323-331`).
- The nightly water-ops resolution itself is wired on owner-only farms: `runNightDomainPasses` calls `advanceWaterOpsNight` (`src/farmbench/engine/labor-system.ts:53,537,555`), which resolves frost arms and posts notices (`water-operations.ts:168-213`). That path is real, though it settles crop frost protection rather than stock water.

## What is broken or missing for an AI agent

- **Warnings require a paid tool call.** No `waterOpsAlerts` entry exists unless `checkStockWater` was invoked; `buildObservation` has no forecast-based freeze alert (`observe.ts:930-969`) and `waterFreezeFraction` is never projected from `forecastWeather` (`src/farmbench/engine/weather.ts#forecastWeather`).
- **Three-record window.** `waterOpsAlerts` scans `ops.troughChecks.slice(-3)` (`water-operations.ts:433`) and `checkStockWater` stores only the last 24 (`water-operations.ts:275`), while `manage_water_ops status` returns the last three (`registry/water-operations.ts:143`). A freeze trend across a 365-day season cannot be reconstructed; there is no cumulative `frozenDays` counter.
- **No enabling tool on the freezing alert.** The trough alert's data has `id`, `kind`, `message`, `severity` only (`water-operations.ts:434-440`), unlike work-order alerts that name `activate_work_order`. An agent told "stock water is freezing" is not told which action fixes it, and the generic `RESERVE_ALERT` → `manage_livestock` (`foundation.ts:288-290`) omits `mode=thaw`.
- **Severity never escalates to mortality risk.** The helper exports `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:188-263`) and graded thirst tiers (`:375-382`), but no alert uses them to say "one more frozen night will cost N head." The agent cannot triage which herd to heat first.
- **Notice-only heater feedback.** After `installTroughHeater`, `checkStockWater` records `heated: true` and the alert clears (`water-operations.ts:261-269,433-441`) even though the tick still freezes the herd's water (see [stage 4](stage-4-heated-troughs.md)); the alert falsely reassures the agent.

## How to fix

- Add a `freezeForecastAlerts()` source to `buildObservation` (`observe.ts:930-969`) using next-day `tMinC` and `waterFreezeFraction`, with `enablingTool: 'manage_livestock'` (`mode=thaw`) and a projected frozen share per herd.
- Add `enablingTool`, `herdId`, `frozenFraction` and `projectedHeadLoss` to each `waterOpsAlerts` entry (`water-operations.ts:433-441`), computed from the graded `dailyMortality`/thirst-tier helpers.
- Track a bounded per-herd `frozenDays` counter in `WaterOpsState` (`water-operations.ts:52-56`) and surface it in status and observation so repeated freezes escalate severity; validate the cap in `invariants-extra.ts:905-910`.
- Make the alert read the effective heater flag shared with the tick (F-01/F-04) so it cannot clear while the herd is still freezing.

## Evidence

Source-verified: `water-operations.ts:52-56,168-213,260-269,275,408-444`; `observe.ts:154,930-969`; `registry/water-operations.ts:30,58-72,136-163`; `foundation.ts:248,288-290`; `livestock-reserves.ts:188-263,323-331,375-382`; `labor-system.ts:53,537,555`; `invariants-extra.ts:905-910`. Runtime probe unavailable (environment EIO), see folder README.
