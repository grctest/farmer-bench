# Stage 3 — Capital lines

**Verdict: fully functional.** Postharvest and processing lines validate catalog kinds, post capital once, get unique ids and persist as NAV-bearing assets with daily capacity.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `build_postharvest_line`, `build_processing_line` (`valueAddedToolEntries`) | source-verified |
| Reachable | pass | cash prerequisite; valid line kind | source-verified |
| Executed | pass | `buildProcessingLine` (`value-added-processing.ts`), `buildPostharvestLine` (`postharvest.ts`) | source-verified |
| Effective | pass | `PROCESSING_LINES` capital, capacity, labour, energy, yield, shelf life; unique line ids; `MAX_PROCESSING_BATCHES` | source-verified |
| Observable | pass | status lists lines and capacity |
| Settled/durable | pass | capital posted once to ledger/cash; `assertValueAddedState` invariant | source-verified |

## Trace

- Engine: `PROCESSING_LINES` (56), `buildProcessingLine`, `buildPostharvestLine` (`postharvest.ts`), `assertValueAddedState` (`invariants-extra.ts`).
- Persisted state: processing lines with ids and capacity.
- Ledger/NAV: capital debit, cash credit; line value in NAV through structures/assets.

## Notes

Line kinds are validated against the engine register, so a caller cannot invent a line. Flower lines are ordinary members of the same register.
