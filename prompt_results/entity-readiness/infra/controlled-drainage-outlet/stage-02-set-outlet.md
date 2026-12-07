# Stage 2 - Set outlet

**Verdict: Fully functional** (with an age-reset quirk, FD-03).

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Writes mode and day | `outletControl: mode`, `outletSetDay: state.clock.day` on the bound field - `src/farmbench/engine/water-operations.ts:655-673` (source-verified) |
| Unique field binding | `fields.map(... item.id === fieldId ...)` - `water-operations.ts:659-670` (source-verified) |
| No cash cost | `costCents: 0` - `water-operations.ts:672` (source-verified) |
| Idempotent mode | Setting `free` returns retention 0; setting `controlled` again **resets** `outletSetDay` to today - `water-operations.ts:665-666,712-715` (source-verified) |
| Persisted | Plain `FieldDrainage` fields survive ticks - `src/farmbench/engine/tile-drainage.ts:28-51` (source-verified) |
| Observation | `outletControl`, `outletSetDay`, `retentionPct` projected - `src/farmbench/tools/registry/infrastructure.ts:925-948`; `observe-views.ts:562-567` (source-verified) |

## Trace

Handler -> `setDrainageOutlet` -> writes `outletControl`/`outletSetDay` -> consumers
read `field.drainage`. Because `outletSetDay` is overwritten on every call,
re-issuing `controlled` lowers retention from up to 0.6 back to 0.35 (FD-03).
