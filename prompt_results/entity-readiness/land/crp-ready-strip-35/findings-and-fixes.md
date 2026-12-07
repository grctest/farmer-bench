# Findings and fixes — crp_ready_strip_35

Counts: **0 Critical / 1 High / 1 Medium / 4 Low**. All source-verified; runtime
not re-probed.

---

## CRP-F01 (High) Financed land mortgage erased on sale while full net proceeds credited

- **Evidence:** `src/farmbench/tools/registry/leases.ts:849-905` (sets
  `mortgageBalanceCents`, posts `term_loan`), `:1122-1166` (sale credits cash,
  removes parcel). Sole writer of `mortgageBalanceCents` is `:904`; readers
  `engine/scoring.ts:1281-1284`, `engine/lender.ts:251`.
- **Why:** the debt is attached only to the parcel record; deleting it on sale
  mints cash equal to the outstanding balance. `term_loan` ledger balance is
  never summed into obligations.
- **Fix:** settle `held.mortgageBalanceCents` in `sell_land` (reduce seller net
  cash and post a `term_loan` debit), or model it as `finance.termLoans` with a
  Night amortization step.
- **Positive regression:** financed buy then sale → cash delta ≤
  `saleNet − mortgage`; no lingering mortgage.
- **Negative regression:** outright buy then sale still credits full proceeds and
  drops land NAV once.

---

## CRP-F02 (Medium) No mortgage repayment path

- **Evidence:** `src/farmbench/engine/finance/obligations-night.ts:138-150`
  only sees `finance.termLoans`; `buy_land` never creates one; no decrementing
  writer of `mortgageBalanceCents`.
- **Why:** the debt is static and the only recovery is selling (CRP-F01).
- **Fix:** represent land mortgages as `TermLoanState` or add a repayment action.
- **Positive regression:** a payment lowers mortgage and cash.
- **Negative regression:** unaffordable payment records an uncovered obligation.

---

## CRP-F03 (Low) Stale premise: `crpEnrollmentEffects` has no production caller

- **Evidence:** called at `src/farmbench/tools/registry/leases.ts:2089`;
  defined `src/farmbench/engine/programs.ts:731`. CRP rental cash IS settled at
  Night (`finance/transfers-night.ts:404-424`), not merely returned as data.
- **Why:** the prompt/notes claim it is dead and that CRP effects are read-only
  response data. In source it has a live caller; only the *return object*
  (plantable/insurance/rent acres) is informational. Mislabeling leads future
  audits to "fix" a wired helper.
- **Fix:** correct the note to "`crpEnrollmentEffects` feeds the enroll_crp
  response; the cash rental is settled by `transfers-night`". If a real gap is
  wanted, it is that `enrollmentEffects` does not adjust any persisted acre
  counter directly.
- **Positive regression:** after `enroll_crp`, planting the parcel is refused.
- **Negative regression:** `unenroll_crp` re-enables planting and clears the
  restriction.

---

## CRP-F04 (Low) `SOIL_QUALITY_CENTS_PER_ACRE` module-private

- **Evidence:** `src/farmbench/engine/scoring.ts:252` (not exported), used `:865`.
- **Fix:** export it (or correct references). Positive: NAV soil bucket equals
  `acres × constant × (factor−1)`. Negative: referencing a non-exported symbol
  fails typecheck.

---

## CRP-F05 (Low) Lease pricing constants private

- **Evidence:** `src/farmbench/engine/lease-engine.ts:717-727`.
- **Fix:** export a read-only pricing object. Positive: reserve identity
  `round(price × 0.032 × 0.82 × cycle)` for C. Negative: `capRate` cannot bypass
  the (0,1) clamp.

---

## CRP-F06 (Low) Stale "purchase-only (no starting lease)" note

- **Evidence:** `catalog/data/parcels.json` (`home_place_40` starting_lease),
  `engine/scenario.ts:548-571`.
- **Fix:** correct the note. Positive: opening has one leased parcel. Negative:
  `crp_ready_strip_35` has no starting lease.
