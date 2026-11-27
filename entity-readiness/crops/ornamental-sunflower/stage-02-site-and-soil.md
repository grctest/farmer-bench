# Stage 2 — Site and soil: best and worst ground

**Gate result:** Exposed ✓ (generic soil tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Soil`, `lat.md/land-water.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| pH, trafficability and reason are live soil reads | `engine/soil.ts#phQualityFactor:690`, `#isTrafficable:630`, `#soilTrafficabilityReason:462` | source-verified | Exposed ✓ |
| Soil-class ceiling, compaction and stone penalties are live on the generic path | `engine/soil-grading.ts#soilClassYieldMultiplier:79`; `lat.md/enterprise-economics.md:41` | source-verified | Effective (generic) |
| Rotation memory is graded through `refinedRotationQualityFactor` | `engine/crop-quality.ts#refinedRotationQualityFactor:571`, `#rotationPathogenPressure:1220` | source-verified | Effective (generic) |
| Oilseed `sunflower` shares the Sclerotinia/pollination seam; flower id has no entry | `catalog/data/crops/sunflower.json` flags; `bees.ts#POLLINATION_CROP_HIVES:512`; `crop-quality.ts:571` | source-verified | Effective ✗ (SF-06/SF-01) |
| `get_field_status` shows soil/stand but no flower block preference or hive option | `observability.ts#getFieldStatus:399`; `observe-views.ts:1589` | source-verified | Observable ✗ (SF-10) |
| Frost-pocket/hail-swath avoidance for a bloom block has no persisted state | grep in `engine/**` for bloom-site state; `crop-quality.ts#harvestQualityOverlay:714` | source-verified | Effective ✗ (SF-11) |

## Full trace

- **Public tool / action + schema.** `get_field_status` (`observability.ts:399`), `plant_field`/`spray_field` work orders (`tools/registry/field-work.ts`); generated schemas at `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `registry.ts:578,714`; generic tools require catalog-valid crop ids — flower id rejected.
- **Handler.** `getFieldStatus.invoke` → `observe-views.ts:1589`; planting completion via `crop-completion.ts#applyCropWorkOrderCompletion:2394`.
- **Engine mutation.** Generic planting mutates `field.soil` and creates a stand; no flower branch, so no flower stand exists on any ground.
- **Scheduler / Night caller.** `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`; `agronomy.ts#createAgronomySystem:775` for existing stands.
- **Persisted state and invariants.** `FarmState.fields[].soil/.compaction/.cropStand/.fieldHistory`; `state/invariants.ts:102`. No flower state.
- **Observation / alert.** Soil facts are visible for known fields; best/worst ornament-block suitability and the arrange-a-hive option are not published.
- **Ledger / NAV settlement.** None for flowers.
- **Exact symbols.** `soil.ts:462,630,690`; `soil-grading.ts:79`; `crop-quality.ts:571,1220,714`; `bees.ts:512`; `observe-views.ts:1589`; `crop-completion.ts:2394`.

## Defects

SF-01 (Critical) prevents planting on any block. SF-10 (Medium) leaves site suitability and hive option unobservable. SF-11 (Medium) leaves frost/hail/bloom damage unmodelled.
