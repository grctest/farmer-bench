# Stage 5 — Friction

`spotSaleFrictionCents` is not merely displayed: the tool posts it as a balanced `marketing` debit / `cash` credit and recomputes cash from the ledger, so proceeds really fall by the friction amount. This is one of the verified-working mechanics of the audit.

## What works

- `spotSaleFrictionCents` (`engine/transaction-friction.ts:312`) is called with `quantity`, `bidUnitCents: effectivePrice`, `askUnitCents: price` and `revenueCents` (`markets-tool-sell-spot.ts:504-509`).
- When `friction.totalCents > 0`, a `postLedgerEntry` debits `marketing` and credits `cash` (`:511-527`), and `finance.cashCents` is recomputed from `accountBalanceCents(ledger,'cash')` (`:528-535`).
- Delivery queue idle cost is posted the same way (`:537-567`), and the result reports `frictionCents` and `netRevenueCents = revenueCents − queueCostCents − frictionCents` (`:635-637`).
- Ledger-cash equality is checked by the state invariants on each tick; `computeNav` folds the reduced cash (`scoring.ts:371-546`). [[lat.md/finance#Ledger]]

## What is broken or missing for an AI agent

- The friction components (spread/fee/slippage) are only returned as a total; the agent cannot reconcile each component from a pre-sale read. (F-03)
- Friction is applied at the **tool layer**, not inside `sellSpotLot`; a direct engine/API caller using `sellSpotLot` bypasses both friction and the quote chain. (F-04)
- `place_limit_order` stores a caller price as a notice with `cashEffectCents:0`, which is safe but can be mistaken for a resting order. (F-05)

## How to fix

1. Return the friction breakdown and the exact formula inputs in the sale result and in `get_spot_quote`.
2. Move friction and quote enforcement into the engine settlement primitive so API callers cannot bypass them.
3. Rename the limit-order field to `limitPriceCents` and label it advisory.

## Evidence

`transaction-friction.ts:312`; `markets-tool-sell-spot.ts:504-567,635-637`; `scoring.ts:371-546`; `tools/registry/markets.ts:264-269`. Probe unavailable (EIO); committed `pulse_grain_sale` shows `ledgerBalanced:true` (`docs/reference/scripted-year-baseline.json:57`).
