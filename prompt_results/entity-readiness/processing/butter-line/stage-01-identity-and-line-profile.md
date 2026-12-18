# Stage 1 — Identity and line profile (`butter` / Butter)

Verdict: **Fully functional**. All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (exact symbol / line) | Class |
|---|---|---|---|
| Exposed — exactly one registry entry | Pass | `PROCESSING_LINES.butter` is a single key in `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:70-82`); no duplicate `butter` registration exists | source-verified |
| Profile identity | Pass | label `Cultured butter`, `capitalCents: 4_500_000`, `capacityKgPerDay: 180`, `labourMinutesPerKg: 9`, `energyCentsPerKg: 260`, `yieldRatio: 0.045`, `shelfLifeDays: 45`, `grade: 'artisan'`, `inputProductId: 'milk'`, `salePriceCentsPerKg: 9_500` (`:70-82`) | source-verified |
| Bounded records | Pass | `MAX_PROCESSING_LINES = 6` (`:288`), enforced in `buildProcessingLine` (`:752-754`) and `assertValueAddedState` (`state/invariants-extra.ts#assertValueAddedState`, `:958-969`) | source-verified |
| Provider-visible profile | Pass | `get_value_added_status` publishes `profiles: PROCESSING_LINES` and per-line `capacityKgPerDay`, `usedTodayKg`, `resaleValueCents`, `resaleSettlement` from state (`tools/registry/value-added-processing.ts#get_value_added_status`, `:210-241`) | source-verified |
| Correct phase/domain | Pass | build/process/status entries are `field_work`, phases `M/A/E` / `*` (`:85-305`) | source-verified |
| Reachable / effective | Pass | `isProcessingLineId` (`:548-550`) gates both the build tool and status lookups; profile values feed capacity, cost, yield and shelf life at `:897`, `:956-971`, `:1011-1028`, `:1074-1075` | source-verified |
| Settled / observable | Pass | Observation publishes the same profile fields (`engine/observe-alerts.ts#valueAddedObservation`, `:2323-2341`); no money posts at this stage | source-verified |

## Complete trace

- **Public tool/action / schema:** `get_value_added_status` (read-only, `field_work`, `phase: '*'`, no mutation args). The `butter` profile is exposed as a static authority table; the *owned* line's id, installed day, capacity use and resale are derived from `state.extendedSystems.valueAdded.lines` and `state.structures` (`:210-234`).
- **Registration / availability:** one entry at order 146.2 (`tools/registry/value-added-processing.ts`), spread once into `TOOL_REGISTRY` via `tools/registry.ts#valueAddedToolEntries` (`:103`, `:163`). No `available` predicate; phase `*` makes it always visible.
- **Handler / engine mutation:** none — read-only projection.
- **Persisted state / invariant:** `ProcessingLineState` (`:553-558`) and the matching `StructureState` share one id; `assertValueAddedState` validates non-empty unique line ids and a valid `ProcessingLineId` kind (`invariants-extra.ts:970-980`).
- **Ledger / NAV:** profile itself posts nothing; a built line contributes its structure basis through `scoring.ts#collectRawSums` (`:790-796`).
- **Observation / alert:** `valueAddedObservation` (`:2323-2341`) publishes label, capacity, yield, shelf life, register price, capital and daily use.
- **Repeatability:** the profile is a constant, so repeated reads are byte-identical.

Note (not a finding): "exposes the profile from state" is satisfied for the owned line's derived fields; the profile constants themselves are the static authority table rather than a per-farm record.
