# Stage 4 - Settings and calibration

Verdict: **Partially functional** (source-verified). Finding GH-01 (Medium).

## Claim under test

Snap-roll/head height, gathering chains and the combine's concave/fan must be inside published windows; out-of-window or too-fast settings must become measured bushels lost; a header on a non-combine must be refused; settings must be observable; an uncalibrated setting must not be treated as calibrated.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Window authority | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` 1778-1784: concave 4-20 mm, fan 600-1200 rpm, speed 8 kph | source-verified |
| Order validation | `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields` 56-165: aliases, bounds (0-30 mm, 400-1500 rpm, 2-12 kph), `COMBINE_SETTINGS_OUT_OF_BOUNDS` / `COMBINE_SETUP_OUT_OF_BOUNDS` | source-verified |
| Persisted settings | `configure_machine` stamps `machine.combineSettings` (machinery-configure.ts 500-560); published by `get_machinery_status` `combineSettings` (machinery.ts 727) | source-verified |
| Settlement | `harvest.ts#combineLossFromSettings` 355-413; `machinery-system.ts#applyCombineLoss` 1521-1625 (once-stamped lot debit); `crop-completion-harvest.ts` 820-870 | source-verified |
| Non-combine refusal | `checkMachineConfigure` mount gate (885, 956-968) | source-verified |
| Calibration honesty | `applyCombineLoss` subtracts base rotor loss only when `calibrationOverdue('combine', ...)` is false; an overdue combine keeps the full base loss | source-verified |

## GH-01 (Medium): fixed windows and no corn-header-specific settings

`COMBINE_SETTING_WINDOWS` is a frozen literal read by two loss authorities (`machinery.ts#combineRotorLossPct` 1799-1830 and `harvest.ts#combineLossFromSettings` 355-413) that duplicate thresholds (7 vs 8 kph, 3 vs 4 mm). In addition, the header has **no** snap-roll speed, deck-plate clearance, head height or gathering-chain setting at all - only the combine-level concave/fan/speed/rotor/sieve fields exist. So the "row spacing and settings that govern loss" part of the entity is only partially modelled.

Fix: persist a per-model setting window and read it in both loss functions; add published header-specific settings (snap-roll rpm, head height) to the configure schema and price them in `combineLossFromSettings`. Positive regression: a wide-window combine at 21 mm takes no penalty and a low snap-roll setting on down corn reduces loss. Negative: out-of-window settings still pay the documented penalty.

## Notes

- Settings are validated at both order creation and configuration; caller-supplied numbers are bounded rather than trusted.
- The physical bounds accepted by the tool (0-30 mm etc.) are intentionally wider than the loss windows; a possible but penalized setting is accepted and priced.
