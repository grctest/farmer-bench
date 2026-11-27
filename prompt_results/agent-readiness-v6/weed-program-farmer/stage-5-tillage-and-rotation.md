# Stage 5: Tillage and rotation — weed-program farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`set_tillage_system`, `start_work_order operation=till`, `plant_field`; policy conflicts, residue/erosion/compaction effects, rotation history writes and weed-pressure feedback.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Field-work/tillage tools and planting work-order tools | source-verified |
| Provider schema / fallback | `tillageSystem`, `cropId`, `fieldId`, rotation keys registered | source-verified |
| Dispatcher validation | `tillageSystemForbids` consulted at creation (`registry-work-orders.ts`) | source-verified |
| Handler | `engine/tillage-policy.ts#tillagePolicySettlement` (144) computes per-tick residue and compaction effects; `#tillageSystemForbids` flags conflicts | source-verified |
| Engine mutation | `agronomy.ts#refinedRotationQualityFactor` (caller at `:1521`) and `field-history.ts#rotationAcceptance`, `#plantingRotationQuality` write diversity/penalty effects | source-verified |
| Scheduler / Night caller | `agronomy-field-weather.ts:119` calls `tillagePolicySettlement` on the night field pass | source-verified |
| Persisted state / invariants | Field history and rotation markers persisted; bounded | source-verified |
| Observation / alert | `get_field_status` reports tillage system and rotation history | source-verified |
| Ledger / NAV / scoring | `crop-quality.ts#rotationWeedPressure` feeds grade and `scoreFarmRun` | source-verified |

## Positive path

A compatible tillage system and diverse rotation reduce weed pressure and compaction while respecting residue retention.

## Negative / guard path

A forbidden tillage/crop combination is refused at creation; rotation penalties are state-derived rather than caller labels.

## Exact source citations

- `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `#tillageSystemForbids`
- `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#plantingRotationQuality`
- `src/farmbench/engine/crop-quality.ts#rotationWeedPressure`, `#refinedRotationQualityFactor`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
