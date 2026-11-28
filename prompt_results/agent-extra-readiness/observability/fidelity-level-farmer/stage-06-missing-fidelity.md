# Stage 6 — Missing fidelity

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS for `Observation`; LOW structural risk for generic read data..

## What works
- `missing` removes records from fields/herds/workOrders/notices and reconciles the paired view fields: `fieldCount`, `workOrderIds`, `workOrderCount`, `noticeCount` (`observability.ts` 240–272).
- Runtime probe: notices 100 -> 79 with `noticeCount: 79`; fields/herds/workOrders unchanged in the sampled run but their count fields track the removed arrays.

## What is broken / missing for an AI agent
- `applyAgentObservability`/`projectValue` (375–380) removes records from `MISSING_RECORD_KEYS` arrays in arbitrary read data without adjusting sibling `total`/`count` fields, so a read-tool result carrying both can desync. Not observed in the main observation, whose top-level counts are reconciled.

## How to fix
- After filtering in `projectValue`, recompute any sibling `*Count`/`total` fields for that array, or mark such fields as view-only in the projection notes.

## Evidence
- source-verified: `runner/observability.ts#applyObservability` (240–272) vs `#projectValue` (375–380).
- runtime-probed: main observation counts matched filtered arrays on seed 1.

## Stage verdict
PASS for `Observation`; LOW structural risk for generic read data.
