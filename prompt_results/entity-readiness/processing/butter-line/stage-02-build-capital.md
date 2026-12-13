# Stage 2 - Build and capital

**Prompt claim.** Verify `buildProcessingLine` charges 4,500,000c from state, creates a NAV-bearing structure with an idempotence guard, and that a failed build posts nothing.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `build_processing_line` (`tools/registry/value-added-processing.ts:85-107`) | source-verified | PASS |
| Kind validated | `kind`/`lineKind` -> `isProcessingLineId`, else `UNKNOWN_PRODUCT` (`:96-100`) | source-verified | PASS |
| Repeat build refused before posting | `value-added-processing.ts#buildProcessingLine` `:657-659` -> `ALREADY_INSTALLED` | source-verified | PASS |
| Six-line cap | `:660-662` -> `RECORD_CAP_EXCEEDED` | source-verified | PASS |
| Cash gate | `:663-665` -> `INSUFFICIENT_FUNDS` when cash < 4,500,000 | source-verified | PASS |
| Capital charged from state | `postLedgerEntry` equipment debit / cash credit 4,500,000 (`:667-683`), cash recomputed (`:698-701`) | source-verified | PASS |
| NAV-bearing structure | `StructureState` with capacity 180 kg/day, condition 100, resale 4,500,000 (`:684-697`) | source-verified | PASS - counted once in `computeNav` structures (`scoring.ts:824-831`) |
| Failed build posts nothing | handler returns original state on `{ok:false}` (`tools/registry/value-added-processing.ts:101-104`) | source-verified | PASS |
| Line record persisted | `extendedSystems.valueAdded.lines` (`:706-714`) | source-verified | PASS |
| Invariant | `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |

## Trace

`build_processing_line` -> `buildProcessingLine` -> guard chain -> ledger posting -> `structures[]` append -> `lines[]` append. The structure id equals the line id (`VAL-butter-<year>-<day>-<n>`), so status can join resale value. The `equipment` ledger account is not separately included in `computeNav`, so the 4,500,000 is counted once, through the structure's resale basis.

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:57`.

## Findings

None specific to this stage.
