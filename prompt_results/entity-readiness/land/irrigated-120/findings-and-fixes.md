# Findings and fixes — irrigated_120

Ranked Critical / High / Medium / Low. Counts after the enhancement pass:
**0 Critical / 1 High / 2 Medium / 3 Low** (one new Medium). All evidence
source-verified; runtime not re-probed.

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
- **Re-verified: `leases.ts:875-883` (term_loan credit), `:904`, `:1122-1167`;
  `scoring.ts:618-622,1281-1284` (source-verified).** Same root cause as
  `HP-01` (home-place-40) / `RB-01` (river-bottom-80); canonical ID `HP-01`.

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
- **Re-verified: `obligations-night.ts:138-150` still iterates
  `finance.termLoans`; `grep mortgageBalanceCents` still finds only
  `leases.ts:904` as a writer (source-verified).** Shares the canonical fix with
  IRR-F01; treat as the repayment half of the same root cause.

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
- **Re-verified: `scoring.ts:252` (`const`), used at `:419-421,865`
  (source-verified).**

---

## IRR-F04 (Low, corrected) Lease auction pricing constants are private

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
- **Correction (enhancement pass):** the exported
  `leaseAuctionReserveCentsPerAcre` accepts an optional `capRate` input
  (`lease-engine.ts:769-783`), so a caller *can* pass a custom cap rate inside
  (0,1); the clamp is a range check, not an authority guard. The private
  constants remain the real values, and the tool path does not pass `capRate`
  (`land-auctions.ts:105-109`), so the public auction is unaffected. The
  original negative-regression wording is inaccurate. Re-verified
  source-verified.

---

## IRR-F05 (Low, corrected) Implementation note claims "purchase-only (no starting lease)"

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
- **Correction (enhancement pass):** the note says "parcel acquisition basis is
  purchase-only in the catalog", which describes cost-basis derivation
  (`parcelCostBasisCents` prefers the catalog purchase price and falls back to
  market value, `parcel-transfers.ts:113-136`), not tenure. The catalog does
  contain one starting lease (`parcels.json:8-16`), but the note does not claim
  otherwise; reword it as "basis prefers the catalog purchase price (null for
  the starting parcel) and falls back to persisted market value". Re-verified
  source-verified.

---

## New findings (enhancement pass)

## NEW-01 (Medium) Rent-lot reserve diverges from the published catalog rent

- **Severity:** Medium (material price divergence).
- **Evidence class:** source-verified (arithmetic from committed catalog data).
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:93-115`
  (`engineReserveCentsPerAcre` = `purchasePrice × AUCTION_CAP_RATE ×
  SOIL_RENT_MULTIPLIER × cycle`, or `opening_bid / acres` when the price is
  null), `:298-309` (rent lots use this as the reserve), `:450-457` (lease is
  created at the winning per-acre bid); `engine/lease-engine.ts:717-790`;
  catalog `land-auctions/auctions.json` (`auction_irrigated_rent`: opening
  26,000¢, `rent_cents_per_acre` 28,000).
- **Why it matters:** for `irrigated_120` the engine reserve is
  680,000 × 0.032 × 1.12 × cycle ≈ **24,371¢/ac** at cycle 1 (soil A+), while the
  same catalog publishes 28,000¢/ac for the rent lot. The bid path uses the
  engine figure, so the published rent is not what the agent pays and the two
  authorities can drift unnoticed. Same class as `RB-05` (river-bottom-80) and
  `NEW-01` (home-place-40); fix once.
- **Exact fix:** make one source authoritative (use the catalog rent band for
  rent lots, or delete `rent_cents_per_acre`/`reserve_price_cents` from rent
  lots and document the engine formula), and assert agreement at catalog load.
- **Positive regression:** for every rent lot, `get_land_auctions` engine
  reserve equals the catalog figure when present.
- **Negative regression:** a soil-class change still moves the reserve by the
  published multiplier and a below-reserve bid still returns
  `AUCTION_BELOW_RESERVE`.

---

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| IRR-F01 | Confirmed | High; mortgage erased on sale and full net cash credited; canonical HP-01. |
| IRR-F02 | Confirmed | Medium; no repayment path; same canonical root cause as IRR-F01. |
| IRR-F03 | Confirmed | Low; constant still module-private. |
| IRR-F04 | Corrected | Low; `capRate` is an optional caller input on the exported reserve function, so the original negative regression is inaccurate. |
| IRR-F05 | Corrected | Low; the note concerns basis derivation, not tenure. |
| NEW-01 | New | Medium; rent-lot engine reserve (~24,371¢/ac) diverges from catalog rent (28,000¢/ac). |

Counts: **3 confirmed / 2 corrected / 0 invalidated / 1 new**. Runtime not
re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
