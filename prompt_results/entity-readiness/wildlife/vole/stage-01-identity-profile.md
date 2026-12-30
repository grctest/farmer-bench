# Stage 1 — Identity and profile

## Stage verdict

**Fully functional (source-verified).** The `vole` profile and every bound named by the prompt exist with the expected values and are exported through the catalogue/observation surface. No runtime probe was performed.

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Profile present | `WILDLIFE_PROFILES` in `src/farmbench/engine/wildlife.ts:32` defines `vole` with `name: 'Voles'`, `crops: ['alfalfa','corn','soybean','potato','sugar_beet']`, `peakDay: 30`, `spreadDays: 120`, `vulnerableFromDay: 0`, `vulnerableToDay: 365`, `damagePerAnimalDay: 0.05`. | source-verified |
| Species id order | `WILDLIFE_IDS = Object.keys(WILDLIFE_PROFILES)`; `vole` is the 4th stable id (index 3) used for seeded draws and observation noise. | source-verified |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`wildlife.ts:189`). | source-verified |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` (`wildlife.ts:192`). | source-verified |
| Control cap | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`wildlife.ts:174`), enforced in `installWildlifeControl` and asserted in `invariants-extra.ts` (`assert…` wildlife block). | source-verified |
| Observation cap | `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`wildlife.ts:177`), enforced in `recordWildlifeObservation` (rolling 30-day window) and invariants. | source-verified |
| Observation age | `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` (`wildlife.ts:182`), used by `freshWildlifeObservation`, `observedWildlifePressureStatus`, `wildlifeAlerts` and record pruning. | source-verified |
| Agent discovery | `buildObservation` top-level `wildlife` block (`observe.ts` ~:870) publishes the species profile array (including `economicThreshold`, `flockPhase`), the control catalogue, `maxControlsPerField`, `maxDamageShare`, `cropValueCentsPerAcre` and `enablingTool: 'install_wildlife_control'`. | source-verified |
| Controls for vole | `WILDLIFE_CONTROLS.rodent_control` (`wildlife.ts:131`) targets `['vole']` with `costCentsPerAcre: 1400`, `efficacy: 0.62`, `persistenceDays: 60`, `habituationPerDay: 0.002`. | source-verified |
| Identity guard | `isWildlifeId('vole') === true`; unknown keys rejected by `recordWildlifeObservation` (`UNKNOWN_PRODUCT`); unknown control ids rejected by the tool handler before `installWildlifeControl`. | source-verified |

## Source trace

`TOOL_REGISTRY` (`registry.ts:156` spreads `wildlifeToolEntries`) → `get_wildlife_status`/`buildObservation` return the profile constants; `WILDLIFE_PROFILES.vole` feeds `wildlifePressure` and `wildlifeFieldFactor` through `WILDLIFE_IDS`. There is exactly one registration of each `scout_wildlife` / `install_wildlife_control` / `get_wildlife_status` (registry search shows one occurrence each) and no shadow/placeholder entry.

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — profile/controls exported and published in the observation catalogue. |
| Reachable | Pass — constants are internal; retrieval needs no hidden state. |
| Executed | N/A (data stage). |
| Effective | Pass — constants are the ones consumed by the damage, threshold and control paths. |
| Observable | Pass — species, threshold, flock phase and caps are published in `buildObservation`. |
| Settled / durable | N/A. |
| Repeatable / economical | N/A at this stage. |

## Notes

- `wildlifeFlockPhase` (`wildlife.ts`) uses the same `peakDay`/`spreadDays` band with a 15% "peak" window; for `vole` on day 30 `wildlifeFlockPhase` returns `'peak'`, and days ≥150 return `'absent'` because `distance > spreadDays`.
- The prompt's "active days 0–365" is correct as `vulnerableFromDay/vulnerableToDay`, but the seasonal pressure band (`spreadDays: 120` around `peakDay: 30`) actually zeroes vole pressure from day 150 onward — see Stage 2.
