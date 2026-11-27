# Stage 2 — Site and soil: best and worst ground

**Gate result:** Exposed ✓ (generic soil tools) · Reachable ✗ · Executed ✗ (for flowers) · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-01, CF-10, CF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Soil` and `lat.md/land-water.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| pH sufficiency, trafficability and trafficability reason are live soil reads | `engine/soil.ts#phQualityFactor:690`, `#isTrafficable:630`, `#soilTrafficabilityReason:462` | source-verified | Exposed ✓ |
| Soil class ceiling, compaction uplift and stone damage are live on the generic crop path | `engine/soil-grading.ts#soilClassYieldMultiplier:79`, `#compactionUplift`, `#stoneDamageProbability`; `lat.md/enterprise-economics.md:41` | source-verified | Effective (generic) |
| Nitrogen mineralization/denitrification/mass balance are live soil physics | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `lat.md/crops.md:11` | source-verified | Effective (generic) |
| Rotation penalty is graded through `refinedRotationQualityFactor`; `rotationPathogenPressure` exists | `engine/crop-quality.ts#refinedRotationQualityFactor:571`, `#rotationPathogenPressure:1220` | source-verified | Effective (generic) |
| `get_field_status` exposes soil, water and stand stage but no flower-specific preference readout | `observability.ts#getFieldStatus:399`; `observe-views.ts#projectFieldBlocks:1589` | source-verified | Observable ✗ |
| No `cut_flowers` soil class, pH band, drainage preference or rotation interval is catalogued | `catalog/data/crops/` (15 files); `catalog/schemas.ts#CROP_IDS:43-59` | source-verified | Reachable ✗ (CF-01) |
| Frost-pocket/hail-swath avoidance for a flowering block has no persisted state | grep for `frostPocket`/`hailSwath` in `engine/**` shows no flower binding | source-verified | Effective ✗ (CF-11) |

## Full trace

- **Public tool / action + schema.** `get_field_status` (`observe`, `*`, `field_ids[]`/`cursor`/`limit`/`include_zones`) at `tools/registry/observability.ts:399`; `plant_field`/`harvest_field` work-order tools in `tools/registry/field-work.ts` and `tools/registry-work-order-harvest.ts` (generic). No flower-specific site tool exists.
- **Registration / availability predicate.** `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#availableToolsForState:714`, `#providerVisibleTools:736`. Generic tools are available; their crop argument must still pass `CropIdSchema`, which rejects `cut_flowers`.
- **Handler.** `getFieldStatus.invoke` delegates to `engine/observe-views.ts#projectFieldBlocks:1589`, projecting soil and stand state. Work-order handlers perform machine/crew binding and trafficability checks through `engine/application-constraints.ts` and `engine/soil.ts`.
- **Engine mutation.** Planting completion mutates `field.soil` and `field.cropStand` through `crop-completion.ts#applyCropWorkOrderCompletion:2394`; no flower branch exists, so no flower stand is ever created.
- **Scheduler / Night caller.** `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43`; `agronomy.ts#createAgronomySystem:775` runs the per-tick soil/GDD pass for existing stands only.
- **Persisted state and invariants.** `FarmState.fields[].soil`, `.compaction`, `.cropStand`, `.fieldHistory`; checked by `assertStateInvariants:102`. No flower values to persist.
- **Observation / alert.** Soil class/pH/trafficability are visible for existing fields; the flower-specific "best ground" (deep, well-drained, friable, trafficable, pH-correct) is not published anywhere and cannot be because the crop row is absent.
- **Ledger / NAV settlement.** Soil amendments and lime post through their own tools; no flower site decision reaches a ledger.
- **Exact symbols.** `soil.ts:462,630,690`; `soil-grading.ts:79`; `crop-quality.ts:571,1220`; `observe-views.ts:1589`; `observability.ts:399`; `crop-completion.ts:2394`.

## Defects

CF-01 (Critical) blocks a flower crop from being planted on any ground. CF-10 (Medium) leaves site suitability unobservable. CF-11 (Medium) leaves frost/hail/bloom-damage site risks unmodelled.
