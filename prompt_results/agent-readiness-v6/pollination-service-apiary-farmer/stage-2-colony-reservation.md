# Stage 2 - Colony reservation

Goal: `activePollinationContractColonyIds` reserves living colonies onto the field and frees them on cancellation; a record without a colony move is a finding.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | acceptance through `manageApiaryContracts`; reservation read by `bees.ts#isColonyReservedForPollination` consumers | committed-artifact |
| Reachable | pass | needs enough living colonies; `requireStandPlan` blocks reserved colonies without a stand plan | committed-artifact |
| Executed | pass | acceptance writes `colonyIds` and `apiarySeams` entries `{colonyId, fieldId}`; cancellation releases them with a once-keyed deposit refund (resolved F100-02) | committed-artifact |
| Effective | **partial** | while reserving seams, the handler skips any offer with no `fieldId` (`registry-apiary-contracts.ts:509 if (offer.fieldId === undefined) continue;`), so a calendar-fallback contract can hold colonies without a field seam and delivery cannot be recorded | source-verified |
| Observable / recoverable | pass | `inspect_contracts` reports status and settlement kind; cancel is available | committed-artifact |
| Settled / durable | pass | `activePollinationContractColonyIds` counts only accepted contracts inside their day window (`src/farmbench/engine/bees.ts:761-777`) | source-verified |

## Trace

- Owner symbols: `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` (761), `#isColonyReservedForPollination` (780); `registry-apiary-contracts.ts:502-517` seam writing.
- Persisted state: contract `colonyIds`, `apiarySeams`.
- Invariants: accepted contracts may not overlap the same colony in one season; only accepted contracts must name live colonies.

## Findings

- **PS-01 (Low)** a calendar-fallback contract (no field stand bloom window) reserves colonies but carries no `fieldId`, so delivery cannot be recorded. See `findings-and-fixes.md`.
