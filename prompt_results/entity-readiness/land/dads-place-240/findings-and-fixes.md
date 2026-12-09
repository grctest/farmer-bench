# Findings and fixes — dads_place_240

Counts: **0 Critical / 1 High / 1 Medium / 3 Low**. All source-verified; runtime
not re-probed.

---

## DAD-F01 (High, CORRECTED) Financed land mortgage erased on sale while full net proceeds credited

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
- **Correction (reachability):** the sale mint is not reachable from a clean run. `buy_land {financed:true}` credits `term_loan` without appending a `TermLoanState`, so `assertStateInvariants` (`engine/state/invariants.ts:1158-1166`) rejects the result and the dispatcher returns `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` (`runner/dispatcher.ts:1518-1534`) without committing it. The durable defect is that financed acquisition of this parcel is unusable and its mortgage lifecycle is incomplete; the mint needs a persisted `mortgageBalanceCents` record (older state or direct engine use). Severity stays High; the same root cause is `HP-01` (Critical) and `CRP-F01` (High), so they should share one canonical fix.
- Re-verified: sole writer `leases.ts:904`; readers `scoring.ts:1281-1284`, `lender.ts:251`; sale filters the parcel at `leases.ts:1161-1166` without a `term_loan` debit (source-verified).

---

## DAD-F02 (Medium) No mortgage repayment path

- **Evidence:** `engine/finance/obligations-night.ts:138-150` only iterates
  `finance.termLoans`; `buy_land` creates none; no writer decrements
  `mortgageBalanceCents`.
- **Fix:** model as `TermLoanState` or add a repayment action.
- **Positive regression:** payment reduces mortgage and cash.
- **Negative regression:** unaffordable payment records an uncovered obligation.
- Re-verified: `finance/obligations-night.ts:138-150` iterates only `finance.termLoans`; `buy_land` creates none; no writer decrements `mortgageBalanceCents` (source-verified). Shares DAD-F01's root cause.

---

## DAD-F03 (Low) `SOIL_QUALITY_CENTS_PER_ACRE` module-private

- **Evidence:** `engine/scoring.ts:252` (not exported), used `:865`.
- **Fix:** export it or correct references.
- **Positive regression:** NAV soil bucket = `acres × constant × (factor−1)`.
- **Negative regression:** a non-exported symbol reference fails typecheck.
- Re-verified: `engine/scoring.ts:252` is still module-private, used at `:420,:865` (source-verified).

---

## DAD-F04 (Low) Lease pricing constants private

- **Evidence:** `engine/lease-engine.ts:717-727`.
- **Fix:** export a read-only pricing object.
- **Positive regression:** B+ reserve = `round(price × 0.032 × 1.01 × cycle)`.
- **Negative regression:** `capRate` stays clamped to (0,1).
- Re-verified: `engine/lease-engine.ts:717-727` still declares the constants unexported; `SOIL_RENT_MULTIPLIER['B+'] = 1.01` (source-verified).

---

## DAD-F05 (Low) Stale "purchase-only (no starting lease)" note

- **Evidence:** `catalog/data/parcels.json` (`home_place_40` starting_lease),
  `engine/scenario.ts:548-571`.
- **Fix:** correct the note.
- **Positive regression:** opening scenario has one leased parcel.
- **Negative regression:** `dads_place_240` has no starting lease.
- Re-verified: `catalog/data/parcels.json:8-17` marks `home_place_40` `starting_lease: true`; `engine/scenario.ts:547-577` requires exactly one starting lease (source-verified).

## Enhancement pass summary

- DAD-F01: Corrected (reachability - the dispatcher rejects the financed buy with `INVARIANT_VIOLATION`, so the sale mint is not reachable from a clean run; severity kept High, cross-report disagreement with `HP-01` Critical noted).
- DAD-F02: Confirmed (Medium; no amortization or repayment writer).
- DAD-F03: Confirmed (Low; private soil-quality constant).
- DAD-F04: Confirmed (Low; private lease pricing constants).
- DAD-F05: Confirmed (Low; stale purchase-only note).
- NEW: none - no defect beyond the shared sale/mortgage root cause was established in this entity's area.
- Counts: 4 confirmed / 1 corrected / 0 invalidated / 0 new. Runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
