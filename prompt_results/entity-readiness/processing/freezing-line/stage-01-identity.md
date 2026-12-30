# Stage 1 — Identity and line profile

Gate result: **Pass (source-verified)** — the line exists, is bounded and is published.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `freezing` profile present | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (line 61), `freezing` entry: `capitalCents: 5_600_000`, `capacityKgPerDay: 300`, `yieldRatio: 0.97`, `shelfLifeDays: 180`, `salePriceCentsPerKg: 1_500`, `grade: 'frozen'`, `inputProductId: 'produce'`, label `Blast freezer` | source-verified |
| Profile matches the prompt numbers | same entry; exact numeric match to prompt §1 | source-verified |
| Six-line cap | `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:293`), enforced in `buildProcessingLine` and `assertValueAddedState` | source-verified |
| Line type guard | `isProcessingLineId()` (`value-added-processing.ts`) via `Object.hasOwn(PROCESSING_LINES, value)` | source-verified |
| Status exposes profile from state | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` `get_value_added_status` returns `lines` from `state.extendedSystems.valueAdded.lines` and `profiles: PROCESSING_LINES` | source-verified |
| Observation exposes profile | `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` publishes `lines[]` (capacity, used, remaining, yield, shelf life, price, labour, energy) and `lineCatalog[]` | source-verified |
| Registry entry | `get_value_added_status` order 146.2, domain `field_work`, phase `'*'`, `readOnly: true` | source-verified |
| Availability | `availableToolsForState` admits it in every phase; no `available`/`prerequisite` predicate | source-verified |

## Trace

- **Public tool/action**: `get_value_added_status` (read-only). Provider schema is the generated
  fallback surface (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`); no
  required arguments.
- **Registration**: one entry in `valueAddedToolEntries`
  (`src/farmbench/tools/registry/value-added-processing.ts:193`), spread into `TOOL_REGISTRY`.
- **Availability predicate**: phase `'*'`, no state gate.
- **Handler**: returns `lines` (state), `batches` (state), `profiles`
  (`PROCESSING_LINES`), and `finishedLots` (state inventory rows with id prefix `VAL-LOT-`).
- **Engine mutation**: none.
- **Scheduler/Night caller**: none (read).
- **Persisted state**: `state.extendedSystems.valueAdded.lines[].kind` is
  `ProcessingLineId`; `assertValueAddedState` validates `isProcessingLineId(line.kind)`
  (`src/farmbench/engine/state/invariants-extra.ts:1030`), uniqueness of line ids and the cap.
- **Observation/alert**: `valueAddedObservation` (`observe-alerts.ts:2619`).
- **Ledger/NAV settlement**: none at read time; `resaleValueCents` is computed through
  `structureResaleValueAtCondition` / `auctionSettlement` for display only.

## Notes

- `PROCESSING_LINES` has 8 profiles while `MAX_PROCESSING_LINES` is 6, so the cap is a real
  bound (an agent cannot own every published line).
- `inputAliases` for the `produce` lines also name `tomato`, `carrot`, `onion`, `cabbage`,
  `lettuce`; those crop ids do not exist in `src/farmbench/catalog/data/crops/` (only
  `potato`, `pumpkin` and `sugar_beet` are real produce crops). Harmless dead aliases
  (observation only, not raised as a finding).
