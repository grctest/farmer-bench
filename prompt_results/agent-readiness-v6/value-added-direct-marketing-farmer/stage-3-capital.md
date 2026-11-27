# Stage 3 — Capital

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `build_postharvest_line` (`crop-animal-expansion.ts`), `build_processing_line` (`value-added-processing.ts`) — one entry each (source-verified) |
| Reachable | Pass | Catalog `PROCESSING_LINES`/`POSTHARVEST_LINES` kinds, cash prerequisite (source-verified) |
| Executed | Pass | `buildProcessingLine` posts `equipment` debit / `cash` credit and appends a NAV-bearing structure (source-verified) |
| Effective | Pass | `capacityKgPerDay`, `condition:100`, `resaleValueCents:capitalCents` persisted on the line/structure (source-verified) |
| Observable/recoverable | Pass | `UNKNOWN_PRODUCT`, `ALREADY_INSTALLED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` codes (source-verified) |
| Settled/durable | Pass | Structures included in `scoring.ts#computeDetailedNav` structures bucket (`:344,559-610`) (source-verified) |
| Repeatable/economical | Pass | One owned line per kind; a repeat build is rejected without a second capital posting (source-verified) |

## Trace

`PROCESSING_LINES` (`engine/value-added-processing.ts:44`) publishes capital, capacity, labour/energy, yield ratio, shelf life, grade, input id/aliases and engine sale price per kind. `buildProcessingLine` (`:502`) rejects duplicate kinds before any mutation, posts capital and creates a `StructureState` with `resaleValueCents`. `assertValueAddedState` (`invariants-extra.ts:863`) is live via `invariants.ts:133`. No runtime probe was run.
