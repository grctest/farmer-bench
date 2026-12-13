# Stage 4 - Settings and calibration

Verdict: **Partially functional** (source-verified). Finding GH-01 (Medium).

## Claim under test

The reel/header height and the combine's concave, fan, rotor and sieve settings must be inside their windows; out-of-window or too-fast settings must become measured bushels lost; a header on a non-combine must be rejected; settings must be observable; and an uncalibrated setting must not be settled as calibrated.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Window authority | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1778-1784): concave 4-20 mm, fan 600-1200 rpm, max ground speed 8 kph | source-verified |
| Order input validation | `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields` (56-165): aliases, numeric bounds, `COMBINE_SETTINGS_OUT_OF_BOUNDS` / `COMBINE_SETUP_OUT_OF_BOUNDS`; settings persisted on `WorkOrderEffectData` | source-verified |
| Persisted on combine | `configure_machine` accepts `combine` settings object and stamps `machine.combineSettings` (machinery-configure.ts 500-560); observable in `get_machinery_status` `combineSettings` (machinery.ts 727) | source-verified |
| Settlement | `src/farmbench/engine/harvest.ts#combineLossFromSettings` (355-413) prices concave/fan/speed/rotor/sieve and lodging; `src/farmbench/engine/machinery-system.ts#applyCombineLoss` (1521-1625) debits the lot quantity and value once (`hasCombineLossApplied` stamp) with a `COMBINE_SETTINGS_LOSS` notice; `src/farmbench/engine/crop-completion-harvest.ts` 820-870 applies the completion-side loss/dockage | source-verified |
| Non-combine refusal | `checkMachineConfigure` combine-mount gate (stage 2) | source-verified |
| Calibration honesty | `applyCombineLoss` subtracts the base rotor loss only when `calibrationOverdue('combine', ...)` is false; an overdue/uncalibrated combine keeps the full base loss | source-verified |

## GH-01 (Medium): setting windows are a module constant, not persisted configuration

`COMBINE_SETTING_WINDOWS` is a frozen literal. Both `combineRotorLossPct` (`machinery.ts` 1799-1830) and `combineLossFromSettings` (`harvest.ts` 355+) encode the same bands (with slightly different thresholds: 7 vs 8 kph for speed loss, 3 vs 4 mm for concave cracking). A machine model cannot publish its own window, and the two loss authorities can drift because they do not read one source.

Fix: persist a per-combine (or per-model) setting window in catalog/state and have both loss functions read it; add a parity assertion that `COMBINE_SETTING_WINDOWS` equals the persisted default. Positive regression: a wide-window combine configured at 21 mm concave takes no penalty. Negative: a narrow-window combine at 21 mm takes the documented penalty.

## Notes

- Caller geometry cannot override the header's 6.1 m / 8 kph in the capacity plan (stage 5).
- `combineSettingsInBounds` bounds (0-30 mm, 400-1500 rpm, 2-12 kph) are wider than the loss windows; that is intentional (a physically possible but penalized setting is accepted and priced).
