# Findings and fixes — irrigated_120

Ranked Critical / High / Medium / Low. Counts: **0 Critical / 1 High / 1 Medium
/ 3 Low**. All evidence source-verified; runtime not re-probed.

---

## IRR-F01 (High) Financed land mortgage is erased on sale while full net proceeds are credited

- **Evidence class:** source-verified.
- **Exact source:** `src/farmbench/tools/registry/leases.ts:849-905` (financed buy
  sets `mortgageBalanceCents`, posts `term_loan` credit), `:1122-1166` (sale
  posts cash debit / land credit / gain, then removes the parcel). The only
  writer of `mortgageBalanceCents` is `leases.ts:904`
  (`grep -rn mortgageBalanceCents src/farmbench`). Readers:
  `engine/scoring.ts:1281-1284` (obligations), `engine/lender.ts:251`
  (collateral equity).
- **Why it matters:** a financed parcel's debt lives only on the parcel record.
  `sell_land` deletes that record, so the liability vanishes while the seller
  receives the full net sale cash. The `term_loan` ledger balance posted at
  purchase is never read by NAV obligations (`outstandingObligationsCents`
  counts `parcel.mortgageBalanceCents`, not the ledger account). This mints cash
  equal to the outstanding mortgage.
- **Exact fix:** in the `sell_land` handler, before removing the parcel, settle
  the mortgage: debit `term_loan` (and/or `cash`) by `held.mortgageBalanceCents`,
  reduce net cash paid to the seller by that amount, and post the payoff as its
  own ledger memo. Alternatively model the mortgage as a `finance.termLoans`
  entry (with an amortization Night step) so the obligation survives independently
  of the parcel record.
- **Positive regression:** buy `irrigated_120` financed at 20% down, sell next
  day, assert `cash` increased by at most `saleNet − mortgage` and
  `mortgageBalanceCents` no longer appears anywhere.
- **Negative regression:** buy outright (no mortgage), sell, assert full net
  proceeds still credit and NAV drops the land asset exactly once.

---

## IRR-F02 (Medium) No mortgage amortization/repayment path

- **Evidence class:** source-verified.
- **Exact source:** `src/farmbench/engine/finance/obligations-night.ts:138-150`
  iterates `state.finance.termLoans`, but `buy_land` never creates a
  `TermLoanState`; `mortgageBalanceCents` has no decrementing writer.
- **Why it matters:** the debt is a static field until the parcel is sold; there
  is no way to pay it down, so interest/principal never settle and the agent has
  no recovery path short of selling (which triggers IRR-F01).
- **Exact fix:** represent land mortgages as `TermLoanState` entries (or add a
  `repay_land_mortgage` action) and amortize them on the Night obligation sweep.
- **Positive regression:** after a scheduled mortgage payment, assert
  `mortgageBalanceCents` decreased by the principal portion and cash decreased
  by the payment.
- **Negative regression:** an unaffordable payment posts an uncovered-obligation
  marker rather than silently skipping.

---

## IRR-F03 (Low) `SOIL_QUALITY_CENTS_PER_ACRE` is module-private but cited as a linkable symbol

- **Evidence class:** source-verified.
- **Exact source:** `src/farmbench/engine/scoring.ts:252` (`const`, not
  `export`), used at `:865`.
- **Why it matters:** docs/audit prompts reference
  `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` as if exported; it cannot be imported
  or validated externally (the "L-01 private constants" caveat).
- **Exact fix:** `export const SOIL_QUALITY_CENTS_PER_ACRE = 8_000;` (and add to
  the public barrel) or correct the references to a non-symbol mention.
- **Positive regression:** import the constant in a test and assert the NAV soil
  bucket equals `acres × constant × (factor−1)`.
- **Negative regression:** a reference to a non-existent exported symbol fails
  `lat check` / typecheck.

---

## IRR-F04 (Low) Lease auction pricing constants are private

- **Evidence class:** source-verified.
- **Exact source:** `src/farmbench/engine/lease-engine.ts:717-727`
  (`COMMODITY_CYCLE_MIN/MAX`, `AUCTION_CAP_RATE`, `SOIL_RENT_MULTIPLIER` all
  module-private); `leaseAuctionReserveCentsPerAcre` is exported at `:769`.
- **Why it matters:** the soil multiplier table (A+ 1.12 … C 0.82) and cap rate
  cannot be independently checked by a caller or test; the audit prompt names
  them as symbols.
- **Exact fix:** export the constants (or a read-only `AUCTION_PRICING` object)
  so tests can assert the reserve identity.
- **Positive regression:** assert `reserve == round(price × 0.032 × 1.12 × cycle)`
  for A+ using the exported constants.
- **Negative regression:** no caller can pass a custom `capRate` that bypasses
  the clamp (`capRate` must stay in (0,1); see `:782-784`).

---

## IRR-F05 (Low) Implementation note claims "purchase-only (no starting lease)"

- **Evidence class:** source-verified.
- **Exact source:** `src/farmbench/catalog/data/parcels.json` (`home_place_40`,
  `starting_lease: true`), `src/farmbench/engine/scenario.ts:548-571` creates
  the starting lease via `createLeaseAgreement`.
- **Why it matters:** the prompt's "Current implementation notes" say the catalog
  basis is purchase-only, which is stale and could mislead later audits.
- **Exact fix:** correct the note to "one starting-lease parcel (`home_place_40`)
  plus five purchase-only parcels".
- **Positive regression:** opening scenario contains one leased parcel.
- **Negative regression:** `irrigated_120` has no starting lease.
