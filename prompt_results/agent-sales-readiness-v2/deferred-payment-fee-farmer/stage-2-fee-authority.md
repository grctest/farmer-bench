# Stage 2 - Fee authority

- Status: **dead/missing**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/calibrated-finance.ts#deferredPayStorageFeeCents` (109), `CONTRACT_FEE_BANDS.deferredPayStorage` (46).

## What works

The helper is correctly implemented: `quantityBu × storageMonths × 5 c/bu/month`, zero after Jan 1, validating non-negative inputs. The band is published in `CONTRACT_FEE_BANDS`.

## What is broken

A full search of `src/farmbench` finds no caller of `deferredPayStorageFeeCents` outside its own definition, and `deferredPayStorage` is read nowhere else. The fee is therefore never charged at signing, at delivery or at collection; the receivable is booked and paid gross. This is exactly the "published calculator with no live caller" the lens targets.

## Fix

Call it where the deferred-pay contract is created (or where its receivable is computed): reduce the receivable by `deferredPayStorageFeeCents(quantity, monthsBetweenDeliveryAndPayment, paymentAfterJan1)` and post the fee to marketing expense, with the terms echoed on the result so a caller cannot waive it.
