# Stage 1 — Identity and line profile

## Question

The line is `butter` (Cultured butter): 4,500,000¢ capital, 180 kg/day capacity,
0.045 yield, 45-day shelf life, 9,500¢/kg. Does `PROCESSING_LINES` load it,
does `MAX_PROCESSING_LINES = 6` bound records, and does `get_value_added_status`
expose the profile from state?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed (status) | `get_value_added_status` (`tools/registry/value-added-processing.ts:193`), order 146.2 | source-verified | exactly one entry, `domain: field_work`, `phase: '*'`, `readOnly: true`, no placeholder |
| Profile record | `PROCESSING_LINES.butter` (`engine/value-added-processing.ts:75`) | source-verified | `label 'Cultured butter'`, `capitalCents 4_500_000`, `capacityKgPerDay 180`, `yieldRatio 0.045`, `shelfLifeDays 45`, `salePriceCentsPerKg 9_500`, `grade 'artisan'`, `inputProductId 'milk'`, `inputAliases ['milk']`, `labourMinutesPerKg 9`, `energyCentsPerKg 260` |
| Not a postharvest line | `POSTHARVEST_LINES` (`engine/postharvest.ts:47`) | source-verified | butter is **not** a `POSTHARVEST_LINES` kind (those are `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`, `flower_grading`); it is a value-added processing line only |
| Line id typing | `ProcessingLineId` (`value-added-processing.ts:204`), `isProcessingLineId` (`:553`) | source-verified | `PROCESSING_LINES` is `as const`; `isProcessingLineId` uses `Object.hasOwn` |
| Cap | `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:293`) | source-verified | 8 published kinds; build refuses the 7th with `RECORD_CAP_EXCEEDED`; also enforced by `assertValueAddedState` (`invariants-extra.ts:1030`) |
| Status profile readout | `get_value_added_status` invoke (`value-added-processing.ts:193-325`) | source-verified | returns `profiles: PROCESSING_LINES` verbatim and `lines` from `state.extendedSystems.valueAdded.lines`, each with `label`, `capacityKgPerDay`, `usedTodayKg`, `resaleValueCents` |
| Observation readout | `valueAddedObservation` (`engine/observe-alerts.ts:2619`) | source-verified | publishes `lineCatalog` (all profiles), `maxLines: 6`, `lineCount`, per-line `capacityKgPerDay`, `yieldRatio`, `shelfLifeDays`, `salePriceCentsPerKg`, `capitalCents`, `labourMinutesPerKg`, `energyCentsPerKg` |
| Availability | `availableToolsForState` (`tools/registry.ts:1092`) | source-verified | no predicate on the value-added tools; admitted for every state in M/A/E (status in every phase) |
| Provider visibility | `providerVisibleTools` (`registry.ts:1006`), `exportToolSchemas` (`:1208`) | source-verified | all value-added tools are admitted and exported |
| Registration uniqueness | `TOOL_REGISTRY` (`registry.ts` spread of `valueAddedToolEntries`) | source-verified | each of the five names occurs once; `TOOL_BY_NAME` rejects duplicates |

## Exact profile (source-verified)

```ts
butter: {
  label: 'Cultured butter',
  capitalCents: 4_500_000,
  capacityKgPerDay: 180,
  labourMinutesPerKg: 9,
  energyCentsPerKg: 260,
  yieldRatio: 0.045,
  shelfLifeDays: 45,
  grade: 'artisan',
  inputProductId: 'milk',
  inputAliases: ['milk'],
  salePriceCentsPerKg: 9_500,
}
```

Note: `capacityKgPerDay` counts **consumed raw kg** (see `processedTodayKgByLine`
keys, `value-added-processing.ts:1244`). At 180 kg/day of milk and 0.045 yield the
line's maximum finished output is 8.1 kg/day.

## Trace

- **Registry**: `valueAddedToolEntries` → `TOOL_REGISTRY` → `providerVisibleTools`
  and `exportToolSchemas`.
- **Availability**: `availableToolsForState` applies phase filtering only; no
  opening-scenario, certification, capital or inventory prerequisite is required to
  *see* the profile or call the status tool.
- **Engine / persistence**: `state.extendedSystems.valueAdded.lines` stores owned
  lines (`id`, `kind`, `installedYearIndex`, `installedDay`); the static profile is
  read from `PROCESSING_LINES` by kind, never from caller input.
- **Observation**: `buildObservation` includes `valueAdded: valueAddedObservation(...)`
  whenever the seam exists (`observe.ts:6537`).

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Caveat (finding L-01): `capacityKgPerDay` is raw-input kg, not output kg; a reader
  can misread 180 kg/day as finished butter.
