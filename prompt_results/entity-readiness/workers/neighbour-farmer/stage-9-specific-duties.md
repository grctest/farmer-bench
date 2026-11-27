# Stage 9 — Specific duties: trade, lend/borrow and donation

This stage verifies that trade supports buying and selling with standing-derived terms, that equipment lend/borrow moves a real machine with condition and return state, and that donation records a genuine transfer with no cash mint.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Buy and sell with standing-derived terms | `trade_with_neighbour` `action=buy|sell`, `neighbourId`, `product`, `quantity` | order 85, phase `M/A/E` | buy: cash check + new inventory lot + standing +1; sell: sale block check + inventory reduction + cash + standing +2 | none | lot id `NB-<id>-<year>-<day>-<n+1>`; inventory safe-integer invariant | result unitPrice/total | balanced `seed`/`other_income` post | `tools/registry/community.ts#trade_with_neighbour:332` | source-verified |
| Lend/borrow moves a real machine with condition and return | `share_equipment` `direction`/`mode`, `feeCents` | order 86, phase `M/A/E` | only length check + fee post + standing +5; no machine id, condition, due day or return field | none | no loan state persisted; no invariant | result has no machine/return info | caller-chosen `custom_work` fee (NF-01) | `tools/registry/community.ts#share_equipment:483` | source-verified (gap) |
| Donation is a genuine transfer with no cash mint | `donate` `product`/`quantity` or `amountCents` | order 87, phase `M/A/E` | product: inventory reduction + standing +8 + reputation +8; cash: check funds + `professional_fees` debit + bounded standing/reputation gain | none | inventory/cash safe-integer invariants | result standingGain | balanced expense post | `tools/registry/community.ts#donate:547` | source-verified |

## Full trace

**Public tool/action and exact schema.** `trade_with_neighbour` schema exposes `action`, `neighbourId`, `product`/`productId`, `quantity`/`qty`. `share_equipment` exposes `neighbourId`, `feeCents`, `mode` (alias for `direction`). `donate` exposes `neighbourId`, `product`, `quantity`/`qty`, `amount`/`amountCents`/`amount_cents`.

**Registration/availability predicate.** Three single registrations, phase `M/A/E`, no availability predicate.

**Handler and engine mutation.**

- Buy: `findNeighbour` → catalog product → `neighbourPriceCents(..., isBuy=true)` → `totalCents` safe-integer check → cash sufficiency → `applyCashLedger(..., 'seed', 'debit')` → append a lot with id `NB-<neighbour.id>-<yearIndex>-<day>-<inventory.length+1>` and standing +1. The lot id is derived from `inventory.length+1`, which can collide after lots are consumed (Low risk).
- Sell: `neighbourSaleBlock(state, productId)` (food-safety only), find a lot with matching product and sufficient quantity, reduce quantity and `valueCents` proportionally, `applyCashLedger(..., 'other_income', 'credit')`, standing +2.
- Lend/borrow: validates neighbour, owned machine existence (`machinery.machines.length > 0`), and direction, then posts caller `feeCents` to `custom_work` (income for lend, expense for borrow) and standing +5. **No machine is moved; no return state exists.**
- Donate: product path reduces inventory and adds standing/reputation; cash path checks cash and posts a `professional_fees` debit. Both are genuine transfers with no mint.

**Scheduler/Night caller.** None for these tools. No work order is created; equipment "lend" does not enter the scheduler.

**Persisted state and invariants.** Standing and reputation are bounded; inventory quantity/value and cash must be safe integers (`invariants.ts#assertNonNegative:855`). NF-02: fractional `quantity` on buy/sell/donate-product breaks this invariant.

**Observation/alert.** Results disclose action, neighbour, product, quantity, unit/total price or amount, standing gain, cash delta. No machine identity or return deadline is disclosed for lend/borrow.

**Ledger/NAV settlement.** All cash movements post one balanced entry through `postLedgerEntry`. Donations are debits (cash down). Trade amounts are engine-derived. `share_equipment` fee is caller-derived — the only cash mint in this stage (NF-01).

## Stage verdict

**Partially functional.** Trade and donate are genuine transfers with balanced settlement and standing/reputation effects. Equipment lend/borrow is not a transfer at all — it is a caller-priced custom-work fee plus standing (NF-04), which both fails the advertised capability and mints cash on lend (NF-01). Fractional quantities (NF-02) threaten the invariant on all three paths.

Gates: Exposed pass; Reachable pass; Executed pass (with NF-02); Effective partial (trade/donate pass, lend fails); Observable partial; Settled fail for lend; Repeatability not probed.
