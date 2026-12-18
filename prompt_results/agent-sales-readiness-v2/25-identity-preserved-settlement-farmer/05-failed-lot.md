# Stage 5 - Failed lot

Question: check `FAILED_LOT_DISCOUNT_CENTS_PER_BU`; does a failed gate actually discount or reject
the lot?

**Verdict: PARTIAL.** A failed gate is **rejected** (zero settlement, lot retained), and one
diversion outlet applies a real discount. The documented general 40 c/bu failed-lot price is not
applied on the settlement path.

## Design intent (lat.md)

- `lat.md/compliance-trade.md` (Specialty contracts): "`identityPreservedSettlementCents` ...
  falls back to `failedLotPriceCents` at the `FAILED_LOT_DISCOUNT_CENTS_PER_BU` discount;
  `contaminationDowngrade` relabels a failed lot"; "A failed lot loses `FAILED_LOT_DISCOUNT_CENTS_PER_BU`
  40 cents per bushel".
- `lat.md/marketing-channels.md`: "a failed lot is downgraded and priced at commodity less
  `failedLotPriceCents`' 40-cent discount"; `contaminationDowngrade`'s `_downgraded` label falls
  through to `DEFAULT_GRADE_DISCOUNT` (5%).

## What the code does (source-verified)

- `specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40`; its only uses are the default
  argument of `#failedLotPriceCents` and `#identityPreservedSettlementCents`.
- `#identityPreservedSettlementCents` does return `round(q x failedLotPriceCents(price))` when
  `passedSpec` is false (pure probe: 1,000 bu at 500 c with 500 c premium -> 1,000,000 c conforming
  vs 460,000 c failed, a 540,000 c difference).
- **But in `settle_specialty_contract` a failed gate returns early** (`IDENTITY_GATES_FAILED`,
  `settlementCents: 0`, lot untouched) at lines 1159-1227. `identityPreservedSettlementCents` is
  never reached with `passedSpec: false` on that path.
- When `usesPersistedGates` is false, `passedSpec` is false, but `ipBaseCents` is the plain
  `amount` from `contractSettlementCents`, so the failed-lot price is discarded anyway
  (line 1402).
- The one live discounted outlet is the canola feed diversion: an identity-failed `canola_oil` lot
  with `diversion: 'feed'` settles at `round(quantity x failedLotPriceCents(commodityPrice))`
  (lines 1163-1212). `contaminationDowngrade` is applied to the grade at line 1259 and then priced
  through the default 5% grade haircut.

## What this means for the agent

- A failed gate costs the agent the premium, not 40 c/bu: the lot stays in inventory and can still
  be sold through `sell_spot` at the full commodity quote (spot does not consult
  `specialtyIdentity`).
- The `_downgraded` grade path is only reachable when the caller passes `contaminated: true`
  (a self-inflicted downgrade), not when a gate fails.
- No buyer standing moves on a failed specialty lot; there is no consequence beyond the lost
  premium.

## Fixes

1. Either implement the documented discount for a failed lot (settle at
   `failedLotPriceCents(quote)`, downgrade the grade, and consume the lot) or change the docs to
   say a failed gate is a hard rejection at this outlet with a spot fallback.
2. Route every failed-gate outcome through one helper so `FAILED_LOT_DISCOUNT_CENTS_PER_BU` is not
   dead outside the canola diversion.
3. If rejection is intended, mark the lot with a persisted failure stamp so the spot fallback is
   visible in NAV and in later reads, rather than looking like an untouched lot.
