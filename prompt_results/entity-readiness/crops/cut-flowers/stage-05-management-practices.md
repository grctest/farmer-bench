# Stage 05 — Management practices: best and worst (`cut_flowers`)

## Stage question
Do interventions (planting, feeding, scouting, cutting) mutate persisted state, is blocked work recoverable, and is the flower cutter enforced as a crop-scoped machine rather than a generic combine/mower?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `harvest_field`, `spray_field`, `plant_crop`, `fertilize_field`, `scout_field` |
| Reachable | Pass | source-verified | normal domain/phase checks |
| Executed | Pass | source-verified | dispatcher → handlers |
| Effective | Pass | source-verified | interventions mutate stand/soil |
| Observable & recoverable | Pass | source-verified | cooling-required queues with stand intact; blocked harvest returns specific codes |
| Settled & durable | Pass | source-verified | state persists |
| Repeatable & economical | Partial | source-verified | per-cut repeat works; see stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Flower cutter is a real machine scoped to flower crops | `src/farmbench/catalog/data/equipment.json:749-767` (`capabilities:["harvest","cut_flowers"]`, `crop_scope:["cut_flowers","sunflower_flowers"]`) | committed-artifact | true |
| Flower harvest requires a bound flower-scoped cutter | `src/farmbench/engine/scheduler/machine-capability.ts:864-902` | source-verified | true |
| A grain header cannot cut flowers | `machine-capability.ts:869-884`; `src/farmbench/engine/application-constraints.ts:1478` (`flowerHarvestHeaderAllowed`) | source-verified | true |
| Blocked harvest is non-destructive (queued) | `crop-completion.ts:1446-1478` (`status:'queued'`, `COOLING_REQUIRED`, stand intact) | source-verified | true |
| Hand-cut crew is a real capacity input | `src/farmbench/engine/scheduler/capacity.ts:180-186`; `src/farmbench/engine/labor.ts:19-24,233-320` | source-verified | true |
| Crew requirement queues the order | `src/farmbench/tools/registry-work-order-harvest.ts:585-610` (`HAND_HARVEST_CREW_REQUIRED`) | source-verified | true |
| PPE gate | `labor.ts:252-258` (`cut_gloves` required) | source-verified | true |
| `cut_flowers` work-order operation is created by a tool | none found — only declared in `scheduler/work-orders.ts:93` and mapped in `scheduler/index.ts:258`; the live path is operation `harvest` | source-verified | gap (Low, CF-OP-01) |

## End-to-end trace
`harvest_field` → `createHarvestWorkOrder` (`registry-work-order-harvest.ts:235`) → flower readiness gate → machine/header scope checks (`machine-capability.ts:864`) → `maybeActivateCropWorkOrder` → scheduler binds operator (specialty `machine_operator` for operation `harvest`) → completion `applyFlowerHarvestCompletion` → `postFlowerCutLabour` → ledger.

## Source-verified specifics
- The machine seam is genuinely flower-scoped; a combine header is refused with `IMPLEMENT_INCOMPATIBLE`.
- The `flower_cutter` specialty (`labor.ts:13`) and `cut_flowers` operation are declared but no tool ever creates a `cut_flowers` operation, so the live cut binds under the generic `harvest`/`machine_operator` specialty. The crop-scope machine check still protects the loop.

## Gaps
- Dead `cut_flowers` operation/specialty vocabulary (CF-OP-01, Low): either wire a `cut_flowers` operation through completion or delete the unused vocabulary.
