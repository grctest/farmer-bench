# Stage 2 - Build and capital

**Prompt claim.** Verify `buildProcessingLine` charges 3,200,000c from state, creates a NAV-bearing structure with an idempotence guard, and that a failed build posts nothing.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `build_processing_line` (`tools/registry/value-added-processing.ts:85-107`) | source-verified | PASS |
| Kind validated | `isProcessingLineId` (`:96-100`) -> `UNKNOWN_PRODUCT` | source-verified | PASS |
| Repeat build refused first | `value-added-processing.ts:657-659` -> `ALREADY_INSTALLED` | source-verified | PASS |
| Six-line cap | `:660-662` -> `RECORD_CAP_EXCEEDED` | source-verified | PASS |
| Cash gate | `:663-665` -> `INSUFFICIENT_FUNDS` | source-verified | PASS |
| Charge from state | equipment debit / cash credit 3,200,000 (`:667-683`), cash recomputed (`:698-701`) | source-verified | PASS |
| NAV-bearing structure | `StructureState` capacity 240 kg/day, resale 3,200,000 (`:684-697`) | source-verified | PASS - counted once in `computeNav` (`scoring.ts:824-831`) |
| Failed build posts nothing | handler returns original state (`tools/registry/value-added-processing.ts:101-104`) | source-verified | PASS |
| Persisted line record | `extendedSystems.valueAdded.lines` (`:706-714`) | source-verified | PASS |
| Invariant | `assertValueAddedState` (`invariants-extra.ts:941-993`) | source-verified | PASS |

## Trace

`build_processing_line` -> `buildProcessingLine` -> guard chain -> ledger -> `structures[]` -> `lines[]`. The structure id equals the line id, so status joins resale value; the `equipment` ledger account is not separately counted in NAV, so there is no double count.

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:57`.

## Findings

None specific to this stage.
