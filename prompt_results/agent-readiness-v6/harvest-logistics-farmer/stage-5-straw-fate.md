# Stage 5: Straw fate — harvest-logistics-farmer

## Stage verdict

Not functional for residue accounting (advisory seam — source-verified); status read functional

## Scope

`manage_harvest action=straw` for bale/chop/graze; trace into residue, nutrients, erosion and any bale/grazing work-order caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_harvest` single entry (field_work, M/A/E), `straw` action | source-verified |
| Provider schema / fallback / aliases | Handler reads `fieldId`/`field_id` and `fate`; only `bale|chop|graze` accepted, else `VALIDATION_ERROR` | source-verified |
| Dispatcher validation | Phase/domain validation and `validateToolArgs`; unknown field returns `UNKNOWN_FIELD` from `setStrawFate` | source-verified |
| Handler | `registry/harvest-logistics.ts` case 'straw' → `setStrawFate` | source-verified |
| Engine mutation | `src/farmbench/engine/harvest-logistics.ts#setStrawFate` writes `field.strawFate` only; no bale/graze work order is created | source-verified |
| Scheduler / Night caller | No production or Night caller of `strawFate`: `applyCropWorkOrderCompletion`, `residueKgHaForHarvest` and nutrient settlement do not read it | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#FieldState#strawFate` is an optional validated enum | source-verified |
| Observation / alert | `manage_harvest status` lists `strawFates`; no dedicated alert is emitted for straw | source-verified |
| Ledger / NAV / scoring | No ledger, receivable, NAV or score effect from straw fate | source-verified |

## Positive path

Setting `straw='bale'` on an existing field persists the enum and `manage_harvest status` reports it; the record survives a tick because it lives on `FieldState`.

## Negative / guard path

Unknown field or an unsupported fate value is rejected with no state change; setting the same fate twice is idempotent in effect (same enum).

## Exact source citations

- src/farmbench/engine/harvest-logistics.ts#setStrawFate
- src/farmbench/engine/state/field-state.ts#FieldState
- src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest
- src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence labels

**source-verified** for all registry, handler, mutation, Night, observation and scoring rows; **historical** for any prior `agent-readiness*/` lead; **committed-artifact** for the published reference baseline. No row is **runtime-probed**: no dispatcher run, test, script, provider or seed probe was executed.

## Stage-specific findings


- **H-33-2 (High)** — No residue, nutrient, erosion or bale/grazing work-order caller consumes straw fate; the advertised accounting is absent.
