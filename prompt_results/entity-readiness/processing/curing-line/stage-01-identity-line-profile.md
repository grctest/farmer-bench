# Stage 1 - Identity and line profile

The `curing` profile is present in `PROCESSING_LINES` with the claimed figures, and `get_value_added_status` publishes the profile table.

## Evidence matrix

| Gate | Tool/action | Symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `build_processing_line` | `PROCESSING_LINES.curing` | `src/farmbench/engine/value-added-processing.ts:128-151` | Pass |
| Exposed | `build_processing_line` | tool entry | `src/farmbench/tools/registry/value-added-processing.ts:74-95` | Pass |
| Bounded | line cap | `MAX_PROCESSING_LINES = 6` | `value-added-processing.ts:288` | Pass |
| Observable | `get_value_added_status` | `profiles: PROCESSING_LINES` | `tools/registry/value-added-processing.ts:161-167` | Pass |

## Trace

- Profile (source-verified): capital `6_800_000`, capacity `90` kg/day, `yieldRatio 0.72`, `shelfLifeDays 90`, `salePriceCentsPerKg 3_000`, `grade: 'cured'`, `inputProductId: 'meat'` with meat aliases (`value-added-processing.ts:128-151`).
- One registry entry for `build_processing_line`; no duplicate registration found (`tools/registry/value-added-processing.ts:74-95`).
- `get_value_added_status` returns `profiles: PROCESSING_LINES`, so the profile is provider-visible from state (`tools/registry/value-added-processing.ts:161-167`).

## Verdict

Fully functional for identity/profile exposure. Figures match the prompt premise exactly.
