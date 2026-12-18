# Stage 6 — Settlement

Question: does `settleDueForwardContracts` post real cash or a receivable for each variant, and is
it live?

## Live caller chain (source-verified)

`src/farmbench/engine/market-system.ts`:
- line 62 imports `settleDueForwardContracts` from `./marketing-contracts.ts`;
- line 548 calls it inside `createMarketSystem`'s `run` (line 433), which is a registered tick
  system in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts`) and is assembled by
  `src/farmbench/engine/systems.ts#createStandardSystems`.

So settlement runs every phase of every day in a real run, not only at night. Due contracts are
those with `status === 'open'`, matching `deliverySlot` (default evening) and
`deliveryYearIndex/day <= now` (lines 1101–1108).

## What settlement posts

- **Cash variants** (forward, hta, basis, min_price): `sellSpotLot(..., settlementAccount 'cash',
  priceIsStateDerived true)` (lines 1279–1304) debits cash and credits crop sales. Runtime probe:
  +48,100 / +60,000 / +46,000 / +61,000 / +60,000c for the five variant cases (stage 4 table).
- **Deferred pay**: the same sale posts to `receivables` (line 1291), `receivableCents` accumulates
  (lines 1313–1315), the contract becomes `pending_payment`, and an evening pass pays cash when the
  payment day arrives (lines 863–1039).
- **Scale shrink and drying**: paid quantity is below gross, and the drying fee is posted to storage
  (marketing-contracts.ts lines 1226–1274; markets.ts lines 1044–1086).
- **Buyer standing**: `recordBuyerSale` on a clean delivery (line 1453–1455) moves the same
  counterparty score that `get_market_standing` reads.
- **Receipt**: `forwardSettlementReceipt` writes gross/delivered/moisture-rejected/shrink/drying/
  penalty/net lines plus the fee-band menu onto the contract (lines 1478–1489).

## Gaps

1. **No settlement notice.** A successful delivery writes no `NoticeState`; the agent learns of it
   only by re-reading `get_contract_terms`/`get_contract_settlement` or the disappearing deadline.
   Partial deliveries and silent severe-moisture skips are therefore invisible in the inbox.
2. **Capacity is not enforced at delivery.** `capacityBu` is checked only in
   `signForwardContract` (lines 448–471); settlement can consume unlimited bushels from a buyer
   whose receiving capacity was declared.
3. **Lot matching is exact `productId`/`unit` equality** (lines 1170–1176). A contract on
   `corn_early` cannot consume a `corn` lot (and `marketCrop` folds them for pricing), and a
   contract unit that differs from the harvested lot unit (e.g. `lb` vs `bu`) silently yields
   shortfall.
4. **Deferred-payment settlement is not status-guarded** (lines 863–875): a contract already marked
   `defaulted` by a seller shortfall is still paid later, and (stage 7) can be haircut as a "buyer
   default".
5. **No interaction with `settle_elevator`/delivery windows**: forward delivery bypasses elevator
   queue/slot booking and `applyDeliveryWindowMisses`, so the same grain has two unrelated
   delivery paths.
6. The settlement does not use `state.market.lastClose`; it prices with the current live
   `marketPrice`, which is fine, but the contract's receipt never records the reference price used.

## How to fix

- Emit one bounded settlement notice per contract (`CONTRACT_DELIVERED` / `CONTRACT_SHORTFALL`)
  with delivered, rejected, shrink, penalty and posting account.
- Enforce `capacityBu` at delivery (queue or refuse), or remove it from the signing promise.
- Document and test the unit/crop matching rule (alias `corn_early`↔`corn` if intended).
- Filter deferred payments by `status === 'pending_payment'`.

## Evidence

- `source-verified`: market-system.ts, marketing-contracts.ts, markets.ts as cited.
- `runtime-probed`: stage 4 probe table (cash per variant).
