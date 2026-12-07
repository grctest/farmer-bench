# Stage 3 - Capital

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `build_processing_line` (`value-added-processing.ts:77`), `build_postharvest_line` (`crop-animal-expansion.ts:75`) | source-verified |
| Reachable | Pass | cash prerequisite and one-line-per-kind guard (`value-added-processing.ts:552-560`) | source-verified |
| Executed | Pass | `buildProcessingLine` / `buildPostharvestLine` mutate structures and ledger | source-verified |
| Effective | Pass | line kind drives capacity, labour, energy and yield (`PROCESSING_LINES`, `value-added-processing.ts:55-196`) | source-verified |
| Observable/recoverable | Pass | `ALREADY_INSTALLED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_PRODUCT` | source-verified |
| Settled/durable | Pass | structure appended to `state.structures` with resale value, so NAV counts it | source-verified |
| Repeatable | Pass | up to `MAX_PROCESSING_LINES = 6` distinct kinds; one per kind | source-verified |

## Trace

- **Tool/schema:** `build_processing_line` (`kind|lineKind`), `build_postharvest_line` (`kind`).
- **Registration/availability:** `valueAddedToolEntries`, `cropAnimalExpansionToolEntries`.
- **Handler:** `build_processing_line` validates `isProcessingLineId` (`value-added-processing.ts:86-88`).
- **Engine mutation:** capital debit `equipment` / credit `cash` (`value-added-processing.ts:562-578`); unique line id `VAL-${kind}-${year}-${day}-${n}` (`561`).
- **Scheduler/Night:** structure wear is handled by the shared structure-wear Night pass.
- **Persisted state/invariants:** `extendedSystems.valueAdded.lines`, `state.structures`; `assertValueAddedState`.
- **Observation/alert:** `get_value_added_status` lists lines and profiles.
- **Ledger/NAV:** capital posted once; NAV-bearing structure with `resaleValueCents`.
- **Source symbols:** `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `#PROCESSING_LINES`, `src/farmbench/engine/postharvest.ts#buildPostharvestLine`.
- **Evidence class:** source-verified.

Fully functional.
