# Stage 3 - Tending

Verdict: **Fully functional**.

Goal: scouting, spraying, fertilising and irrigating change blight pressure, soil and nutrient state under label/REI/buffer gates, with work-window recovery.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Scout | `scout_field` with bounded noisy records (`scouting.ts`) | source-verified |
| Spray | `spray_field` -> `createSprayWorkOrder`; `checkApplicationLabel` (`application-constraints.ts`) with `CROP_PROTECTION_LABELS`, REI, buffer, wind; `harvestAllowed` gate | source-verified |
| Blight | `potatoBlightQuality` (`src/farmbench/engine/crop-quality.ts`) favours mild 10-30 C wet canopy, flowering weight 1, prior potato seasons up to +0.25 | source-verified |
| Fertilise | `fertilise_field` with max-rate ceiling; potato excess-N grade factor | source-verified |
| Irrigate | `irrigate_field` with water-rights/setback/burst gates | source-verified |
| Work window | `assessWorkWindow` refuses a closed spray window with `WORK_WINDOW_CLOSED` and an enabling tool | source-verified |
| Recovery | refusals are non-destructive; window reopens by `manage_work_windows` |

## Gate Results

All applicable gates pass: label truth is engine data, blight pressure is weather/state-derived, and a closed window is recoverable.

No findings at this stage.
