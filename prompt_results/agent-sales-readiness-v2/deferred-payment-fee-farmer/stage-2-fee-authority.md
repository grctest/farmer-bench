# Stage 2 — Fee authority

Question: does `deferredPayStorageFeeCents` derive the charge from bushels and
days, with a caller fee argument ignored?

## The published authority

`src/farmbench/engine/calibrated-finance.ts:109-122`:

```ts
export function deferredPayStorageFeeCents(
  quantityBu: number,
  storageMonths: number,
  paymentAfterJan1: boolean,
): number {
  assertNonNegative(quantityBu, 'quantity');
  assertNonNegative(storageMonths, 'storage months');
  if (paymentAfterJan1) return 0;
  return Math.round(
    quantityBu * storageMonths * CONTRACT_FEE_BANDS.deferredPayStorage.centsPerBuPerMonth,
  );
}
```

Rate: `CONTRACT_FEE_BANDS.deferredPayStorage = { centsPerBuPerMonth: 5 }`
(`calibrated-finance.ts:46`), documented as a Plan 29 §C band with tolerance
±0.5¢/bu and named band test `contract-fee-bands` (`:33-38`). The arithmetic is
correct and ignores caller-supplied fee values by construction (there is no fee
argument), and it rejects negative bushels/months.

## The live-caller reality

**There is no production caller.**

- A repo-wide source search for `deferredPayStorageFeeCents` and
  `deferredPayStorage` finds only `calibrated-finance.ts` itself in `src/`;
  the only other use is `tests/unit/engine/calibrated-finance.test.ts:63-64`
  (which asserts 1000 bu × 3 months × 5¢ = 15,000¢ and 0 after Jan 1).
- `marketing-contracts.ts` imports seven other fee helpers from
  `calibrated-finance.ts` (`src/farmbench/engine/marketing-contracts.ts:14-23`)
  but not `deferredPayStorageFeeCents`.
- `contractFeeBandMenu` (`marketing-contracts.ts:57-90`) omits the deferred
  storage band, so it is invisible in `get_contract_terms` (`quotes.ts:750`),
  `get_negotiation_status` (`advanced-systems.ts:207`), the contracts
  observation slice (`observe-views.ts:1922-1926`) and every settlement receipt
  (`marketing-contracts.ts:118-131`).
- `scripts/calibration-report.ts` reports only the HTA lock fee from
  `CONTRACT_FEE_BANDS` (`:20`, `:1129-1135`); the deferred band is never
  observed.
- It is not exported from the public API barrels (`src/farmbench/public/engine.ts`,
  `engine-finance.ts`); only direct internal imports can see it.

## What an agent experiences

Signing `deferred_pay` (when it can) books no fee at signing
(`marketing-contracts.ts:685-691` only stores payment terms and
`receivableCents: 0`), delivery books the full sale proceeds to receivables
(`marketing-contracts.ts:1313-1315`), and collection pays the whole receivable
(`marketing-contracts.ts:876-935`). Fixed-seed probe on `seed: '1'`:

```
Deferred-pay 50 bu, delivered fully, payment day 40:
AFTER_DELIVERY status=pending_payment receivable=23000
PAYMENT_CASH_DELTA=23000   (no storage fee deducted)
```

So a 30-day deferral costs the farmer exactly zero. Delayed settlement has no
real price; the schedule is a published calculator with no live caller.

## Extra defects in the authority itself

- `paymentAfterJan1` is a caller boolean, not state. The engine clock is a
  crop-year `yearIndex`/`day` clock with no calendar month, so "after Jan 1"
  cannot be derived from state. If wired naively, the longest deferrals
  (payment in the next crop year) would be exactly the ones waived to zero.
- `storageMonths` is a caller input with no state derivation; a handler could
  pass 0 and waive the fee.
- The fee band has no min/max, so it cannot join the other band-midpoint
  helpers; `ContractFeeBandLine` has only `centsPerBu`, with no per-month unit.

## Fix

1. In `src/farmbench/engine/marketing-contracts.ts`, import
   `deferredPayStorageFeeCents`.
2. Persist `storageMonths` (or `storageFeeCents`) on the contract when the sale
   is signed or delivered, derived from state:
   `ceil(((paymentYearIndex*365 + paymentDay) − (deliveryYearIndex*365 + deliveryDay)) / 30)`,
   minimum 1.
3. Charge it once at recognition or collection (see
   [stage-3-receivable-recognition.md](stage-3-receivable-recognition.md)):
   `fee = deferredPayStorageFeeCents(contract.quantity, storageMonths, false)`
   — never read a caller fee, and remove the Jan-1 waiver (or bound it to at
   most a short fee holiday that is expressed in run days).
4. Add `deferred_pay_storage` to `contractFeeBandMenu` and a
   `contract-deferred-storage-fee` observation to `scripts/calibration-report.ts`,
   plus a band in `src/farmbench/validity/calibration.ts`.
5. Add an invariant in `src/farmbench/engine/state/invariants.ts` that a
   deferred contract's persisted fee is a non-negative safe integer and never
   exceeds its receivable.
