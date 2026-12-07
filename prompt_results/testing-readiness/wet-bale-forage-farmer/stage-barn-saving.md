# Stage: no free barn saving

Design intent: the avoided barn cost must be offset by spoilage and replacement feed cost.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | storage cost per kg (`src/farmbench/engine/forage-constants.ts:7-12`). |
| Reachable | Yes | storage kind chosen at baling. |
| Executed | Yes | `costCents = round(quantityKg * storage.costCentsPerKg)` (`src/farmbench/engine/forage.ts:1094-1101`). |
| Effective | Yes | barn/field cost 0; bag 2; bunker 1 cents/kg. |
| Observable/recoverable | Yes | `costCents` returned (`:1149`). |
| Settled/durable | Yes | paid to `storage` account. |
| Repeatable/economical | Yes | per bale. |

## Per-stage trace

- **Numbers:** barn monthly loss 0.5%, field 4%, bag 1.5%, bunker 2.5% (`forage-constants.ts:7-12`).
- **Barn cost is zero**, so there is no barn premium to avoid; the field stack is dominated (same cash cost, 8x loss).
- **Replacement feed:** `applyForageBudgetClosure` buys emergency hay/silage when winter cover is short (`src/farmbench/engine/forage.ts:660-676`), so lost forage can trigger a real feed cost.
- **Ledger/NAV:** storage cost posts; spoilage reduces inventory value.
- **Source symbol:** `src/farmbench/engine/forage.ts#baleForage`, `#applyForageBudgetClosure`.
- **Evidence class:** source-verified.

## Notes

The "free outdoor storage" premise fails: field stacking is not free in value. No hidden barn-cost saving was found. The only oddity is that the barn itself has no cash cost, so the documented trade-off is one-sided.
