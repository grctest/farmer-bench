# Stage 2 — Establishment

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`establish_perennial_block`; eligible field, catalog exclusion, training-system validation, capital posting, block/structure ids, NAV effect, and refusal of annual `plant_field` on the occupied field.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration with required field/crop/training args. | `src/farmbench/tools/registry/perennial-blocks.ts:141-240`; `perennial-blocks.ts#establishBlock` | source-verified | Pass |
| Reachable | Field eligibility and catalog exclusion checked; training system validated against profile. | `perennial-blocks.ts#establishBlock:189-226`; `TRAINING_SYSTEM_FACTORS` | source-verified | Pass |
| Executed | Handler calls engine establishment, posts capital and creates block + structure with unique ids. | `perennial-blocks.ts#establishBlock`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | `perennialBlockValueCents` and structure basis persist; field occupancy blocks annual planting. | `perennial-blocks.ts#perennialBlockValueCents`; `tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Pass |
| Observable / recoverable | Invalid field/crop/training returns specific rejection without mutation. | `perennial-blocks.ts#establishBlock` | source-verified | Pass |
| Settled / durable | Capital posted once; block/structure ids unique and invariant-checked. | `state/invariants-extra.ts#assertExpansionState`; `state/field-state.ts#PerennialBlockState` | source-verified | Pass |
| Repeatable / economical | Second block on another field structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `establish_perennial_block` (fieldId, cropId, trainingSystem).
- **Registration / availability predicate:** field ownership/eligibility; profile and training factor validation.
- **Handler:** `establishBlock` writes block record and structure; capital debited.
- **Engine mutation:** field block state, structure, ledger persisted.
- **Scheduler / Night caller:** care windows advance in Night/tick.
- **Persisted state / invariants:** block record validated; duplicate establishment rejected.
- **Observation / alert:** establishment and next-care notices.
- **Ledger / NAV / settlement:** structure and perennial stand value in NAV via `crop-valuation.ts#perennialStandValueCents`.

## Positive path

Establish a priced block with a valid training system; assert block/structure ids, capital posting and NAV effect.

## Negative / guard path

Establish on an occupied/ineligible field or with an invalid training system; assert typed rejection with unchanged state.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Historical stage analysis above is retained; no runtime probe was run.
