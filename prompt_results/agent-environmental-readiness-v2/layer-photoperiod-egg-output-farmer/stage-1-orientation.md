# Stage 1 — Orientation

**Verdict: Partial — light and multiplier are published, but the displayed multiplier omits the age factor the night tick uses.**

## Design intent

`lat.md/livestock.md#Poultry lifecycle and hatchery` covers layers and lighting; `lat.md/livestock-systems.md#Nutrition and growth` covers feed/production; `lat.md/crops.md#Crop development` covers seasonal day length.

## What works

- [source-verified] `manage_poultry action=status` publishes `photoperiodHours`, `shellQualityPct` and `layMultiplier` per batch plus herd `moltCount` and the `poultryAlerts` ids (`tools/registry/poultry.ts:228-254`).
- [source-verified] `poultryAlerts` explicitly reports a molt in progress, low shell quality and sub-stimulatory light with enabling tool `manage_poultry` (`poultry.ts:660-684`).
- [source-verified] `STIMULATORY_LIGHT_HOURS = 14` is published (`poultry.ts:35`).

## What is broken or missing for the agent

- [source-verified] The status row calls `layerLayMultiplier(batch)` with **no clock** (`tools/registry/poultry.ts:249`), so `layerAgeFactor` defaults to 1 (`poultry.ts:454-472`), while the nightly path calls `layerProductionFactor(herd, clock)` (`livestock-tick-helpers.ts:353`). The displayed multiplier can exceed the settled one for young/old flocks (L-01).
- [source-verified] Molt is reported only through `moltCount`/alert text, not as a per-batch `molting: true`/recovery-days field (L-01, low).

## How to fix

- Pass `state.clock` into the status mapping's `layerLayMultiplier(batch, state.clock)` and add `molting`/`moltRecoveryDays` fields to each batch row (L-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Flock readout shows light/multiplier/molt but omits the clock/age factor (Medium). Open lens-level caveats: Medium Status omits the clock/age factor (see findings-and-fixes.md).
