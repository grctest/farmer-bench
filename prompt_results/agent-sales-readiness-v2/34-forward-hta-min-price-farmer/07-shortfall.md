# Stage 7 — Shortfall

Question: is `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` applied as a real buyback on undelivered
quantity, and what does it do to standing and later settlement?

## What the docs promise

`lat.md/marketing-channels.md` (`Forward contracts and collections`): shortfalls book the buyback
and crop-sale lien; "Seller shortfalls book the buyback and crop-sale lien but do not blacklist the
buyer or set a buyer-default marker." The shortfall penalty is a published constant, and the
shortfall-cancellation band is 10–15c/bu.

## What the code does (source-verified, seed-1 probe)

`marketing-contracts.ts#settleDueForwardContracts` lines 1330–1451:

- `shortfallAdder = max(0, round(15 × (2 − standing.termsMultiplier)))`; neutral standing gives
  15c. `buybackPrice = spot + shortfallAdder`; `penaltyCents = shortfall × buybackPrice`.
- `payOrAccrue` posts a marketing debit, a cash credit for what cash covers, and an
  `accounts_payable` remainder (lines 1348–1366). It is a real buyback, not a flat 15c fee.
- It then writes `buyerDefaultKey(contract.id)` onto `programsState.applications` (lines 1367–1377),
  docks `marketSalePaths.counterpartyStanding` by 25 and calls `recordDefaultReputation`
  (lines 1378–1411), and schedules `LIEN-<contractId>` of kind `contract_buyback_lien`
  (lines 1412–1427) plus a `CONTRACT_DEFAULT` notice.

Probe (seed 1, 40 bu delivered against a 100-bu forward): cash delta −9,260c (19,240 revenue −
28,500 buyback), scheduled `LIEN-FWD-0-1-0001` amount 28,500, marker
`buyer_default:FWD-0-1-0001`, invariants PASS.

## What is broken

1. **Seller shortfall is re-read as a *buyer* default.** The marker written at line 1369 is the
   same key the deferred-payment path reads at lines 878–884. Probe: a deferred-pay contract with
   40/100 delivered and a 60-bu shortfall was later paid with
   "Deferred payment received (buyer default haircut 9200c)" — a 50% haircut of the 18,400c
   receivable (`BUYER_DEFAULT_HAIRCUT_PCT`) — and `spot_elevator` was added to
   `blacklistedBuyers`, its standing cut by 25, and `recordDefaultReputation` called, all because
   the *farm* under-delivered. This contradicts `lat.md/marketing-channels.md` line 37 and costs the
   farm real money; it also blocks later deliveries to that buyer through
   `buyerStandingBlock`.
2. **The crop-sale lien is inert.** `contract_buyback_lien` is created here and only ever deleted
   here (lines 843–862, when the contract is no longer open). No lien guard, sale gate, payable
   wall or tool reads it (`grep contract_buyback_lien` matches only this file;
   `PAYABLE_SCHEDULED_KINDS` in `src/farmbench/engine/finance/obligations-night.ts` does not include
   it). It also duplicates a penalty already posted through `payOrAccrue`.
3. **Wet shortfall is invariant-invalid** (stage 5): `delivered + shortfall ≠ quantity` after shrink.
4. **`forwardDefaultOutcome` fields are dropped.** It returns `salesLiened: true` and
   `blacklisted: true` (`src/farmbench/engine/transaction-friction.ts` lines 203–233), but the
   settlement reads only `standingHit`/`netLossCents`; the blacklist it promises is instead applied
   later to the wrong party via the marker bug.

## How to fix

- Write a distinct `seller_shortfall:<contractId>` marker (or none), and never let the
  buyer-default haircut/blacklist path read it. Add `contract.status === 'pending_payment'` to the
  deferred payment filter.
- Either wire `contract_buyback_lien` into `lienSaleGuard`/the payable wall or delete it; do not
  book the same 28,500c twice.
- Reconcile the shortfall arithmetic with shrink and `deliveredQuantity` (stage 5 fix).
- If a seller default should blacklist, do it on the farm's own credit-standing record, not the
  buyer's.

## Evidence

- `source-verified`: marketing-contracts.ts lines 863–1039, 1330–1451; obligations-night.ts;
  transaction-friction.ts.
- `runtime-probed`: the two probe rows above (shortfall; deferred-pay haircut/blacklist).
