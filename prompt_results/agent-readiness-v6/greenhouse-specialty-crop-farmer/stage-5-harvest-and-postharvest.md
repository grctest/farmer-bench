# Harvest and postharvest — greenhouse specialty crop farmer

**Verdict: Partially functional — capacity/provenance under-observed (GRH-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status` | registries live | source-verified |
| Executed | `buildPostharvestLine:321`, `processHarvestLot:398` | consumes source lot, mints `*-GRADED` | source-verified |
| Economics | daily capacity, labor/energy, trim loss, grade-table pricing | live | source-verified |
| Provenance | no `confirmLotId` guard for ambiguous lots (GRH-04) | hidden | source-verified |
| Capacity view | no `pendingRawLb`/`capacityLbPerDay`/`projectedProcessingDays` (GRH-04) | hidden | source-verified |

## Trace

Postharvest lines consume raw lots and mint positive graded lots with grade-table pricing; capacity projection and lot-confirmation guard are missing (GRH-04 Medium).

## How to fix

Add `pendingRawLb`/`capacityLbPerDay`/`projectedProcessingDays` to status and require `confirmLotId` for ambiguous processing.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — GRH-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
