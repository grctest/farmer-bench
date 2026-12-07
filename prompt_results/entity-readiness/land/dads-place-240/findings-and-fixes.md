# Findings and fixes — dads_place_240

Counts: **0 Critical / 1 High / 1 Medium / 3 Low**. All source-verified; runtime
not re-probed.

---

## DAD-F01 (High) Financed land mortgage erased on sale while full net proceeds credited

- **Evidence:** `src/farmbench/tools/registry/leases.ts:849-905` (financed buy
  sets `mortgageBalanceCents`, posts `term_loan`), `:1122-1166` (sale credits
  cash, removes parcel). Sole writer of `mortgageBalanceCents` is `:904`.
  Readers: `engine/scoring.ts:1281-1284`, `engine/lender.ts:251`.
- **Why:** the liability exists only on the parcel record, so selling deletes it
  and mints cash equal to the balance. The `term_loan` ledger balance is never
  summed into obligations.
- **Fix:** settle `held.mortgageBalanceCents` inside `sell_land` (reduce seller
  net cash, post a `term_loan` debit), or model it as `finance.termLoans` with
  Night amortization.
- **Positive regression:** financed buy → sale: cash delta ≤ `saleNet − mortgage`;
  no mortgage remains.
- **Negative regression:** outright buy → sale still credits full proceeds and
  removes land NAV once.

---

## DAD-F02 (Medium) No mortgage repayment path

- **Evidence:** `engine/finance/obligations-night.ts:138-150` only iterates
  `finance.termLoans`; `buy_land` creates none; no writer decrements
  `mortgageBalanceCents`.
- **Fix:** model as `TermLoanState` or add a repayment action.
- **Positive regression:** payment reduces mortgage and cash.
- **Negative regression:** unaffordable payment records an uncovered obligation.

---

## DAD-F03 (Low) `SOIL_QUALITY_CENTS_PER_ACRE` module-private

- **Evidence:** `engine/scoring.ts:252` (not exported), used `:865`.
- **Fix:** export it or correct references.
- **Positive regression:** NAV soil bucket = `acres × constant × (factor−1)`.
- **Negative regression:** a non-exported symbol reference fails typecheck.

---

## DAD-F04 (Low) Lease pricing constants private

- **Evidence:** `engine/lease-engine.ts:717-727`.
- **Fix:** export a read-only pricing object.
- **Positive regression:** B+ reserve = `round(price × 0.032 × 1.01 × cycle)`.
- **Negative regression:** `capRate` stays clamped to (0,1).

---

## DAD-F05 (Low) Stale "purchase-only (no starting lease)" note

- **Evidence:** `catalog/data/parcels.json` (`home_place_40` starting_lease),
  `engine/scenario.ts:548-571`.
- **Fix:** correct the note.
- **Positive regression:** opening scenario has one leased parcel.
- **Negative regression:** `dads_place_240` has no starting lease.
