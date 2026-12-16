# Stage 4 - Mechanical control

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `start_work_order operation=weed tool=weeder|hoe` + activation |
| Reachable | Pass - attachment, crop/stage eligibility |
| Executed | Pass (source) - tool decision at completion |
| Effective | Pass (source) - seedbank reduced by `mechanicalSeedbankAfter` |
| Observable/recoverable | Pass - `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL` |
| Settled/durable | Pass (source) - charges dedupe on order ids |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Tool/stage/crop decision | `src/farmbench/engine/application-constraints.ts#weedToolDecision` | SV |
| Economics: weeder 800c/0.4h, hoe 1,400c/0.6h, herbicide 2,800c/0.1h | `#WEED_TOOL_ECONOMICS` | SV |
| Charges post through agronomy with order dedupe | `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `#weedChargeOrderTag`, `#ledgerRecordsWeedOrder` | SV |
| Mechanical seedbank effect | `src/farmbench/engine/crop-operations.ts:1780-1797` | SV |
| Large weeds are refused mechanically (scenic drive would spread seed) | `weedToolDecision` (`WEED_TOO_LARGE_FOR_MECHANICAL`) | SV |

## Trace

- Tool: `start_work_order`, `activate_work_order`.
- Availability: attachment, eligible crop/stage.
- Handler mutation: seedbank, charges.
- Night: agronomy.
- Persisted state: work order and ledger.
- Observation: decision detail.
- Ledger/NAV: weeder/hoe cost.
- Rejection/recovery: choose another tool or spray.

## Notes

Failed-pass seed spread is represented by the refusal for large weeds and the reduced efficacy for the wrong stage.
