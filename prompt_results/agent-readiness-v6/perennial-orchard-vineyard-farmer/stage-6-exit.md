# Stage 6 — Exit

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`remove_perennial_block`: field release, structure removal, salvage cash/ledger basis, and repeat establishment without duplicate IDs or residual NAV.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` order 150.7 | `field_work`, `M/A/E`, one registration |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS` | `fieldId/field_id` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | string typing only |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` remove invoke | passes fieldId and clock |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | strips `perennialBlock` from field, filters structure `PERENNIAL-<fieldId>` |
| Scheduler / Night caller | none (synchronous) | — |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#PerennialBlockState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | field returns to annual-eligible shape |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | field/structure reads reflect release |
| Ledger / NAV / scoring | `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | cash debit / equipment credit of full basis |

## Positive path

`removeBlock` recomputes `salvageValueCents` with the same profile/cost-factor formula used at establishment, restores the field without `perennialBlock`, removes the structure by `blockStructureId(fieldId)`, and posts a balanced cash/equipment ledger entry; returns `removedStructureId` and `salvageValueCents`. Because both establishment and removal use `perennialBlockValueCents` at condition-independent full basis, re-establishment on the freed field regenerates the same `PERENNIAL-<fieldId>` id with no residual structure.

## Negative / guard path

`UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`. Rejection leaves state unchanged. No double recovery path exists because the same structure id is removed on exit.

## Findings

No stage-specific finding.
