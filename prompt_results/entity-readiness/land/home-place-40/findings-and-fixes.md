# home_place_40 — findings and fixes

Ranked Critical → Low. Evidence classes: source-verified, committed-artifact,
runtime-probed (none), historical. Setup for any scenario: seed 42, current
ruleset, "standard diversified farm", 365 days.

---

## HP-01 — Financed land purchase breaks the ledger/term-loan invariant and never retires the debt

- **Severity:** Critical (state corruption / harness crash).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:860-885` (buy posts
  `term_loan` credit), `:893-905` (only `mortgageBalanceCents` is stored),
  `:1153-1167` (sale drops parcel but not debt);
  `src/farmbench/engine/state/invariants.ts:1158-1165` (equality check);
  `src/farmbench/engine/scoring.ts:618-622` (term-loan debt from
  `finance.termLoans`).
- **Why it matters:** `buy_land {financed:true}` credits the `term_loan` ledger
  account without appending a `TermLoanState`. The next
  `assertStateInvariants` throws "ledger term loans must equal the finance loan
  balances". The mortgage is also only stored on the parcel, so a later sale
  removes the collateral and liability record while the ledger debt survives.
  For higher-priced parcels this is the only affordable acquisition path.
- **Exact fix:** in the `mortgageCents > 0` branch, register a `TermLoanState`
  (id, `balanceCents: mortgageCents`, due day/year, rate) in
  `finance.termLoans` alongside the ledger posting; on `sell_land`, debit
  `term_loan` for the outstanding loan(s) tied to the parcel and remove them
  from `finance.termLoans` before/with removing `mortgageBalanceCents`.
- **Positive regression:** buy a parcel with `financed:true, amountCents` at the
  LTV floor, run `assertStateInvariants` (passes), sell it, and assert
  `accountBalanceCents(ledger,'term_loan') === 0` and NAV has neither the land
  asset nor the debt.
- **Negative regression:** a financed buy must still reject `amountCents` below
  the 80% LTV floor (`VALIDATION_ERROR`, no state change), and selling a leased
  parcel must still fail (no debt/asset mutation).

---

## HP-02 — Yard `shed`/`hopper` features are display-only labels

- **Severity:** High (advertised capability that is not simulated).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/catalog/data/parcels.json:12`;
  `src/farmbench/catalog/parcels.ts:14-17`;
  `src/farmbench/engine/scenario.ts:695-712` (label copied to field);
  `src/farmbench/tools/registry/observability.ts:557-575` (display).
  `rg 'shed|hopper' src/farmbench` finds no other consumer for these two
  features (home_yard is consumed by `water-rights.ts:112-114`).
- **Why it matters:** the entity is described as carrying yard, shed and hopper
  ground, but only `home_yard` changes anything (well / setback). `shed` and
  `hopper` create no structure, storage capacity or economic effect, so
  `get_field_status` advertises assets the simulation does not model.
- **Exact fix:** either materialize the features as starting structures / bin
  capacity (e.g. via `structures.ts` build options or scenario starting
  structures) or remove them from the catalog and document that home_place has
  only a yard. Do not publish a feature with no consumer as a capability.
- **Positive regression:** opening state for `home_place_40` exposes a real
  machine shed and hopper grain bin (structure ids present in
  `state.structures` with capacity), and `get_field_status` features map to
  those ids.
- **Negative regression:** a parcel without those features creates no
  structures and its NAV/structures bucket is byte-identical to today.

---

## HP-03 — Starting lease advertises 22,500¢/ac while charging 12% of it

- **Severity:** Medium (materially misleading readout / hidden discount).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scenario.ts:95`
  (`STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12`), `:561-574` (rent 108,000¢ but
  `annualRentCentsPerAcre: 22_500`); `src/farmbench/engine/lease-engine.ts:256-262`
  (only annual total validated).
- **Why it matters:** `annualRentCentsPerAcre × acres = 900,000` but the
  agreement and each installment total 108,000¢. Any status view that reports
  the per-acre field tells the agent $225/ac while Night charges $27/ac. The
  discount is intentional calibration but is not represented consistently.
- **Exact fix:** store the effective per-acre rent (`annualRentCents / acres`)
  on the agreement, or document/report the discount factor explicitly and add
  an invariant that `annualRentCentsPerAcre × acres === annualRentCents` for
  fixed leases.
- **Positive regression:** for the starting lease,
  `agreement.annualRentCentsPerAcre * agreement.acres === agreement.annualRentCents`
  and the status view shows the same figure Night charges.
- **Negative regression:** a catalog rent of 22,500¢/ac with no discount factor
  still charges 900,000¢/yr.

---

## HP-04 — A missed lease notice has no consequence (silent auto-renewal)

- **Severity:** Medium (deadline is not real / agent friction).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lease-engine.ts:678-683`
  (`leaseRenewsAutomatically`), `:696-720` (`leaseRenewalTerms` uses notice only
  for the already-automatic decision), `:1392-1420` (renewal pass).
- **Why it matters:** the audit contract asks that a missed notice be a real
  deadline loss with a renegotiation path rather than silent renewal. Today the
  lease renews whether or not notice was given, and rent depends only on
  landlord score; the 185-day notice is informational.
- **Exact fix:** make timely notice (or an accepted renegotiation) a condition
  for the favorable renewal terms; on a missed notice apply the published
  rollover terms (or higher rent) and surface the renegotiation enabling tool.
- **Positive regression:** no notice by day 185 → renewal at the rolled-over
  terms and a notice naming `request_rent_renegotiation`; giving notice or an
  accepted renegotiation restores the base terms.
- **Negative regression:** a timely notice still terminates when requested
  (`terminate_lease` clears the entry) and a stale notice cannot end a later
  term.

---

## HP-05 — Buyout price comes from an unrelated parcel; sale-lot auction can mint NAV

- **Severity:** High (economically exploitable / arbitrary valuation).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/tools/registry/leases.ts:175-186,792-810`
  (buyout = minimum published price, 180,000¢/ac from the CRP strip);
  `src/farmbench/tools/registry/land-auctions.ts:520-560` (sale sets
  `marketValueCents` from catalog price);
  `src/farmbench/catalog/data/land-auctions/auctions.json` (`dads_place_240`
  reserve 6,300,000¢) and `parcels.json:63-71` (790,000¢/ac × 240).
- **Why it matters:** `home_place_40` has no price of its own, so its buyout is
  set by a different parcel's price. Separately, the shared auction outlet lets
  an agent win `dads_place_240` for ~6.3M¢ and immediately book
  ~193.4M¢ in NAV (catalog price plus 2% closing as basis), a money mint. For
  home_place the first defect makes its
  capital value arbitrary; the second is a shared outlet risk.
- **Exact fix:** publish a dedicated `purchase_price_cents_per_acre` (or
  buyout price) for the starting parcel and use it; for sale lots, set
  `marketValueCents = totalCents actually paid` (or cap the NAV mark to paid
  price) and align `reserve_price_cents` with the catalog market value.
- **Positive regression:** buying out `home_place_40` uses its own published
  price; winning a sale lot sets NAV market value equal to the paid total (or
  the catalog value only when the reserve is at that value).
- **Negative regression:** a sale lot with reserve equal to catalog value still
  prices identically, and a parcel with no published price is `NOT_FOR_SALE`
  rather than silently priced from another parcel.

---

## HP-06 — `SOIL_QUALITY_CENTS_PER_ACRE` is private, not a public symbol

- **Severity:** Low (localized symbol/doc drift).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:252` (`const`, not `export`),
  used at `:419-421`.
- **Why it matters:** the prompt and design map cite
  `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` as a public authority, but it cannot
  be imported. The mechanic is live; only the symbol is private.
- **Exact fix:** `export const SOIL_QUALITY_CENTS_PER_ACRE = 8_000;` (and add it
  to any public barrel if land value is meant to be inspectable), or correct the
  documentation to reference it as an internal constant.
- **Positive regression:** the constant is importable and equals the value used
  in the NAV soil adjustment.
- **Negative regression:** NAV soil adjustment is unchanged (8,000 × acres ×
  (factor − 1)) after exporting.

---

## HP-07 — Sale basis ignores the recorded acquisition basis and does not write off a loss

- **Severity:** Medium (wrong capital-gain reporting).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:888-892` (records actual
  basis), `:1077-1120` (sale re-derives basis from catalog price and floors
  gain at zero), `src/farmbench/engine/parcel-transfers.ts:94-105,113-136`.
- **Why it matters:** a parcel bought through an auction at a price different
  from the catalog price reports capital gain against the catalog basis, not
  what was paid. On a loss the gain is floored to zero and the remaining basis
  is never written off the `land` account.
- **Exact fix:** read the recorded basis (`landBasisKey(parcelId)` in
  `state.tax`/basis store) for `parcelCostBasisCents`, and post a loss entry
  (debit loss account) when `salePrice < basis` instead of silently dropping
  the difference.
- **Positive regression:** buy at auction for X, sell at the engine quote, and
  the reported gain equals `sale − recordedBasis`.
- **Negative regression:** a profitable sale still posts exactly one
  `other_income` gain entry and the ledger stays balanced.
