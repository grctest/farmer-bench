# Stage 01 — Identity and line profile

## Stage verdict

**Pass with a Low drift.** All four audited line ids and their profiles exist, the bounded record cap and the processed-mass window are separate published constants, and `get_postharvest_status` exposes the persisted line state. `MAX_POSTHARVEST_LINES = 8` is enforced but is unreachable through the public tool because each kind may be installed only once and only five kinds exist.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Exposed | Four required kinds in `POSTHARVEST_LINES` | `src/farmbench/engine/postharvest.ts:47-92` defines `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` (plus `flower_grading`), each with `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `valuePremiumPct`, `trimLossPct`, `grade` | source-verified |
| Exposed | Record cap is post-harvest-specific | `MAX_POSTHARVEST_LINES = 8` at `postharvest.ts:178`; used at `postharvest.ts:385` and `state/invariants-extra.ts:170`; not `MAX_PROCESSING_LINES` (6, `value-added-processing.ts:293`) | source-verified |
| Exposed | Window vs shelf life are distinct | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` at `postharvest.ts:185` consumed only by `pruneProcessedDays` at `postharvest.ts:320`; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` at `postharvest.ts:200` stamped by `processHarvestLot` at `postharvest.ts:678` | source-verified |
| Exposed | One registry entry per tool, correct phase/domain | `build_postharvest_line` order 141, `process_harvest_lot` 142, `get_postharvest_status` 143 in `src/farmbench/tools/registry/crop-animal-expansion.ts:79,109,140`; domains `field_work`; phases `M/A/E`, `M/A/E`, `*`; static registry check found 1 entry and 1 provider-visible entry each, no placeholder/shadow | source-verified |
| Reachable | Phase and state admission | `src/farmbench/tools/registry.ts:1092-1150`: these entries declare no `available` predicate and no `prerequisite`; `build_postharvest_line` and `process_harvest_lot` appear in `M/A/E`, and `get_postharvest_status` appears in every phase (including Night and Reflection) | source-verified |
| Executed | Status handler reads persisted seam | `get_postharvest_status` returns `lines`, `processedKg`, static `profiles`, `capacityRemainingKgByLine`, and `gradedLots` with age/shelf-life/spoiled/enablingTool from `state.extendedSystems.postharvest` and `state.inventory` (`crop-animal-expansion.ts:140-180`) | source-verified |
| Effective | Status fields are state-derived | `capacityRemainingKgByLine` and `gradedLots` read only `state.extendedSystems.postharvest` and `state.inventory`; nothing is caller-supplied | source-verified |
| Observable | Status is reachable through observation too | `buildObservation` carries `postharvest.lineCount`, `maxLines`, `processedKgToday`, per-line capacity and graded lots via `src/farmbench/engine/observe-views.ts:8622-8680` and `src/farmbench/engine/observe.ts:4839-4867,6546` | source-verified |

## End-to-end trace

| Trace point | Exact source |
|---|---|
| Public tool | `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status` |
| Schema | `build_postharvest_line` describes `lineKind`/`kind`, `lineId`, `action`; `process_harvest_lot` describes `lot_id`/`lotId`, `lineId`, `action`; `get_postharvest_status` is a read tool. Export check shows all three in `exportToolSchemas()`. No `required` groups are declared for either mutation tool. |
| Registration / availability | `crop-animal-expansion.ts:79-180`; admitted in `M/A/E` with no prerequisite; `get_postharvest_status` in every phase (`registry.ts:1092-1150`, `toolsForPhase` verified statically). |
| Handler | `crop-animal-expansion.ts:79-100` (`buildPostharvestLine`), `109-135` (`processHarvestLot`), `140-180` (status read). |
| Engine mutation | `postharvest.ts:368-470` (build), `508-757` (process), none for status. |
| Scheduler / Night | Build and process are synchronous tool mutations; no work order. `advancePostharvestNight` is called by `labor-system.ts:567`. |
| Persisted state | `state.extendedSystems.postharvest.lines` + one `state.structures` row per line (`PostharvestLineState` at `postharvest.ts:126-150`); `processedKg` bounded by `pruneProcessedDays`. |
| Invariants | `state/invariants-extra.ts:168-191` (line cap, day-key limit, numeric processed kg, line field range); `assertHistoryAndGradedLots` at `state/invariants-extra.ts:2619-2710` (graded id uniqueness and stamps). |
| Observation / alert | `buildObservation.postharvest` (`observe-views.ts:8622`); `postharvestAlerts` (`observe-alerts.ts:2803`). |
| Ledger / NAV | Line capital posts `equipment` debit / `cash` credit at `postharvest.ts:420-431`; the structure row is counted once in `computeNav` at `scoring.ts:884-895`. |
| Exact symbol | `POSTHARVEST_LINES` (`postharvest.ts:47`), `MAX_POSTHARVEST_LINES` (`:178`), `POSTHARVEST_PROCESSING_WINDOW_DAYS` (`:185`), `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` (`:200`), `get_postharvest_status` (`crop-animal-expansion.ts:140`). |

## Required stage checks

1. `POSTHARVEST_LINES` loads `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` — **yes** (source-verified). It also loads `flower_grading`, which shares `MAX_POSTHARVEST_LINES`.
2. `MAX_POSTHARVEST_LINES = 8` bounds the record set and not `MAX_PROCESSING_LINES = 6` — **yes**, enforced by the builder and the invariant. However, because `buildPostharvestLine` refuses a second line of any kind (`ALREADY_INSTALLED`, `postharvest.ts:381-384`), the maximum reachable line count is five (the five published kinds), so `RECORD_CAP_EXCEEDED` is unreachable. See finding F-06.
3. `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a processing-window constant — **yes**, used only for the rolling `processedKg` window; the shelf life is the separate `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.
4. `get_postharvest_status` exposes line state — **yes**, but capacity math ignores structure condition and the payload has no top-level enabling tool for an empty farm. See F-07/F-08.

