# Stage 1 — Identity, catalog and discovery

**Verdict: Failed (Critical FG-01).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Exposed | **No `flower_grading_line` entry anywhere.** `PROCESSING_LINES` contains only `cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers`; no `stages`, no bunch capacity, no per-batch cost. | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-196`); `grep flower_grading_line src/` → no matches | source-verified |
| Exposed (substitute) | A **postharvest** bench exists: `POSTHARVEST_LINES.flower_grading`, id `flower_grading`, label "Florist grading bench", 350,000c capital, **300 kg/day**, 12 min/kg, 2c/kg energy, 15% premium, grade `florist_a`. | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`:91-101`) | source-verified |
| Reachable | `buildProcessingLine` is the only writer of a value-added line + NAV structure; rejects duplicate kind (`ALREADY_INSTALLED`), cap (`RECORD_CAP_EXCEEDED`), insufficient cash; id `VAL-<kind>-<year>-<day>-<n>`. | `value-added-processing.ts#buildProcessingLine` (`:739-813`), `#MAX_PROCESSING_LINES = 6` (`:288`) | source-verified |
| Reachable (substitute) | `build_postharvest_line` builds `flower_grading` bench; `isPostharvestLineId` gates the kind. | `postharvest.ts#buildPostharvestLine` (`:367`), `#isPostharvestLineId` (`:343`) | source-verified |
| Executed | No grade→cool→pack stage machine exists in either register; no stage field on `ProcessingLineState` (`:553-558`) or `PostharvestLineState` (`:129-135`). | `value-added-processing.ts#ProcessingLineState`, `postharvest.ts#PostharvestLineState` | source-verified |
| Effective | The bunches enter through `lotQuantityKg`/`rawLotQuantityKg` conversions via catalog net weight; capacity is kg/day, **not bunches/day**. | `postharvest.ts#lotQuantityKg` (`:229-262`), `value-added-processing.ts#rawLotQuantityKg` (`:263-285`) | source-verified |
| Observable | `get_value_added_status` publishes `PROCESSING_LINES` profiles and line capacity; `get_postharvest_status` publishes postharvest profiles. Neither advertises a `flower_grading_line`. | `tools/registry/value-added-processing.ts:210-242`; `tools/registry/crop-animal-expansion.ts:143-165` | source-verified |
| Settled | Both build paths post capital to `equipment` and append a NAV-bearing structure; counted once by `computeNav`. | `value-added-processing.ts:759-782`; `postharvest.ts#buildPostharvestLine`; `scoring.ts#computeNav` (`:1032`) | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| `PROCESSING_LINES.flower_grading_line` | **No** | `value-added-processing.ts:56-196` |
| `buildProcessingLine` creates one bounded, priced, NAV-bearing line | Yes, generically (not for flowers) | `value-added-processing.ts:739-813` |
| Stages grade → cool → pack (+ optional bouquet) | **No** (no stage field) | both line-state interfaces |
| Capacity in bunches | **No** (kg/day via net-weight conversion) | `rawLotQuantityKg`, `lotQuantityKg` |
| Per-batch cost profile | Partial (labour/energy rates exist; no per-batch cost) | both line profiles |
| `POSTHARVEST_LINES`/`processHarvestLot` routes a cut-flower lot | Yes (substitute bench) | `postharvest.ts:549-552` |
| Tool actions exposed exactly once | Yes, for existing lines | `registry.ts:163,196` |

**Fix:** FG-01 — add `flower_grading_line` to `PROCESSING_LINES` with `stages: ['grade','cool','pack', 'bouquet?']`, `capacityBunchesPerDay`, `costCentsPerBatch`, bunch unit, and extend `buildProcessingLine` to persist stages/capacity; see [findings-and-fixes.md](findings-and-fixes.md).
