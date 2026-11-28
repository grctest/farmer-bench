# Stage 7 — Growth and monitoring

## Claim under audit

Verify stand advance, stand age and grade observation across years.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` |
| Registration + availability predicate | observability registry, phase * |
| Handler | phenology.ts#advanceStandDayWithClimate; crop-quality.ts#alfalfaStandAgeFactor:534 |
| Engine mutation | Stand gddAccrued/stage/cumulativeQuality mutate |
| Scheduler / Night caller | Night tick advances stand |
| Persisted state + invariants | Stand plantingYear; alfalfaStandAgeFactor |
| Observation / alert | get_field_status publishes age/stage/stress |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | phenology.ts; crop-quality.ts:534-537,857-879; crop-zones.ts:144 (1,000) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Per-cut stand advance uses 1,000 GDD | crop-zones.ts:144 | source-verified | PASS |
| 2 | Stand-age factor is live | crop-quality.ts:534,550; :1623 | source-verified | PASS |
| 3 | Published decay rate is 8%, source uses 12% | crop-quality.ts:536 vs prompt | source-verified | GAP — AF-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | AF-01 |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **AF-01 (Medium, open)** — Stand-age decay is 12%/year in source, 8%/year in the prompt

## Stage verdict

Stage 7 verdict: perennial stand persistence is live; magnitude drift is AF-01.
