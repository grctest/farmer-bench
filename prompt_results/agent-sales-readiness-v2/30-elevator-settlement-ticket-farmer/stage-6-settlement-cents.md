# Stage 6 — Settlement cents

The ticket's `netCents` reconciles to the cash delta on the lot path: `sellSpotLot` posts the discounted price, dockages and queue cost are posted as balanced ledger entries, and cash is recomputed from the ledger. The no-lot "calculator" branch is the exception — it returns `OK` with caller-derived cents and no state mutation.

## What works

- `sellSpotLot` (`engine/markets.ts:567-750`) settles `paidQuantity × price` minus drying into cash (`logistics.ts:1169-1180`); `adjustment = min(extraDockageCents, sale.revenueCents)` is debited from marketing and credited to cash (`:1181-1204`); queue idle cost is posted the same way (`:1210-1229`).
- `finance.cashCents` is recomputed from `accountBalanceCents(ledger,'cash')` after each posting (`:1184,1203,1229`).
- `settlementCents = settlementTicket.netCents` (`:1249`) equals the sum of those cash deltas by construction (`:1231-1244` comment), and `recordSaleReputation` updates buyer standing (`:1205-1209`). [[lat.md/finance#Ledger]]
- `docs/reference/scripted-year-baseline.json:125-143` records `settle_elevator OK`, `ledgerBalanced:true` and `targetValueFlowCents:43691`. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- **No-lot branch:** `settle_elevator` without `lotId` computes `quantityBu × priceCentsPerBu − discountCents − dryingCents` entirely from caller args and returns `code:'OK'`, `data:{settlementCents, calculator:true}` with unchanged state (`logistics.ts:811-821`). An agent can mistake this for a real posting. (F-02)
- The result does not echo a `stateMutated`/`cashDeltaCents` field, so the two branches are indistinguishable by `code` alone. (F-02)
- Caller price keys are ignored rather than rejected on the lot path (`ignoredArgs` at `:1307-1311`), which is mint-safe but gives a weaker signal than `sell_spot`'s hard rejection. [[lat.md/tool-domains#Tool domains#Result codes]]

## How to fix

1. Return `CALCULATOR_ONLY` with `readOnly:true`/`noStateMutation:true` for the no-lot branch (or require `lotId`), and add `cashDeltaCents` to both result envelopes.
2. Unify caller-price rejection across `settle_elevator`, `sell_spot` and finished-good/cull sales.
3. Add a test asserting the no-lot branch leaves `state` identity-equivalent.

## Evidence

`logistics.ts:811-821,1169-1249,1307-1311`; `engine/markets.ts:567-750`; `docs/reference/scripted-year-baseline.json:125-143`. Probe unavailable (EIO).
