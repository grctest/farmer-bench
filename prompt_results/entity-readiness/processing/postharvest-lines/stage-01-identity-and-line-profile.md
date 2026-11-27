# Stage 1 — Identity and line profile (postharvest lines)

Verdict: **fully functional**. Evidence class: **source-verified** (direct reads of current source; no runtime probe).

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Exposed | Three field-work tools registered once each; no placeholder | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` orders 141–143 |
| Identity | Four profile rows with id, capital, capacity, labour, energy, trim, premium, grade | `engine/postharvest.ts#POSTHARVEST_LINES` (lines 36–92) |
| Bound | Eight-line cap distinct from the six-line value-added cap | `#MAX_POSTHARVEST_LINES` line 129 vs `engine/value-added-processing.ts#MAX_PROCESSING_LINES` line 277 |
| Window semantics | Seven-day age filter for `processedKg`; three-key retention | `#POSTHARVEST_PROCESSING_WINDOW_DAYS` line 136, `#POSTHARVEST_MAX_RETAINED_DAY_KEYS` line 146, `#pruneProcessedDays` line 262 |
| Shelf life | Separate dated seven-day graded-lot life | `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` line 154, `#GradedLotState` line 121 |
| Observation | `get_postharvest_status` publishes lines, profiles, capacity by line and graded-lot age | `tools/registry/crop-animal-expansion.ts:129–186` |

## Complete trace

- **Public tool/action and schema**: `build_postharvest_line` (`lineKind`/`kind`), `process_harvest_lot` (`lotId`, `lineId`), `get_postharvest_status` (read-only, phase `*`). Defined at `crop-animal-expansion.ts:68/98/129`.
- **Registration/availability**: one `cropAnimalExpansionToolEntries` entry per name; `TOOL_REGISTRY` freezes a name index that throws on duplicates (per `lat.md/tools.md`, committed-artifact); no `flower_grading_line` shadow.
- **Handler**: validates id with `isPostharvestLineId` (postharvest.ts:299) before calling the engine.
- **Engine mutation**: profile rows and caps above; no mutation at identity stage.
- **Scheduler/Night caller**: not applicable at identity; Night consumers are traced in stage 4.
- **Persisted state/invariants**: `extendedSystems.postharvest.lines` (postharvest.ts:107–112); `invariants-extra.ts:131` rejects `lines.length > MAX_POSTHARVEST_LINES`.
- **Observation/alert**: `get_postharvest_status` exposes `profiles`, `capacityRemainingKgByLine`, `gradedLots[].gradeAgeDays/shelfLifeDays/spoiled/enablingTool`.
- **Ledger/NAV settlement**: none at identity; build stage follows.
- **Limitation**: source-only; no dispatcher path was executed.

All applicable gates pass. The prompt's distinction between the eight-line postharvest cap and the six-line processing cap, and between the processing window and shelf life, is **source-verified**.
