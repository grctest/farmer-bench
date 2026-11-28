# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

## Claim under audit

Verify nightly decay, price transmission and cooler capacity.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `sell_*` |
| Registration + availability predicate | info + market registry |
| Handler | crop-quality.ts#advanceStoredCropQuality:1019-1079; storage-logistics.ts:371; infrastructure-assets.ts:134-147 |
| Engine mutation | Lot grade/value decay nightly |
| Scheduler / Night caller | Night tick |
| Persisted state + invariants | Lot holdingTempC/holdingRhPct |
| Observation / alert | Alerts on grade loss |
| Ledger / NAV settlement | Spoilage reduces cash |
| Exact source symbols | crop-quality.ts:1019-1079; drying.ts:445 (bunches refused) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Nightly stem decay live | crop-quality.ts:1019-1079 | source-verified | PASS |
| 2 | Decay reaches lot value | crop-quality.ts:1057-1072 | source-verified | PASS |
| 3 | Oilseed self-heating not applied to flowers | drying.ts:445; grain-handling.json ornamental profile | source-verified | PASS |
| 4 | Cooler capacity gate absent | infrastructure-assets.ts:134-147 | source-verified | GAP — OS-01 |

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

- **OS-01 (Medium, open)** — No cooler asset kind or bunch-capacity gate; warm-held stems price only after decay

## Stage verdict

Stage 11 verdict: decay/price loop live; cooler capacity gap (OS-01).
