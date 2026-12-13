# Stage 4: Settings, depth and calibration

Verdict: **Functional**. Deep depth and shank spacing are validated settings with
a live deep-compaction/rooting consequence, and the cultivator-depth gauge has a
real cost.

Trace: `start_work_order` deep args → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:797-830`) →
`MACHINE_PHYSICS_BOUNDS` (`src/farmbench/engine/state/foundation-seams.ts:155-164`)
→ `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1585`, deep branch `1903-1945`) →
`deepTillFuelUpliftPct` (`src/farmbench/engine/machinery-system.ts:972-995`) →
`soilGradingQualityFactor` (`src/farmbench/engine/soil-grading.ts:533-555`) →
harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts:700`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Depth and spacing validated | `registry-work-orders.ts:797-830` | 5–60 cm depth, 15–120 cm spacing; else `INVALID_TILL_SETTINGS` |
| Right depth reduces deep compaction | `crop-operations.ts:1925-1938` | `deepCompaction × (1 − 0.55 × deepReach × spacingFactor) + uplift × 0.15` | source-verified |
| Rooting depth improves | `crop-operations.ts:1938-1941` | `60 + deepRelief × 60`, capped 200 cm; persisted |
| Shallow/invalid pass does not claim full relief | `deepReach = clamp((depth−25)/20)` `1925-1931`; spacing factor `1931-1936` | Depth ≤25 cm gives zero deep relief | source-verified |
| Deep draft costs fuel | `deepTillFuelUpliftPct` `machinery-system.ts:972-995`, max 15%; consumed `998-1035` | Yes |
| Depth-gauge calibration seam live | `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` `src/farmbench/engine/calibration.ts:57-99`; overdue ×0.8 seedbed (`crop-operations.ts:124, 1849-1860`) + 3% fuel (`calibration.ts:368-378`); notice `machinery-system.ts:1379-1389` | Yes |
| Cannot label a pass "deep ripped" with no state change | depth is an engine setting; deep fields written only from settlement `crop-operations.ts:1966-2016` | Yes |

## Notes

- `TILL_SETTINGS_DEFAULTS` (30 cm / 30 cm) are the neutral basis; a legacy till order without deep args keeps surface-only relief.
