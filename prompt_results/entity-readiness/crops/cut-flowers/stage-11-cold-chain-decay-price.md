# Stage 11 — Cold chain: ideal conditions, decay by condition, decay-to-price

## Claim under audit

Verify nightly bunch decay is persisted and reaches settled price; check cooler capacity.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `sell_*` |
| Registration + availability predicate | info + market registry |
| Handler | crop-quality.ts#advanceStoredCropQuality:1019-1079; flower-quality.ts#advanceFlowerQuality; storage-logistics.ts#storageCapacityAvailable:371 |
| Engine mutation | Lot grade/quantity/valueCents decay nightly |
| Scheduler / Night caller | Night tick |
| Persisted state + invariants | Lot storageQuality.holdingTempC/holdingRhPct |
| Observation / alert | Alerts on vase-life loss |
| Ledger / NAV settlement | Spoilage reduces lot value then cash |
| Exact source symbols | crop-quality.ts:1019-1079; flower-quality.ts; infrastructure-assets.ts:134-147 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Nightly vase-life decay is live | crop-quality.ts:1019-1079 | source-verified | PASS |
| 2 | Warm/RH conditions change decay rate | crop-quality.ts:1040-1049 | source-verified | PASS |
| 3 | Decay flows into lot value | crop-quality.ts:1057-1072 | source-verified | PASS |
| 4 | Cooler asset kind or bunch capacity gate | infrastructure-assets.ts:134-147; storage-logistics.ts:371 | source-verified | GAP — CF-01 |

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

- **CF-01 (Medium, open)** — No cooler asset kind or bunch-capacity gate for the cold chain

## Stage verdict

Stage 11 verdict: decay/price loop live; cooler capacity missing (CF-01).
