# Verification

## Method

Static review of `src/farmbench/` and the named `lat.md/` docs. No shell
execution and no live model provider (operator constraint); the fixed-seed
365-day persona was reasoned about from the code paths.

## Sources checked

- Docs: `livestock.md` (Dairy and processing), `enterprise-economics.md`, `weather.md`, `tool-domains.md`, `tool-catalog.md`.
- Code: `dairy-operations.ts`, `livestock-tick.ts`, `livestock.ts`, `tools/registry/animal-care.ts`, `tools/registry/foundation.ts`, `observe-alerts.ts`, `observe.ts`, `observe-views.ts`.

## Reified checks behind the headline findings

- F-H1: `coolerFailure = isEventActive(state.events, 'cooler_failure', ...)` in `livestock.ts`; `service_cooler` writes only `herd.cooler` in `animal-care.ts`.
- F-H2: the `dumpedMilkLossCents` block is guarded by `tankDumpShareValue >= 1`; `productUnitsPerHead` receives `tankDumpShareValue` for production only.
- F-M1: every `bulkTankObservation` call passes a one-element array.
- F-M3: `get_herd_status` uses a boolean warm test rather than `dumpShare`.
- F-M4: `nextTankTempC` returns `Math.min(ambient, Math.max(TANK_TEMP_TARGET_C, ...))`.

## Not verified

- Realized profit difference between managed and unmanaged tanks over a fixed
  seed (needs a run, out of scope without shell/live execution).

## Enhancement pass

Static re-verification of every finding against current source; no run, test,
model provider or lat CLI was invoked (runtime not re-probed).

- F-H1 still holds: `livestock.ts:393-397` reads the event; `service_cooler`
  (`animal-care.ts:2049-2089`) writes only the cooler; `cool_tank`
  (`:2018-2047`) only resets temperature; the night-emergency path
  (`labor-system.ts:431-449`) does not clear the event either.
- F-H2 still holds: the loss block is guarded by `tankDumpShareValue >= 1`
  (`livestock-tick.ts:632-658`) and only new production is scaled
  (`livestock-tick-helpers.ts:526`).
- F-M1 corrected: `bulkTankObservation(welfareHerds)` at
  `registry-livestock-sales.ts:819` is a genuine multi-herd caller; the
  observation/status callers still pass `[herd]`. The original reified check
  "every `bulkTankObservation` call passes a one-element array" is no longer
  true.
- F-M2 still holds: event in the tick (`livestock.ts:393`) versus notice scan
  (`observe-alerts.ts:1704-1718`).
- F-M3 corrected: `get_dairy_status` now publishes `dumpShare`,
  `requiredCapacityCPerTick` and `holdsTarget` (`animal-care.ts:2281-2289`);
  `get_herd_status` remains binary (`foundation.ts:620-627`).
- F-M4 still holds: `Math.min(ambient, Math.max(TANK_TEMP_TARGET_C, ...))`
  (`dairy-operations.ts:241-245`).
- F-L1 invalidated: `milkSpoilageShare` is called at
  `registry-livestock-sales.ts:1148-1152`.
- F-L2 still holds: `ambientC: runWx.tMaxC` (`livestock-tick.ts:1529`).
- NEW-01: per-herd tick settlement (`livestock-tick.ts:1523-1533, 632-658`)
  versus the head-weighted sale gate (`registry-livestock-sales.ts:819-820,
  1121-1131`).

Read queries used (grep scoped to `src/farmbench`): `headWeightedTankTempC`,
`milkSpoilageShare`, `tankDumpShare`, `bulkTankObservation`, `coolerFailure`,
`cooler_failure`, `dumpedMilkLossCents`, `ambientC`, `welfareHerds`.

Evidence classes: all findings source-verified; no runtime-probed or historical
claims. The fixed-seed profit comparison remains unverified without a run.
