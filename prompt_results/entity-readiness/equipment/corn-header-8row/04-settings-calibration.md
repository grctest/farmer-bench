# 04 — Settings and calibration

## Scope

Snap-roll/head height and combine concave/fan windows inside published bounds;
`COMBINE_SETTING_WINDOWS` read from persisted configuration;
`combineLossFromSettings` / `applyCombineLoss` turn too-fast speed or an
out-of-window concave/fan into integer bushels lost; header on non-combine
rejected; settings observable and caller cannot forge a calibrated state.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Settings persisted | `configure_machine` | `src/farmbench/tools/registry/machinery-configure.ts` `combineSettings` block (concave/fan/speed/rotor/sieve with bounds) | source-verified; committed-artifact F-06 | Pass — validated against `COMBINE_BOUNDS` and stamped on `machine.combineSettings` |
| Settings per-order override | `harvest_field` | `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields` (`combineSettingsInBounds`) | source-verified | Pass — per-order effectData values; out-of-envelope refused `COMBINE_SETTINGS_OUT_OF_BOUNDS`/`COMBINE_SETUP_OUT_OF_BOUNDS` |
| Settings observable | `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (`combineSettings ?? null`) | source-verified; committed-artifact F-06 | Pass — per-machine `combineSettings` published |
| Settings reach lot quantity | settlement | `src/farmbench/engine/harvest.ts#combineLossFromSettings`; `crop-completion-harvest.ts` | source-verified | Pass — rotor loss reduces `harvestedQuantity`; cracked-grain dockage reduces value |
| Settings reach Night settlement | Night | `src/farmbench/engine/machinery-system.ts#applyCombineLoss` | source-verified | Pass — reads persisted `combineSettings` + `effectData`, applies integer kept quantity/value once via `combineLossApplied` |
| Windows authority | constants | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (4–20 mm, 600–1200 rpm, 8 kph) | source-verified | Partial — hardcoded, no catalog/run-config source (CH-04) |
| Window parity | two loss paths | `combineRotorLossPct` uses `COMBINE_SETTING_WINDOWS`; `combineLossFromSettings` uses local 3/20, 600/1200/1300, 7/10 | source-verified | **Finding CH-04** — 7.5 kph is inside the published 8 kph window yet `combineLossFromSettings` charges (7.5−7)*0.9 = 0.45% loss |
| Non-combine header rejected | `configure_machine` | `checkMachineConfigure` mount branch | source-verified; committed-artifact F-04 | Pass |
| Uncalibrated state | calibration | `calibrationOverdue('combine', ...)` adds base rotor loss; `calibrate_equipment` resets | source-verified | Pass — an overdue combine adds `COMBINE_ROTOR_LOSS_BASE_PCT`; cannot be cleared by a caller label |
| Schema parity | `configure_machine` provider schema | generated via `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts`) | source-verified (inspected via registry) | **Finding CH-03** — provider schema omits `cylinderConcaveMm`/`fanRpm`/`groundSpeedKph`/`rotorSpeedRpm`/`sieveOpeningMm`; validation accepts them, so only discoverability is affected |

## Trace

`configure_machine` writes validated combine settings onto the machine row;
`get_machinery_status` publishes them. `harvest_field` accepts per-order
overrides and refuses out-of-envelope values. At harvest completion
`combineLossFromSettings` converts concave/fan/speed/rotor/sieve (plus lodging)
into rotor-loss percent and cracked-grain dockage; `harvestToInventory` stamps
`combineLossApplied: true`. The Night `applyCombineLoss` pass repeats the same
settings logic for a lot created this tick only if `combineLossApplied` is
absent, so the loss applies once. An overdue combine calibration adds the base
loss until recalibrated.

The two thresholds sets diverge: the published `COMBINE_SETTING_WINDOWS` allows
8 kph / 4–20 mm / 600–1200 rpm, while the settlement helper penalises above
7 kph, below 3 mm and above 1200 rpm. A header run at 7.5 kph is inside the
advertised envelope but still settles a loss.

## Defects

- **CH-03 (Medium)** — `configure_machine` provider schema omits the
  combine-setting keys the handler reads.
- **CH-04 (Medium)** — hardcoded, diverging combine-setting windows.

## Runtime status

Not re-probed.
