# Stage 2 — Build and capital

## Question

Does `buildProcessingLine` charge 9,000,000¢ from state, create a NAV-bearing structure
with an idempotence guard, and post nothing on a failed build?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Exposed | `build_processing_line` (`tools/registry/value-added-processing.ts:94`), order 144.2 | source-verified | exactly one registry entry; no alias/placeholder shadow |
| Schema | generated from `COMMON_TOOL_ARG_KEYS`; reads `kind`/`lineKind` | source-verified | admits `kind` and `lineKind`; no required alternative declared (F-05) |
| Availability | `availableToolsForState` | source-verified | available in M/A/E to every farm (no predicate, no prerequisite) |
| Handler | `valueAddedToolEntries` → `isProcessingLineId` → `buildProcessingLine` | source-verified | unknown kind → `UNKNOWN_PRODUCT` with unchanged state |
| Idempotence | `line.kind === kind` guard (`value-added-processing.ts:798`) | source-verified | a second cheese build returns `ALREADY_INSTALLED` before any ledger post |
| Six-line cap | `lines.length >= MAX_PROCESSING_LINES` (`:801`) | source-verified | returns `RECORD_CAP_EXCEEDED` before mutation |
| Cash guard | `state.finance.cashCents < profile.capitalCents` (`:804`) | source-verified | returns `INSUFFICIENT_FUNDS`; no ledger entry |
| Capital charge | `postLedgerEntry` `:817` | source-verified | structures debit 9,000,000¢ / cash credit 9,000,000¢; `finance.cashCents` recomputed from the ledger |
| NAV structure | `StructureState` `:827` | source-verified | id `VAL-cheese-<year>-<day>-<seq>`, `capacity: 120`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: 9,000,000` |
| NAV | `scoring.ts` `structureNavBasisCents` / `computeNav` | source-verified | structure contributes once to `structures`; holding par 9,000,000¢; forced-liquidation haircut 0.5 |
| Structure-sale guard | `tools/registry/structures.ts:86` `valueAddedLineForStructure` | source-verified | `sell_structure` refuses while the line is installed, naming `decommission_processing_line` |
| Failed build posts nothing | early returns before `postLedgerEntry`; handler returns original `state` | source-verified | failed calls cannot move cash, structures, ledger or lines |
| Persisted state | `extendedSystems.valueAdded.lines` + `lineHighWater` | source-verified | high-water is monotone so a decommissioned id is never reused |
| Invariant | `assertValueAddedState` | source-verified | rejects `lines.length > 6`, duplicate/empty line ids, unknown kinds, non-integer `lineHighWater` |
| Observation | `get_value_added_status` lines → `resaleValueCents` + `auctionSettlement`; `buildObservation().valueAdded` | source-verified | capacity, usedToday, remaining, capital, labour/energy rate published |
| Ledger/NAV settlement | `accountBalanceCents(ledger, 'cash')` | source-verified | cash derivation is the one post; NAV reads `structures` and cash |

## Trace

1. `invokeTool` → `validateToolArgs` (generated schema) → `invokeToolCore` → handler.
2. Handler: `stringArgAny(input, 'kind', 'lineKind')`; `isProcessingLineId(kind)`; else
   `buildProcessingLine(state, kind, state.clock)`.
3. `buildProcessingLine`: `ALREADY_INSTALLED` (one owned line per kind) → `RECORD_CAP_EXCEEDED`
   (6-line cap) → `INSUFFICIENT_FUNDS` → high-water id → ledger post → structure + line append.
4. Night caller: none needed — build is a synchronous mutation.
5. Observation: `get_value_added_status` returns the line row and resale; `buildObservation`
   exposes `valueAdded.lines` with capacity and remaining kg.
6. Ledger/NAV: one post (structures debit / cash credit), and `computeNav` prices the structure
   from persisted `resaleValueCents` / `condition`.
7. Invariants: `assertSummaryInvariants` on every tick and `assertStateInvariants` on the Night
   close; the full hub includes `assertValueAddedState`.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- No duplicate registration; a repeat build is refused; a failed build mutates nothing.

