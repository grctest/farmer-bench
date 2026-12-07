# Stages 1-2: Orientation and Tool

## Stage 1 — Orientation

Design intent: [[lat.md/livestock]] and [[lat.md/livestock-systems]] say auction outcomes share bid spread, commission, yardage and capacity, and that `manageLivestockDepth` owns auction.

| Field | Trace |
|---|---|
| Public tool/action & schema | `manage_livestock` with `action: 'auction'`; args include `herdId`, `headCount`/`head`, `transport`/`transportCondition`, `transportHours`/`hours`, `premiumChannel`. |
| Registration / availability | Livestock tool group; dispatch reaches `manageLivestockDepth` (tools/livestock/registry-livestock.ts:409). |
| Handler | tools/livestock/registry-livestock-depth.ts:267-499. |
| Engine mutation | See stage 4. |
| Scheduler/Night caller | n/a (synchronous sale). |
| Persisted state & invariants | `state.livestock`, `state.ledger`, `finance.cashCents`. |
| Observation/alert | Tool result exposes `feeSchedule`, `appliedFees`, `appliedBidSpreadFraction`, `welfareScore`, `welfareMultiplier`. No bid-band or reserve guidance is surfaced before the call. |
| Ledger/NAV settlement | See stage 4. |
| Source symbol | registry-livestock-depth.ts:267 |
| Evidence class | source-verified |

Result: the action is reachable, but the agent gets no pre-trade bid band or reserve guidance, and the exported `MANAGE_LIVESTOCK_ACTIONS` list omits `auction` (F43-5).

## Stage 2 — Tool

| Field | Trace |
|---|---|
| Public tool/action & schema | `manage_livestock` action `auction` (see stage 1). |
| Registration / availability | Registered; routed by string action, handled by `manageLivestockDepth`. |
| Handler | registry-livestock-depth.ts:267. |
| Engine mutation | Shared sale gate `livestockSaleGate` (:283); `removeHeadAndValue` (:429, engine/livestock-value.ts:142); herd movement `sale` (:434-445); ledger posting (:447-460); cash mirror (:465-468). |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | Head and value removed reconcile through `removeHeadAndValue`. |
| Observation/alert | `AUCTION_UNSOLD` (:424) with the `AuctionResult`; success returns `OK` with fees. |
| Ledger/NAV settlement | `cash` debit `netCents` / `livestock_sales` credit `netCents` plus book-value entries (:447-460). |
| Source symbol | registry-livestock-depth.ts:267 |
| Evidence class | source-verified |

Result: exposed, reachable and executed.
