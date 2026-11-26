# Stage 4 — Control decision and economics — `herbicide-carryover`

The residue is created by `spray_field` and priced from catalog product × caller rate; the shared weed-tool ladder is live for mechanical control but its 2,800¢/ac herbicide tier is not the chemical posting authority. The cost decision therefore reconciles poorly with the published ladder.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `WEED_TOOL_ECONOMICS` published 800/1,400/2,800¢ per acre | source-verified | PASS | src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1333-1343 |
| `weedToolDecision` live at weed-order completion | source-verified | PASS | src/farmbench/engine/crop-operations.ts:1281-1284 |
| Chemical passes priced from catalog product × caller rate | source-verified | FINDING (Medium) | src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1348-1383, :1493 |
| `weedToolForOrder` returns only weeder/hoe; herbicide tier unreachable | source-verified | FINDING (High) | src/farmbench/engine/application-constraints.ts#weedToolForOrder:807-832 |
| Charge tool diverges from completion tool | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:357-362 vs application-constraints.ts:816-831 |
| Carryover increment is engine-derived from label rate | source-verified | PASS | src/farmbench/engine/crop-operations.ts:798-807 |

## Full trace

- **Public tool/action + exact schema.** `spray_field` requires field/product/rate alternatives; `start_work_order` with `operation:'weed'` admits `operation`/`tool`/`implement_id`.
- **Registration and availability predicate.** Single registrations, provider-visible, M/A/E; no hidden carryover prerequisite.
- **Handler.** `createSprayWorkOrder` validates product category/unit and rate (registry-work-orders.ts:1348-1383), checks inventory (:1493-1515), then completion stamps carryover (crop-operations.ts:798-807).
- **Engine mutation.** `herbicideCarryover` rises; `weedSeedbank` may rise on under-dose/escape; ledger debits product cost.
- **Scheduler/Night caller.** Night agronomy decays residue; scheduler completes spray orders and posts product cost at booking.
- **Persisted state and invariants.** `field.herbicideCarryover`, `field.sprayRateByProduct`, `ledger.postings`.
- **Observation/alert.** No cost quote reconciles the ladder with the product price; `get_field_status` shows `sprayApplications`.
- **Ledger/NAV settlement.** Chemical cost from catalog; mechanical ladder cost via `weedCompletionCharges` (agronomy.ts:342-366, :1509-1526).
- **Exact source symbols.** registry-work-orders.ts#createSprayWorkOrder:1337, :1493; crop-operations.ts:735-841; application-constraints.ts#WEED_TOOL_ECONOMICS:1333, #weedToolForOrder:807; agronomy.ts#weedCompletionCharges:342.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled PARTIAL. Repeatable PASS.

## Stage verdict

**Partially functional** — residue creation is real and state-derived; published ladder economics is not the chemical charge authority.
