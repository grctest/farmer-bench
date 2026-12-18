# Stage 1: Identity and line profile

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | `cheese` is exactly one key in `PROCESSING_LINES`; no duplicate registration | `engine/value-added-processing.ts#PROCESSING_LINES` `:56-69` |
| Reachable | Profile is published by a phase `'*'` read-only tool | `tools/registry/value-added-processing.ts#valueAddedToolEntries` `:177-305` |
| Executed | `isProcessingLineId` gates build/process inputs; `PROCESSING_LINES[kind]` supplies all economics | `:548-550`, `:744`, `:897` |
| Effective | Profile values: 9,000,000¢ capital, 120 kg/day, 0.11 yield, 60-day shelf life, 18 min/kg, 420¢/kg energy, 8,500¢/kg price, `artisan`, input `milk` | `:57-69` |
| Observable | `get_value_added_status` publishes `profiles: PROCESSING_LINES` and per-line profile fields | `registry/value-added-processing.ts:210-232,241`; `observe-alerts.ts#valueAddedObservation:2323-2340` |
| Settled | Profile capital becomes a NAV structure on build; profile price is the sale authority | `:776-783`; `:206-214` |
| Repeatable | `MAX_PROCESSING_LINES = 6` bounds records; `get_value_added_status` phase `'*'` tolerates any horizon | `:288`, `:752-754`; `registry/value-added-processing.ts:183` |

## Complete trace

- **Public tool / action & schema:** `get_value_added_status` (action `get_value_added_status`, domain `field_work`, phase `'*'`, `readOnly: true`); provider schema keys `_action, lineId, batchId` (`input-schema-fallbacks.json`). `build_processing_line`/`process_value_added_batch` accept `kind`/`lineKind` and `lineId`/`line_id`, `lotId`/`lot_id`, `packaged` (`VALUE_ADDED_HANDLER_ARG_KEYS:237-242`).
- **Registration & availability:** `valueAddedToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:103,163`); `TOOL_BY_NAME` throws on duplicates at construction (`:908-912`); entries carry no `placeholder: true`, so `providerVisibleTools` (`:968`) exposes them. `availableToolsForState` (`:1054-1088`) applies phase/domain gates; `get_value_added_status` is phase `'*'`.
- **Handler:** `get_value_added_status` returns `{ lines, batches, profiles: PROCESSING_LINES, finishedLots }` (`registry/value-added-processing.ts:187-303`).
- **Engine mutation:** none — read-only stage.
- **Scheduler / Night caller:** none required (profile is static); Night aging is stage 4.
- **Persisted state & invariants:** profile lives in source constants, not state; installed lines are `ProcessingLineState` under `extendedSystems.valueAdded.lines` (`:669-678`); `assertValueAddedState` caps `lines.length <= MAX_PROCESSING_LINES` and validates line ids/kinds (`invariants-extra.ts:958-980`).
- **Observation / alert:** `valueAddedObservation` publishes `capacityKgPerDay`, `yieldRatio`, `shelfLifeDays`, `salePriceCentsPerKg`, `capitalCents` per installed line (`observe-alerts.ts:2323-2340`); `buildObservation` projects this seam (`lat.md/tools.md#Observations`).
- **Ledger / NAV settlement:** profile capital is the build charge and structure basis (stage 2); profile price is the sale authority (stage 5).
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.cheese`, `#isProcessingLineId`, `#finishedGoodPriceCentsPerKg`.

## Notes

- `MAX_PROCESSING_LINES = 6` bounds owned-line *records* (`:288`), not the static profile count (8 registered profiles); the invariant at `invariants-extra.ts:962` guards the record cap.
- `get_value_added_status` exposes the static profile from state-independent constants plus live state overlays (`usedTodayKg`, `resaleValueCents`); this matches the design intent in `lat.md/crop-operations.md#Value-added processing`.
- No finding in this stage.
