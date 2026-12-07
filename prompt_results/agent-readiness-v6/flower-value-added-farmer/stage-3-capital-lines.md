# Stage 3 — Capital lines

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `build_postharvest_line` and `build_processing_line`; `POSTHARVEST_LINES`, `PROCESSING_LINES`, catalog kind validation, capital postings, NAV-bearing structures, unique line ids, daily capacity and cash prerequisites.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `build_processing_line` (`src/farmbench/tools/registry/value-added-processing.ts:76-95`); `build_postharvest_line` in `src/farmbench/engine/postharvest.ts:356` | source-verified |
| Reachable | Yes | phase `M/A/E`; cash prerequisite checked before posting | source-verified |
| Executed | Yes | `buildProcessingLine` (`src/farmbench/engine/value-added-processing.ts:542`) | source-verified |
| Effective | Yes | one line per kind, six-line cap, ledger debit equipment / credit cash, NAV-bearing structure appended | source-verified |
| Observable/recoverable | Yes | `ALREADY_INSTALLED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_PRODUCT` | source-verified |
| Settled/durable | Yes | structure carries `resaleValueCents: capitalCents` and capacity | source-verified |
| Repeatable/economical | Yes | `ALREADY_INSTALLED` guard runs before the ledger posting (`value-added-processing.ts:552-560`) | source-verified |

## Stage trace

- Tool/schema: `build_processing_line` (`kind`/`lineKind`), `build_postharvest_line`.
- Registration/availability: `TOOL_REGISTRY` → `availableToolsForState`.
- Handler: `valueAddedToolEntries` → `buildProcessingLine`.
- Engine mutation: `structures` append, `extendedSystems.valueAdded.lines` append, ledger posting.
- Scheduler/Night: capacity used by `processValueAddedBatch`; night aging by `advanceProcessingNight`.
- Persisted state/invariants: `assertValueAddedState` (`invariants-extra.ts:846`).
- Observation/alert: line list in `get_value_added_status`.
- Ledger/NAV: `postLedgerEntry` (`src/farmbench/engine/ledger.ts:147`); structure valued by NAV.

## Notes

Bouquet, wreath and dried-flower line kinds are in `PROCESSING_LINES` (`value-added-processing.ts:157-195`), so capital lines for this persona are reachable. Line ids are `VAL-<kind>-<year>-<day>-<n>` (line 561), unique per kind.

**Result: functional.**
