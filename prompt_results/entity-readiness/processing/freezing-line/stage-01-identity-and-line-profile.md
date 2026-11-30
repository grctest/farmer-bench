# Stage 01 — Identity and line profile — Freezing line

**Stage verdict:** Fully functional (source-verified)

`PROCESSING_LINES.freezing` is a bounded, priced line loaded from state; `get_value_added_status` exposes `profiles: PROCESSING_LINES`.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Profile 5,600,000¢/300kg/0.97/180d/1,500¢ | `engine/value-added-processing.ts#PROCESSING_LINES:44-185` | source-verified | PASS — `freezing` present with stated values. |
| Line id type | `engine/value-added-processing.ts#ProcessingLineId:187-188` | source-verified | PASS — keyed by `PROCESSING_LINES`. |
| Six-line bound | `engine/value-added-processing.ts#MAX_PROCESSING_LINES:277` | source-verified | PASS — separate from 24-batch cap. |
| Status exposes profile | `tools/registry/value-added-processing.ts#get_value_added_status:98-104` | source-verified | PASS — `profiles: PROCESSING_LINES`. |
| Prompt premise 'line absent' | `PROCESSING_LINES` | source-verified | RESOLVED — line exists; not a current finding. |

## Complete trace

1. Public/tool: `build_processing_line`, `process_value_added_batch`, `get_value_added_status` in `valueAddedToolEntries` (orders 144.2/145.2/146.2), domain `field_work`, phase `M/A/E`/`*`.
2. Registration: one entry per tool; `get_value_added_status` is `readOnly: true` and phase `*`.
3. Availability: no `prerequisite`; reachable once a farm owns a line and a `produce` raw lot.
4. Engine: profile table is the single price/capacity/yield authority; status reads state line records and the static profile.
5. Persistence: line record `{id,kind,installedYearIndex,installedDay}` stored under `extendedSystems.valueAdded.lines`.
6. Observation: status discloses lines, batches and finished lots; `buildObservation` embeds `valueAddedObservation` (`observe.ts:3123`).

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity and line profile**, the current source is fully functional at the source-wiring level: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The entity-level caveat (VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
