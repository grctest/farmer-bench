# Stage 2 — Build and capital

Gate result: **Pass for the first build; state defect on the recovery path (FRZ-01)**.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Build tool exists | `build_processing_line` (`src/farmbench/tools/registry/value-added-processing.ts:94`), domain `field_work`, phase `M/A/E` | source-verified |
| Capital charge | `buildProcessingLine` (`value-added-processing.ts:785`): ledger debit `structures` 5,600,000 cents / credit `cash`, then `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified |
| Idempotence guard | `if (lines.some(line => line.kind === kind)) return { ok: false, code: 'ALREADY_INSTALLED' }` before the ledger posting | source-verified |
| Line cap | `if (lines.length >= MAX_PROCESSING_LINES) return RECORD_CAP_EXCEEDED` (before ledger) | source-verified |
| Cash check | `if (state.finance.cashCents < profile.capitalCents) return INSUFFICIENT_FUNDS` (before ledger) | source-verified |
| Failed build posts nothing | all refusals occur before `postLedgerEntry`; refusal branch returns the original `state` | source-verified |
| NAV-bearing structure | appends a `StructureState` `{ id, name, capacity 300, capacityUnit 'kg/day', condition 100, resaleValueCents: 5_600_000 }` | source-verified |
| Single NAV count | `src/farmbench/engine/scoring.ts#collectRawSums` counts `structures` once via `structureNavBasisCents`; the line row itself is not counted | source-verified |
| Structure sale blocked while line installed | `src/farmbench/tools/registry/structures.ts` `valueAddedLineForStructure` returns `inUse` with enabling `decommission_processing_line` | source-verified |
| `lineHighWater` persisted by build | `buildProcessingLine` writes `lineHighWater: nextLineSequence` | source-verified |
| `lineHighWater` survives a batch | **NO** — `processValueAddedBatch` rebuilds `valueAdded` without `lineHighWater` (FRZ-01) | source-verified |

## Trace

- **Public tool/action**: `build_processing_line`, args `kind` or `lineKind`
  (`stringArgAny`), validated through `isProcessingLineId`.
- **Registration**: order 144.2, `valueAddedToolEntries`, one entry.
- **Availability predicate**: phase `M/A/E`; no state gate; `kind` must be a published line id.
- **Handler**: `src/farmbench/tools/registry/value-added-processing.ts:94-115` → `buildProcessingLine`.
- **Engine mutation**: `buildProcessingLine` appends to `state.structures` and
  `state.extendedSystems.valueAdded.lines`, posts the ledger entry, and moves cash.
- **Scheduler/Night caller**: none — immediate purchase (not a work order).
- **Persisted state/invariants**:
  - line id format `VAL-<kind>-<yearIndex>-<day>-<sequence>`; the same id is the structure id;
  - `assertStructures` (in `assertStateInvariants`) rejects duplicate structure ids;
  - `assertValueAddedState` validates the six-line cap, line-kind membership and id uniqueness.
- **Observation/alert**: `get_value_added_status` `lines[]` reports capacity, used-today,
  `resaleValueCents` and `resaleSettlement`; no build-complete alert is required.
- **Ledger/NAV**: debit `structures` / credit `cash` for 5,600,000; the structure lands in
  the NAV `structures` bucket at 5,600,000 (condition 100).

## Recovery-path defect (FRZ-01)

`buildProcessingLine` persists `lineHighWater` so a decommissioned line can be rebuilt
without reusing a retained structure id. Every `processValueAddedBatch` replaces the
`valueAdded` object without spreading `...valueAdded`, so `lineHighWater` is dropped after
the first batch. Sequence that then crashes the next tick:

1. `build_processing_line kind=freezing` → `VAL-freezing-0-5-1`, `lineHighWater = 1`;
2. `process_value_added_batch` → `lineHighWater` dropped;
3. `decommission_processing_line` → line removed, structure row retained;
4. `build_processing_line kind=freezing` on the same day → `nextLineSequence = 1` →
   id `VAL-freezing-0-5-1` again → duplicate structure id;
5. `runTick` → `assertStateInvariants` → `assertStructures` throws.

See `findings-and-fixes.md` FRZ-01 for fix and regression scenarios.
