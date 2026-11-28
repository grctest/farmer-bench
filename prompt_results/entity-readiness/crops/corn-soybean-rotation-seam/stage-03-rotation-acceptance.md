# Stage 3 — Rotation acceptance

## Claim under audit

Verify rotationAcceptance and plantingRotationQuality are live and the +2% claim.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / `get_field_status` |
| Registration + availability predicate | planting registry |
| Handler | field-history.ts#rotationAcceptance:107-157 / #plantingRotationQuality:549-565; crop-quality.ts:606-611 |
| Engine mutation | Stand initialQuality mutates |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | Field history + initialQuality |
| Observation / alert | get_field_status publishes acceptance |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | field-history.ts:107-157,549-565; crop-quality.ts:582-616 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | rotationAcceptance is live in zoned planting | crop-zones.ts:1113 | source-verified | PASS |
| 2 | Penalty-only factor, never >1 | field-history.ts:156 | source-verified | GAP — CS-02 |
| 3 | Separate +2% legume successor quality exists | crop-quality.ts:606-611 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CS-02 (Medium, open)** — Rotation acceptance gives only a penalty; no absolute legume establishment bonus

## Stage verdict

Stage 3 verdict: acceptance works relatively; absolute bonus is absent.
