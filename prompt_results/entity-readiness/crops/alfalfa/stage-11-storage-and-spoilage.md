# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

## Claim under audit

Verify hay moisture clock and that spoilage flows to price.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `sell_*` |
| Registration + availability predicate | info + market registry |
| Handler | crop-quality.ts#advanceStoredCropQuality:1005; drying.ts#safeStorageMoisture |
| Engine mutation | Lot value/grade/quantity decay |
| Scheduler / Night caller | Night tick |
| Persisted state + invariants | Lot storageQuality; holding hours 24–48 |
| Observation / alert | Alerts/wet-bale notice |
| Ledger / NAV settlement | Spoilage reduces valueCents then cash |
| Exact source symbols | crop-quality.ts:1005+; drying.ts; grain-handling.json:205-216 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Stored-quality decay is live | crop-quality.ts:1005+ | source-verified | PASS |
| 2 | Hay profile uses 24–48 h holding | grain-handling.json:216 | source-verified | PASS |
| 3 | Wet-baling is not a hard rejection in the read paths | crop-quality.ts:870-879 | source-verified | GAP — AF-04 |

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

- **AF-04 (Medium, open)** — Stand-age decay reaches the hay quality overlay but wet-baling combustion is advisory in the paths read

## Stage verdict

Stage 11 verdict: decay live; combustion gate missing in read paths (AF-04).
