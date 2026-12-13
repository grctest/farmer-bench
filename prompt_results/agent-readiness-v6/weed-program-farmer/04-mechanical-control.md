# Stage 4 - Mechanical control

**Verdict: Executed and Effective in source. Tool choice, stage eligibility, failed-pass seed spread, and once-only billing all resolve from persisted state.**

A `weed` work order binds an owned implement; completion resolves the actual tool from the fleet (`weedToolForOrder`), checks stage/crop eligibility (`weedToolDecision`), applies efficacy-scaled seedbank reduction (or a failed-pass increase), stamps injury, and posts the pass charge once via the Night charge path with a structured order tag.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `start_work_order operation=weed` | `scheduler.ts:325-370` → `createOperationWorkOrder` (`registry-work-orders.ts`) | source-verified |
| Exposed | `activate_work_order` | `scheduler.ts:372-445` | source-verified |
| Reachable | implement and operator bound at activation | `activateOperationWorkOrder` (`registry-work-order-activation.ts`) | source-verified |
| Executed | completion | `applyFieldOperationCompletion` → weed branch (`crop-operations.ts:1660-1820`) | source-verified |
| Effective | tool resolved from fleet, not caller string | `weedToolForOrder` (`application-constraints.ts:988-...`) |
| Effective | stage/crop eligibility | `weedToolDecision` (`application-constraints.ts:911-966`): hoe on non-row crop refused, large weeds refuse mechanical |
| Effective | partial efficacy | `weeder` on medium weeds 0.55 (`:954-960`) |
| Effective | failed pass spreads seed | `mechanicalSeedbankAfter(..., 0, true)` = `×1.05 + 0.02` (`application-constraints.ts:1087`), applied `crop-operations.ts:1786-1796` |
| Effective | successful pass reduces seed | `mechanicalSeedbankAfter(..., efficacy×timing, false)` (`crop-operations.ts:1805-1809`) |
| Settled | charge from resolved implement | `weedCompletionCharges` (`agronomy.ts:773-815`) posts at Night (`agronomy-charges.ts:26-107`) |
| Effective | no duplicate billing | `ledgerRecordsWeedOrder` structured tag (`agronomy.ts:741-749`, `:786-788`), tags written `:2176-2182` |
| Observable | notices for failed pass | `withExtraNotice` (`crop-operations.ts:1783-1798`) |
| Repeatable | re-run after tag exists charges nothing | `:786-788` skip |
| Runtime | a mechanical pass | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Tool price/hours come from the ladder | `WEED_TOOL_ECONOMICS` (`application-constraints.ts:1627-1637`) | source-verified |
| Charge uses the resolved implement | `weedToolForOrder` in `weedCompletionCharges` (`agronomy.ts:794-796`) | source-verified |
| Charge is per acre | `weedPassChargeCents(tool, order.acres)` (`agronomy.ts:808-811`) | source-verified |
| Failed pass raises seedbank and injury | `crop-operations.ts:1786-1796` | source-verified |
| Dedup is by structured order id | `posting.orderIds?.includes(tag)` (`agronomy.ts:741-749`) | source-verified |
| Memo-marker helper is uncalled | `weedChargeMemo`/`ledgerRecordsWeedCharge` (`application-constraints.ts:1598-1611`) have no caller | source-verified |

## Gaps

- **WEED-01 (Low):** `weedChargeMemo`, `WEED_CHARGE_MEMO_MARKER` and `ledgerRecordsWeedCharge` are exported as new relevant symbols but nothing calls them, while the live dedupe uses the separate `weedChargeOrderTag`/`ledgerRecordsWeedOrder` pair (`agronomy.ts:737-749`). Two competing identities for one charge invite drift. Fix: delete the unused helper or make `ledgerRecordsWeedOrder` delegate to it with one tag format.
- M-41-1 (memo-substring suppression) does not reproduce; see README.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
