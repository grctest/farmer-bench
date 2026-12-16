# Stage 3 - Capital

Goal: `build_postharvest_line` and `build_processing_line` with catalog kind validation, capital postings, NAV-bearing structures, daily capacity, unique line ids, condition/resale and cash prerequisites.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | both build actions registered in `cropAnimalExpansionToolEntries` / `valueAddedToolEntries` | committed-artifact |
| Reachable | pass | needs cash and no existing line of that kind | committed-artifact |
| Executed | pass | `buildProcessingLine` (739) posts capital and appends a NAV-bearing structure | source-verified (symbol) |
| Effective | pass | a second build of the same kind is refused with `ALREADY_INSTALLED` **before** the ledger posting | committed-artifact |
| Observable / recoverable | pass | status shows line ids, capacity, aging and sale preview | committed-artifact |
| Settled / durable | pass | capital posts once; structures carry condition and resale | committed-artifact |

## Trace

- Tools: `build_postharvest_line`, `build_processing_line`.
- Owner symbols: `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` (739), `#PROCESSING_LINES` (56); `src/farmbench/engine/postharvest.ts#buildPostharvestLine`.
- Ledger/NAV: capital to structure asset and cash.

## Findings

None.
