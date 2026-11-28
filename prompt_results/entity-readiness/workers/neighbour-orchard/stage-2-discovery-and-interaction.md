# Stage 2 — Discovery and interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community` / `get_reputation` discovery | `src/farmbench/tools/registry/community.ts:289-368` | source-verified |
| `get_drift_risk` accepts `cropId` | `src/farmbench/tools/registry/community.ts:1629-1665` | source-verified |
| `trade_with_neighbour` interaction | `src/farmbench/tools/registry/community.ts:720-756` | source-verified |
| Interaction tools registered/provider-visible | `src/farmbench/tools/registry.ts:194,736-738` | source-verified |
| No crop-specific neighbour resolution in live tool | `neighboursForCrop` has no caller | source-verified |

## Complete trace

- Agent discovers neighbour records, distance/bearing/sensitive flags via `get_community`; spray planning uses generic `nearestSensitiveNeighbour` (`work-order-planning.ts:454`), not the orchard id by crop.
- Trade interaction is possible but unguarded by kind (NB-01); `neighboursForCrop` is unwired (OR-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Discovery — yes. Documented interaction via public tool — yes (generic). Crop-specific interaction — OR-01.

## Findings raised here

- NB-01 (Medium), OR-01 (Low).
