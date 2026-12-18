# Stage 5 — Collection

Question: does the Night pass move the receivable to cash on the due day
exactly once, and does a withdrawn or rebooked sale fail closed?

## Who actually collects

The deferred-payment collection is **not** in the Night finance pass.
`createFinanceSystem` (`src/farmbench/engine/finance-system.ts:130-196`) runs
only when `clock.phase === 'night'` and its ordered subsystems
(`:159-192`) contain no deferred-pay pass;
`src/farmbench/engine/finance/transfers-night.ts` has no deferred-pay code at
all (its exports are patronage, theft, grants and CRP). The only collector is
`settleDueForwardContracts`, called from the markets tick on **every phase**
(`src/farmbench/engine/market-system.ts:548`) with the just-completed clock,
and its payment branch is explicitly `postingClock.phase === 'evening'`
(`src/farmbench/engine/marketing-contracts.ts:863-875`). So cash lands on the
Evening tick of the due day, not in Night settlement.

## What works

- **Due-day arithmetic across years.** The filter compares
  `(paymentYearIndex)*365 + paymentDay` with the clock
  (`marketing-contracts.ts:871-873`), matching the engine's absolute-day
  convention (`lat.md/simulation.md#Absolute day and horizons`).
- **Exactly once.** After paying, the contract's `receivableCents` is set to 0
  and `pending_payment` becomes `settled`
  (`marketing-contracts.ts:920-934`); the filter requires
  `receivableCents > 0`, so a replay cannot pay twice.
- **Withdrawal fails closed after recognition.** `cancel_forward_contract`,
  `roll_forward_contract` and `claim_force_majeure` all require
  `contract.status === 'open'`
  (`src/farmbench/tools/registry/advanced-systems.ts:1798`, `:1447`, `:1969`).
  A deferred contract that has been delivered is `pending_payment` or
  `defaulted`, so it cannot be cancelled, rolled or relieved while its
  receivable is outstanding. Cancelling an *open* contract writes
  `receivableCents: 0` (`src/farmbench/engine/marketing-plan.ts:729-731`), so
  there is nothing to strand.
- **The ledger posting is balanced and visible**
  (`marketing-contracts.ts:885-912`), and `finance.cashCents` is resynced from
  the ledger (`:913-919`).

## Fixed-seed probe (`seed: '1'`)

```
Deferred-pay 50 bu, delivered fully, payment day 40:
AFTER_DELIVERY status=pending_payment receivable=23000
PAYMENT_CASH_DELTA=23000 CONTRACT_STATUS=settled RECEIVABLE=0
```

The receivable is paid at face value, with no storage fee (stage 2).

## What is broken or missing

1. **No Night pass.** The prompt's "Night pass moves the receivable to cash"
   is not what exists. The finance composer and `transfers-night.ts` never see
   the receivable; the markets Evening tick owns it. This is a documentation
   and architecture mismatch (`lat.md/finance-night.md`,
   `lat.md/finance.md#Night settlement` describe Night as the settlement
   authority), and it means the finance subsystem's ordered passes cannot
   reason about deferred collections.
2. **The "collection" scheduled leg is dead.** `settleDueCollections`
   (`marketing-contracts.ts:323-371`) is a real cash-posting helper, but the
   only producer of `kind: 'collection'` items is the buyer-default branch
   guarded by `recoverableCents > 0` (`:940-967`, `:1025-1035`), and
   `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is 0 (`:163`). No item is ever
   created, so the helper and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` are dead.
3. **Normal collection is silent.** The payment branch posts no
   `DEFERRED_PAYMENT_RECEIVED` notice (only the buyer-default notices at
   `:990-1024`); the only trace is the ledger memo
   `Deferred payment received: <id>` (`:890`). The `contract_payment`
   deadline disappears from observation the same tick. An agent cannot see the
   receivable close without reading the ledger.
4. **Silent payment-year shift and horizon loss.** When `paymentDay <=
   deliveryDay`, `signForwardContract` silently sets
   `paymentYearIndex = dueYearIndex + 1` (`marketing-contracts.ts:520-525`).
   That is correct for "payment must follow delivery", but a late-season
   delivery with an earlier payment day pushes collection past the 365-day
   attempt horizon. No warning is returned and no rejection is possible; the
   receivable simply stays in NAV at par and never becomes cash.
5. **Defaulted receivables have no deadline.** `namedDeadlines`
   (`observe-alerts.ts:626-653`) only emits `contract_payment` for
   `pending_payment`. A `defaulted` contract with a receivable (the stage-4
   probe case) is collected at the payment day but never appears as a deadline.

## Fix

- Move (or mirror) deferred collection into the Night finance order, e.g. a
  `deferredCollectionNight` in `src/farmbench/engine/finance/transfers-night.ts`
  registered in `createFinanceSystem`, with a ledger once-key
  `settlement:deferred-payment:<contractId>` and the existing Evening market
  path retired or made advisory. That also gives the finance invariants a
  single settlement point.
- Either give `settleDueCollections` a live producer (non-zero recovery) or
  delete it and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS`; do not keep a published
  delay that can never be scheduled.
- Emit a `DEFERRED_PAYMENT_RECEIVED` notice (with contract id, gross, fee,
  haircut and net) in the payment branch, and include receivable-bearing
  contracts in `namedDeadlines` regardless of status.
- At signing, return a `paymentBeyondHorizon` warning (or refuse) when the
  effective payment absolute day exceeds the attempt horizon, and echo the
  shifted `paymentYearIndex` explicitly with a reason.
