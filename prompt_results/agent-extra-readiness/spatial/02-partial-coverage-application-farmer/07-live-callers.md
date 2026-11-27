# Stage 7 — Live callers

Question: are the four deposit helpers reached from a tool-driven work order or only tests?

| Helper | Production caller chain | Status [source-verified] |
|---|---|---|
| `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523`) | tool `fertilise_field`/work order → `scheduler/index.ts:1000 applyZoneDECommit` → `crop-zone-commit.ts:547-557` → `writeZonePlots` → `zoneSoils` | **Live** (zone only; no grid bridge) |
| `applyManureToZones` (`:1001`) | `crop-zone-commit.ts:115`; `grazing.ts:523-631` only builds input | **Live** (one path) |
| `bufferMaskBlocked` (`:989`) | none | **Dead (F3)** |
| `sprayDamageForDeposit` (`:672`) | `crop-operations.ts:811`, internal `:741`; per-zone writes at `:808-823` → `crop-zone-commit.ts:487-513` | **Live** |
| `spreadPestZoneToZone` (`:1228`) | `crop-zone-commit.ts:848,857` ← zone completion ← scheduler ← tick | **Live** |
| `workedFraction` (`coverage.ts:92`) | `work-orders.ts:1014` sanity note; scalar cap input to the zone helpers | **Live** |
| `buildObservation` / `input-schema-fallbacks` | agent read/schema surface | **Live** but no per-cell worked mask or burn state (stage 1) |

## Cross-chain gap [source-verified]

Work-order chain ends at `field.zoneSoils`. Grid chain reads `layers.nitrogenKgHa/phosphorusKgHa/potassiumKgHa` (`grid-tick.ts:601-603`) written only at `layers.ts:109,150-152`. No production edge joins them, so "only the worked half gains nutrients and burns locally" is true at the zone level and false at the cell level.

## Fix

Bridge zone application deltas into grid rasters on zone commit (F1), call `bufferMaskBlocked` for setback masking (F3), and add a tool-driven integration test that asserts worked-cell N, headland N, burn factor and pest neighbour pressure after one half-field pass.
