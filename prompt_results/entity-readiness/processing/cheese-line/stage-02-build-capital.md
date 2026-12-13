# Stage 2 - Build and capital

**Prompt claim.** Verify `buildProcessingLine` charges 9,000,000c from state, creates a NAV-bearing structure with an idempotence guard, and that a failed build posts nothing.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `build_processing_line` at `src/farmbench/tools/registry/value-added-processing.ts:85-107` | source-verified | PASS |
| Kind resolved from caller, validated | handler reads `kind`/`lineKind`, `isProcessingLineId` (`:96-100`) | source-verified | PASS - `UNKNOWN_PRODUCT` for an unpublished kind |
| Repeat build refused before posting | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` (`:657-659`) returns `ALREADY_INSTALLED` | source-verified | PASS |
| Six-line cap | `:660-662` returns `RECORD_CAP_EXCEEDED` | source-verified | PASS |
| Cash gate | `:663-665` returns `INSUFFICIENT_FUNDS` when `state.finance.cashCents < capitalCents` | source-verified | PASS |
| Capital charged from state | ledger entry debits `equipment` and credits `cash` for 9,000,000 (`:667-683`); cash recomputed from the ledger (`:698-701`) | source-verified | PASS |
| NAV-bearing structure | `StructureState` appended with `capacity: 120`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: 9,000,000` (`:684-691`, `:694-697`) | source-verified | PASS - `computeNav` prices `state.structures` at `structureNavBasisCents` (`scoring.ts:824-831`, `:449-466`) |
| Failed build posts nothing | every failure returns `{ok:false}` and the tool returns the original `state` (`tools/registry/value-added-processing.ts:101-104`) | source-verified | PASS - no ledger or structure mutation on failure |
| Line record persisted | `extendedSystems.valueAdded.lines` appended with id `VAL-cheese-<year>-<day>-<n>` (`:706-714`) | source-verified | PASS |
| Idempotent id | id includes `lines.length + 1` (`:666`); a failed build does not consume it | source-verified | PASS |
| Invariant | `assertValueAddedState` rejects duplicate line ids, unknown kinds and over-cap collections (`invariants-extra.ts:941-993`) | source-verified | PASS |

## Trace

`build_processing_line` -> `buildProcessingLine(state, kind, clock)` -> guard chain (`ALREADY_INSTALLED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`) -> `postLedgerEntry` (equipment debit / cash credit) -> one `StructureState` in `structures[]` -> one `ProcessingLineState` in `extendedSystems.valueAdded.lines[]`. The structure and the line share the same `id`, so `get_value_added_status` can join `line.id` to `structures` for resale. `computeNav` counts the structure once in the `structures` bucket; the ledger `equipment` account is not separately summed into NAV, so capital is not double-counted.

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:57` "building a line posts capital and adds a NAV-bearing structure".

## Findings

None specific to this stage. (The line's resale readout exists, and `sell_structure` can sell the NAV-bearing structure - see CL-12: the line record is not removed.)
