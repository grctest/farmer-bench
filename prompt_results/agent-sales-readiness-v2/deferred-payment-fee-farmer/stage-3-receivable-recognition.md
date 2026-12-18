# Stage 3 — Receivable recognition

Question: does the sale book a state-derived receivable **net of the live fee**
once, rather than booking gross and deducting later?

## The live path

1. `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:437`)
   calls `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:411`).
   For `deferred_pay` it validates `paymentDay` (`:435-438`), rolls
   `paymentYearIndex` into the next year when payment would not follow delivery
   (`:520-525`), and stores `paymentYearIndex`, `paymentDay` and
   `receivableCents: 0` (`:685-691`).
2. On the delivery day, `createMarketSystem`
   (`src/farmbench/engine/market-system.ts:433`) calls
   `settleDueForwardContracts` (`market-system.ts:548`, every phase). Each
   eligible lot is sold through `sellSpotLot` with
   `settlementAccount = 'receivables'` for deferred pay
   (`marketing-contracts.ts:1279-1304`, specifically `:1291`).
3. `sellSpotLot` (`src/farmbench/engine/markets.ts:932`) debits `receivables`
   and credits `crop_sales` for the gross proceeds less the drying fee
   (`markets.ts:1040-1093`; the drying fee goes to `storage`, `:1073-1081`).
   `receivableCents += sale.revenueCents` (`marketing-contracts.ts:1313-1315`).
4. The contract is rewritten once with the accumulated `receivableCents` and
   status `pending_payment` (or `defaulted` on shortfall)
   (`marketing-contracts.ts:1462-1489`).
5. At the payment day the receivable is debited to cash (and the haircut to
   `marketing` when a default marker exists), and `receivables` is credited in
   full (`marketing-contracts.ts:876-935`).

## What works

- One booking per delivered lot, into one account (`receivables`), then one
  collection posting that clears it. The contract's `receivableCents` is set to
  0 after collection, so a replay cannot collect twice
  (`marketing-contracts.ts:920-934`).
- The receivable is a real ledger asset, not a memo: `accountBalanceCents(ledger,
  'cash')` is resynced after both delivery and collection
  (`marketing-contracts.ts:913-919`).
- A full-delivery deferred contract passes the state invariants (existing
  `tests/unit/engine/markets-finance.test.ts:187-268` asserts the round trip).

## What is broken or missing

1. **It is gross, not net of the fee.** No storage fee is ever subtracted at
   recognition, at collection, or anywhere else (see
   [stage-2-fee-authority.md](stage-2-fee-authority.md)). The receivable equals
   the full sale proceeds; delayed settlement is free. `deferredPayStorageFeeCents`
   has no call in this path.
2. **The receivable is carried at par in NAV.** `computeNav` prices
   `receivables` from the ledger (`src/farmbench/engine/scoring.ts:811`,
   `:849`, `:901`), and both the holding and forced bases keep receivables at
   par (`scoring.ts:1063`, `:1095`; `lat.md/scoring.md#NAV and outcomes`). A
   deferred receivable that may be haircut 50% is therefore worth its full face
   in the score, and at the terminal state it stays in NAV even if it can never
   be collected inside the season.
3. **The deferred-sale settlement-risk discount is dead in the live path.**
   `deferredSaleClawbackCents` (`scoring.ts:1597-1608`) discounts deferred
   exposure by `DEFERRED_SALE_SETTLEMENT_RISK_PCT` (0.2, `scoring.ts:1591`), but
   `terminalSettlementPayout` only receives `deferredSaleExposureCents` from a
   caller (`scoring.ts:1702-1712`) and the live attempt settlement passes
   nothing: `terminalSettlementPosting(session.run.state, navBasis)`
   (`src/farmbench/season/attempt.ts:636-639`) → `config.deferredSaleExposureCents ?? 0`
   (`attempt.ts:206-211`). `get_insolvency_status` also calls it without
   exposure (`src/farmbench/tools/registry/finance.ts:1789-1793`). No live code
   derives the exposure from pending deferred contracts.
4. **Recognition can leave an invalid contract.** In the delivery loop,
   `grossDeliveredQuantity` drives `shortfallQuantity`
   (`marketing-contracts.ts:1307-1326`) while `deliveredQuantity` accumulates
   the **paid** (scale-shrunk) quantity. The hub invariant requires
   `deliveredQuantity + shortfallQuantity == quantity`
   (`src/farmbench/engine/state/invariants.ts:1846-1851`). With any scale shrink
   and any shortfall the two differ by the shrink.

   Fixed-seed probe (`seed: '1'`, 100 bu deferred contract, 60 bu of 15.5% corn
   delivered with the catalog grain-handling profile):

   ```
   AFTER_DELIVERY status=defaulted delivered=59.595 gross=60 shrink=0.405
                   shortfall=40 receivable=27234
   INVARIANTS_THROW=forward contract FWD-0-1-0001 is invalid
   ```

   The next validated tick (Night close, `lat.md/simulation.md#Farm state and invariants`)
   therefore fails the run.

## Fix

- Compute and persist the storage fee on the contract at recognition
  (`storageFeeCents`) from the persisted delivery/payment terms, then book
  `receivableCents = revenueCents − storageFeeCents` with a balanced posting
  (debit `receivables` net, debit `storage` fee, credit `crop_sales` gross).
  Collection then pays the net receivable (less any haircut), so the fee is
  charged exactly once and cannot be waived by a caller.
- Pass a derived `deferredSaleExposureCents` (sum of `receivableCents` over
  `pending_payment`/`defaulted` deferred contracts) into
  `terminalSettlementPosting` in `src/farmbench/season/attempt.ts:636`, and into
  `get_insolvency_status` (`finance.ts:1789`), so the published clawback is
  live on the forced basis.
- In `src/farmbench/engine/marketing-contracts.ts:1307-1329`, reconcile the
   paid/gross split: either set `deliveredQuantity` from the gross-based
   remainder (`quantity − excused − shortfallQuantity`) or change the invariant
   at `invariants.ts:1846-1851` to compare `(grossDeliveredQuantity ??
   deliveredQuantity) + shortfallQuantity` against `quantity`. Keep
   `scaleShrinkQuantity` counted against revenue only, as documented in
   `lat.md/marketing-channels.md`.
