# Stage 5 - Count reconciliation

Does `noticeCountDelta` / `workOrderCountDelta` match the added/removed ids in `changes`?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `workOrderCountDelta` source | `workOrders.length` on both sides | `observe.ts:3254,3618-3622` | source-verified |
| `changes.workOrders` source | same slice via `optionalChanges` | `observe.ts:3595` | source-verified |
| Work-order reconciliation | Pass | same array on both sides | source-verified |
| `noticeCountDelta` source | **full** `state.notices.length` | `observe.ts:3255,3623-3625` | source-verified |
| `changes.notices` source | capped 100-notice slice | `observe-views.ts:26,3538-3542`; `observe.ts:3597` | source-verified |
| Drop disclosure | `noticesDropped` + `noticesDroppedDelta` | `observe.ts:3257,3626-3635` | source-verified |
| Naive reconciliation | Fails without the drop field | `noticeCountDelta != added - removedIds` when the cap binds | source-verified |

## Trace

- Work orders reconcile: both the count and the changes derive from the same filtered array.
- Notices do not reconcile naively. `noticeCountDelta` tracks the full notice list, while `changes.notices` compares only the retained 100. When a new notice evicts an old one from the slice, the count rises by 1 but the visible changes show one added and one removed (net 0). The difference is exactly `noticesDroppedDelta`, which the delta does publish.
- So the delta is *reconcilable* (`noticeCountDelta = added - removedIds + noticesDroppedDelta`) but only if the agent knows to use the extra field. The delta does not state this relation, so a straightforward count-vs-changes check looks like a phantom or suppressed change (F-11-02, Medium).
