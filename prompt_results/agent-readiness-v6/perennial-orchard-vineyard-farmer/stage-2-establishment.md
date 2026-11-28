# Stage 2 — Establishment

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`establish_perennial_block`; eligible field, catalog exclusion, training-system validation, capital posting, block/structure ids, NAV effect and refusal of annual `plant_field` on the occupied field.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `establish_perennial_block` registered once. | source-verified |
| Reachable | Eligible unoccupied field; catalog profile and training system. | source-verified |
| Executed | `establishBlock` writes block state, structure and capital. | source-verified |
| Effective | Field becomes occupied; `plant_field` on it is refused. | source-verified |
| Observable/recoverable | `get_field_status`/`get_perennial_status` show block. | source-verified |
| Settled/durable | Capital posted once; structure in NAV. | source-verified |
| Repeatable/economical | Duplicate establishment rejected; unique block/structure ids. | source-verified |

## Complete trace

- **Public tool / action and schema:** `establish_perennial_block` (`fieldId`, profile, training system).
- **Registration and availability predicate:** `perennialBlockToolEntries`; field occupancy and catalog profile.
- **Handler:** `establishBlock` validates training factor, posts capital, creates block + structure.
- **Engine mutation:** Block record and structure persist; field occupancy set.
- **Scheduler / Night caller:** None at establishment; care windows Night-derived.
- **Persisted state and invariants:** `PerennialBlockState` and `assertExpansionState`.
- **Observation / alert:** Block status and establishment cost observable.
- **Ledger / NAV / settlement:** Capital posts once; `perennialBlockValueCents` in NAV.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#establishBlock / #TRAINING_SYSTEM_FACTORS / #perennialBlockValueCents; src/farmbench/engine/state/field-state.ts#PerennialBlockState; src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries.

## Positive path

Establish a priced block with a valid training system; assert capital posting, structure id and `plant_field` refusal on the field.

## Negative / guard path

Establish on an occupied field or with an invalid training system; assert specific rejection with unchanged ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
