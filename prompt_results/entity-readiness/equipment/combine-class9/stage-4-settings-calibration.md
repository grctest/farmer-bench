# Stage 4 — Settings and calibration — Combine (class 9)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: concave 4–20 mm / fan 600–1200 rpm / speed ≤8 kph | `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1353` |
| source-verified: rotor loss +1/out-of-window, +1.5/kph over 8, cap 12% | `engine/machinery.ts#combineRotorLossPct:1374` |
| source-verified: cracked-grain dock capped at 4% | `engine/machinery.ts#crackedGrainDockPct:1403` |
| source-verified: 365-day interval and Night loss application | `engine/calibration.ts:82`; `engine/machinery-system.ts#applyCombineLoss:1205` |

## Trace

`COMBINE_SETTING_WINDOWS`, `combineRotorLossPct` and `crackedGrainDockPct` are consumed by `applyCombineLoss` at settlement, lowering graded bushels despite the higher capacity; a too-fast pass visibly reduces graded bushels. `calibrate_equipment` clears the base 2% rotor loss via the 365-day interval. These are live settlement reads. Evidence class: **source-verified**; no dispatcher probe.
