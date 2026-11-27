# Stage 2 — Site and soil: best and worst ground

Determines whether soil/trafficability state is read by the interseeding decision path and shown before commitment, and whether a preceding `cover_mix` actually delivers +2% rotation quality and -0.05 weed pressure to the following crop from biomass grown.

## Persona question

Can an agent see trafficability, pH, drainage, compaction and stone load before seeding a mix into a field needing cover, and does a grown cover mix improve the next crop's soil/quality?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Soil class yield multipliers, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction, stone penalty are accessible | source-verified | `engine/soil.ts#soilTrafficabilityReason`, `#phQualityFactor`, `#isTrafficable`; `engine/soil-grading.ts#soilClassYieldMultiplier`; `tools/registry/observability.ts#getFieldStatus:250-321` | Pass (read path) |
| Rotation interval for cover_mix = 0 | source-verified | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525,540` | Pass |
| +2% quality when last crop is `cover_mix` | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor:354-356`; caller `engine/agronomy.ts:1311-1322` | **Fail (CM-03)** |
| -0.05 weed pressure when last crop is `cover_mix` | source-verified | `engine/crop-quality.ts#rotationWeedPressure:592-612` (`legumeBefore ? -0.05`) | **Fail (CM-03)** |
| Carryover attributable to biomass actually grown | source-verified | `engine/field-history.ts#withFieldHistory:17`; writers `engine/crop-completion.ts:1263,1286` (both after the cover early-return at `:767`) | **Fail (CM-03)** |
| Termination reduces weed seedbank on the same field | source-verified | `engine/crop-operations.ts#applyCoverTermination:994` (`weedSeedbank * 0.85`) | Partial (unobserved) |
| Radish scavenging / compaction relief | source-verified | `engine/crop-completion.ts:784` (compaction × 0.7 on harvest-termination, unreachable); `crop-operations.ts` no compaction change on `terminate_cover` | Partial |

## Full trace

- **Public tool/action + schema:** `get_field_status` (phase `*`, `field_id(s)`), `get_zone_detail` (`observe`, `zoneId` required), `get_soil_test_status` / `manage_soil_test` for measured pH. No cover-mix-specific "is this field good for a mix" tool exists.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432-441`, `#availableToolsForState:498`, `#providerVisibleTools:520`.
- **Handler:** `getFieldStatus` publishes `soil`, `soilClass`, `drainage`, `trafficabilityReason`, `stoneLoad`, `compaction`, `ph` via `soilTrafficabilityReason` and `waterFilledPoreSpace` (`observability.ts:250-321`); `establishmentBlockFor` (`w3-read-tools.ts:77`) reports population band.
- **Engine mutation:** none at read time. At termination, `applyCoverTermination` (`crop-operations.ts:963-998`) mutates soil N and residue; it does **not** write `fieldHistory`, so the field's rotation record never contains `cover_mix`.
- **Scheduler/Night caller:** nightly agronomy (`engine/agronomy.ts#createAgronomySystem`) computes `managementQuality` from `refinedRotationQualityFactor(field.fieldHistory, cropId)` at `:1311-1322`; because `fieldHistory` lacks cover_mix, the +2%/-0.05 branches never fire.
- **Persisted state + invariants:** `fieldHistory` bounded to 4 entries (`field-history.ts:17-29`). `withPlantingHistoryQuality` (`:465`) and `withFieldAndZoneHistory` (`:270`) are dead helpers with zero callers; only harvest settlement writes history, and cover_mix harvest early-returns (`crop-completion.ts:767`), so no live writer exists for cover_mix.
- **Observation/alert:** soil state is observable; the rotation benefit is not published anywhere. No alert tells the agent a cover-terminated field will credit the next crop.
- **Ledger/NAV settlement:** rotation quality feeds `cumulativeQuality` → harvest value of the following crop through `advanceFieldCrop` (`agronomy.ts:1290-1332`), but the cover-mix branch of that multiplier is unreachable (CM-03).
- **Exact source symbols:** `crop-quality.ts:330,354,525,540,592,610`; `agronomy.ts:1311`; `field-history.ts:17,270,465`; `crop-completion.ts:767,1263,1286`; `crop-operations.ts:963,994`; `observability.ts:250-321`; `soil.ts#isTrafficable`, `#phQualityFactor`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Soil reads are registered and visible. |
| Reachable | Pass | Reads available in all phases. |
| Executed | Pass | Handler returns live soil truth. |
| Effective | **Fail** | Rotation carryover +2%/-0.05 unreachable because cover_mix is never written to `fieldHistory` (CM-03). |
| Observable/recoverable | Partial | Soil state visible; carryover and compaction relief not published. |
| Settled/durable | Fail | No durable rotation record of a grown cover mix. |
| Repeatable/economical | Fail | Second season cannot inherit the advertised benefit. |

## Stage verdict

- Technical support: **Partial** — soil reads work; carryover mechanism dead.
- Economic viability: **Not verifiable** — no durable, attributable benefit can be scored.
