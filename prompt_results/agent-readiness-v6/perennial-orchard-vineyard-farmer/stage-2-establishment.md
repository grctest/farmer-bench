# Stage 2 — Establishment

Stage verdict: **Fully functional by source**.

## Scope

`establish_perennial_block`; eligible field, catalog exclusion, training-system validation, capital, block/structure ids, NAV, refusal of annual `plant_field`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `establish_perennial_block`; eligible field, catalog exclusion, training-system validation, capital, block/structure ids, NAV, refusal of annual `plant_field`. | source-verified |
| Reachable | `establish_perennial_block` (perennial-blocks.ts registry:126, field_work domain), `plant_field` (field-work.ts). | source-verified |
| Executed | Registered once; `TRAINING_SYSTEM_FACTORS` validates the training system and aliases normalize `training_system`. | source-verified |
| Effective | `establishBlock` posts capital, creates a field-local `PerennialBlockState` and a NAV structure id, and refuses duplicate establishment. | source-verified |
| Observable/recoverable | Field status reports the block and years-to-bearing; annual planting sees an occupied field. | source-verified |
| Settled/durable | Capital debits cash/credits structures once; structure enters NAV basis. | source-verified |
| Repeatable/economical | Establish a priced block on an eligible field with a valid training system; assert capital posting, structure id and `plant_field` refusal. / Establish twice on one field or with an invalid training system; assert `PRECONDITION_FAILED`/`VALIDATION_ERROR` with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `establish_perennial_block`; eligible field, catalog exclusion, training-system validation, capital, block/structure ids, NAV, refusal of annual `plant_field`.
- **Registration and availability predicate:** `establish_perennial_block` (perennial-blocks.ts registry:126, field_work domain), `plant_field` (field-work.ts).
- **Handler:** Registered once; `TRAINING_SYSTEM_FACTORS` validates the training system and aliases normalize `training_system`.
- **Engine mutation:** `establishBlock` posts capital, creates a field-local `PerennialBlockState` and a NAV structure id, and refuses duplicate establishment.
- **Scheduler / Night caller:** No Night dependency for establishment; care windows are day-of-year arithmetic at the tool call.
- **Persisted state and invariants:** Block record and structure id persist; `assertExpansionState` validates field occupancy.
- **Observation / alert:** Field status reports the block and years-to-bearing; annual planting sees an occupied field.
- **Ledger / NAV / settlement:** Capital debits cash/credits structures once; structure enters NAV basis.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#establishBlock; src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS; src/farmbench/engine/state/field-state.ts#PerennialBlockState; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

Establish a priced block on an eligible field with a valid training system; assert capital posting, structure id and `plant_field` refusal.

## Negative / guard path

Establish twice on one field or with an invalid training system; assert `PRECONDITION_FAILED`/`VALIDATION_ERROR` with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
