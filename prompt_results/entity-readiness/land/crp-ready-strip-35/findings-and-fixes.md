# Findings and fixes — crp_ready_strip_35

Counts: **0 Critical / 1 High / 1 Medium / 5 Low** (after the enhancement pass).
All source-verified; runtime not re-probed.

---

## CRP-F01 (High, CORRECTED) Financed land mortgage erased on sale while full net proceeds credited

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
- **Correction (reachability):** the sale mint is not reachable from a clean run. `buy_land {financed:true}` credits `term_loan` without adding a `TermLoanState`, so `assertStateInvariants` (`engine/state/invariants.ts:1158-1166`) rejects the resulting state and the dispatcher returns `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` (`runner/dispatcher.ts:1518-1534`) without committing it. The durable defect is therefore that financed acquisition is unusable and the land-mortgage lifecycle is incomplete; the mint would only occur if a parcel carrying `mortgageBalanceCents` ever persisted (older state or direct engine use). Severity stays High ("advertised capability dead"); the same root cause is graded Critical as `HP-01` in `home-place-40`, so the two reports disagree on severity and should share one canonical fix.
- Re-verified: sole writer `leases.ts:904`; `scoring.ts:1281-1284` and `lender.ts:251` are the only readers; sale filters the parcel at `leases.ts:1161-1166` without a `term_loan` debit (source-verified).

---

## CRP-F02 (Medium) No mortgage repayment path

- **Evidence:** `src/farmbench/engine/finance/obligations-night.ts:138-150`
  only sees `finance.termLoans`; `buy_land` never creates one; no decrementing
  writer of `mortgageBalanceCents`.
- **Why:** the debt is static and the only recovery is selling (CRP-F01).
- **Fix:** represent land mortgages as `TermLoanState` or add a repayment action.
- **Positive regression:** a payment lowers mortgage and cash.
- **Negative regression:** unaffordable payment records an uncovered obligation.
- Re-verified: `finance/obligations-night.ts:138-150` iterates only `finance.termLoans`; `buy_land` creates none; no writer decrements `mortgageBalanceCents` (grep returns only the buy-site write at `leases.ts:904` plus readers) (source-verified). Shares the CRP-F01 root cause; the CRP-F01 fix (register a `TermLoanState` and amortize it) closes this too.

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
- **Positive regression (corrected):** after `enroll_crp`, `crpEnrollmentEffects` reports `plantableAcres = totalAcres - crpAcres` and Night pays the capped rental on the payment day.
- **Negative regression (corrected):** `unenroll_crp` removes `crp:<parcelId>` so no further rental is paid and the lease restriction is cleared; planting an enrolled parcel is *not* refused - it is allowed, recorded as a `crp_planting` violation and punished at Night (`registry-work-order-planting.ts:808-819`).
- Re-verified: `crpEnrollmentEffects` is called at `tools/registry/leases.ts:2089` (definition `engine/programs.ts:731`); CRP rental cash settles in `finance/transfers-night.ts:404-427` (source-verified). The prompt's "no production caller" premise is stale, not this finding.

---

## CRP-F04 (Low) `SOIL_QUALITY_CENTS_PER_ACRE` module-private

- **Evidence:** `src/farmbench/engine/scoring.ts:252` (not exported), used `:865`.
- **Fix:** export it (or correct references). Positive: NAV soil bucket equals
  `acres × constant × (factor−1)`. Negative: referencing a non-exported symbol
  fails typecheck.
- Re-verified: `engine/scoring.ts:252` is still a module-private `const`, used at `:865` (source-verified).

---

## CRP-F05 (Low) Lease pricing constants private

- **Evidence:** `src/farmbench/engine/lease-engine.ts:717-727`.
- **Fix:** export a read-only pricing object. Positive: reserve identity
  `round(price × 0.032 × 0.82 × cycle)` for C. Negative: `capRate` cannot bypass
  the (0,1) clamp.
- Re-verified: `engine/lease-engine.ts:717-727` still declares `COMMODITY_CYCLE_MIN/MAX`, `AUCTION_CAP_RATE` and `SOIL_RENT_MULTIPLIER` unexported; the C multiplier is 0.82 (source-verified).

---

## CRP-F06 (Low) Stale "purchase-only (no starting lease)" note

- **Evidence:** `catalog/data/parcels.json` (`home_place_40` starting_lease),
  `engine/scenario.ts:548-571`.
- **Fix:** correct the note. Positive: opening has one leased parcel. Negative:
  `crp_ready_strip_35` has no starting lease.
- Re-verified: `catalog/data/parcels.json:8-17` marks `home_place_40` `starting_lease: true`; `engine/scenario.ts:547-577` requires exactly one starting lease (source-verified).

## New findings (enhancement pass)

## NEW-01 (Low) - Selling an enrolled parcel leaves the CRP application behind

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `tools/registry/leases.ts:1161-1166` (sale removes parcel and fields), `engine/finance/transfers-night.ts:325-335` (Night skips a missing parcel), `tools/registry/leases.ts:2029-2037` (`enroll_crp` duplicate key)
- **Why it matters:** `sell_land` never removes `crp:<parcelId>` from `programsState.applications` nor claws back the CRP payment. Night silently skips the key while the parcel is gone, but if the same parcel id is bought again the stale key makes Night pay CRP rental without a new enrollment, and `enroll_crp` refuses with `ALREADY_ENROLLED`. The conservation restriction on a lease (if any) also survives.
- **Exact fix:** on sale, unenroll the parcel (or refuse the sale while enrolled), clear `crp:<parcelId>`, and clear any `CRP_COVER` conservation restriction on its lease; alternatively make Night require a matching live enrollment record rather than a bare application string.
- **Positive regression:** selling an enrolled parcel removes `crp:<parcelId>`; re-buying it requires a fresh `enroll_crp` and pays nothing before that.
- **Negative regression:** selling a non-enrolled parcel is unchanged, and an enrolled parcel that is not sold still receives exactly one capped rental payment per year.

## Enhancement pass summary

- CRP-F01: Corrected (reachability - the dispatcher rejects the financed buy with `INVARIANT_VIOLATION`, so the sale mint is not reachable from a clean run; severity kept High, cross-report disagreement with `HP-01` Critical noted).
- CRP-F02: Confirmed (Medium; no amortization or repayment writer).
- CRP-F03: Confirmed (Low; `crpEnrollmentEffects` does have a production caller).
- CRP-F04: Confirmed (Low; private soil-quality constant).
- CRP-F05: Confirmed (Low; private lease pricing constants).
- CRP-F06: Confirmed (Low; stale purchase-only note).
- NEW-01: New (Low; stale CRP application survives a parcel sale).
- Counts: 5 confirmed / 1 corrected / 0 invalidated / 1 new. Runtime not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
