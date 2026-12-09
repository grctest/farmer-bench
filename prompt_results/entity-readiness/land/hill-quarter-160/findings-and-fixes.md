# hill_quarter_160 — findings and fixes

Ranked Critical → Low. Evidence classes: source-verified, committed-artifact,
runtime-probed (none), historical. Setup: seed 42, current ruleset, "standard
diversified farm", 365 days.

Enhancement pass: HQ-01/HQ-02/HQ-04/HQ-05/HQ-06/HQ-07 re-verified and confirmed
(HQ-01 with a reachability nuance); HQ-03 corrected and re-graded Medium -> Low;
NEW-01 added. No finding invalidated. See the summary at the end.

---

## HQ-01 — Financed purchase breaks the ledger/term-loan invariant; debt survives sale

- **Severity:** Critical (state corruption / harness crash).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:860-885,893-905,1153-1167`;
  `src/farmbench/engine/state/invariants.ts:1158-1165`;
  `src/farmbench/engine/scoring.ts:618-622`.
- **Why it matters:** any purchase of this 55.5M¢ parcel after saving enough
  cash will likely be financed; the handler credits `term_loan` without a
  `TermLoanState`, so `assertStateInvariants` throws, and a later sale removes
  the collateral/mortgage record but not the ledger debt.
- **Exact fix:** append a `TermLoanState` for `mortgageCents` in `buy_land`, and
  on `sell_land` debit `term_loan` and remove the parcel's loan from
  `finance.termLoans`.
- **Positive regression:** financed buy at the LTV floor → invariants pass;
  sell → `term_loan` 0 and NAV has neither asset nor debt.
- **Negative regression:** below-LTV down payment is still rejected with no
  state change.
- Re-verified: `leases.ts:860-885` credits `term_loan`, `:893-905` stores only
  `mortgageBalanceCents`, `:1153-1167` never touches `term_loan`/`termLoans`;
  `invariants.ts:1158-1166` throws on the mismatch (source-verified). Nuance:
  the dispatcher runs the invariant after every call
  (`dispatcher.ts:1518-1534`), so the financed buy is rejected and the
  "debt survives sale" case is currently unreachable - it becomes reachable if
  the buy invariant is relaxed or the state is restored from elsewhere. The
  purchase-blocking consequence is real either way.

---

## HQ-02 — Parcel cannot be purchased at opening even with maximum financing

- **Severity:** High (advertised acquirable parcel is unreachable in year 1).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/engine/scenario.ts:83` (10,000,000¢ cash);
  `src/farmbench/engine/parcel-transfers.ts:63-82` (80% LTV floor);
  `src/farmbench/tools/registry/leases.ts:816-859` (cash check);
  `src/farmbench/catalog/data/parcels.json:30-38`.
- **Why it matters:** total = 54,400,000 + 1,088,000 = 55,488,000¢; minimum down
  payment = 11,097,600¢ > 10,000,000¢. Neither a cash buy nor a max-LTV financed
  buy is possible at opening, so the "acquirable" parcel is effectively locked
  until the agent accumulates cash (or wins the rent auction). The prompt's
  persona assumes the agent can decide to buy it.
- **Exact fix:** either lower the catalog price to fit the intended opening
  capital, raise the opening cash/credit line, or expose an explicit
  saving/credit path and document that purchase is a later-season goal. Add a
  reachability assertion in the catalog/opening validation.
- **Positive regression:** with seed 42 and the standard opening, the minimum
  down payment for every purchase-priced parcel is ≤ opening cash (or the test
  asserts the parcel is intentionally deferred).
- **Negative regression:** a parcel priced above the opening capital still
  returns the specific `INSUFFICIENT_FUNDS` code with `requiredCents`, and no
  state changes.
- Re-verified: `scenario.ts:83` `STARTING_CASH_CENTS = 10_000_000`,
  `parcel-transfers.ts:17,63-82` (80% LTV), `leases.ts:816-859`,
  `parcels.json:30-38` (source-verified arithmetic): 160 × 340,000 =
  54,400,000; closing 1,088,000; total 55,488,000; 20% = 11,097,600 > 10,000,000.

---

## HQ-03 (Medium -> Low) — Missed lease notice has no consequence (silent auto-renewal)

- **Severity:** Medium (deadline not real).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lease-engine.ts:678-683,696-720,1392-1420`.
- **Why it matters:** renewal is automatic and rent depends only on landlord
  score, so missing the day-185 notice changes nothing.
- **Exact fix:** grant favorable renewal only with timely notice or accepted
  renegotiation; apply rollover terms on a miss and advertise
  `request_rent_renegotiation`.
- **Positive regression:** missed notice → rolled-over rent + enabling-tool
  notice; timely notice/accepted renegotiation → base terms.
- **Negative regression:** a stale notice cannot terminate a later term.

Correction (enhancement pass, source-verified `lease-engine.ts:1391-1495`):
"changes nothing" is too strong. A timely notice (`noticeDay <= 185`)
terminates instead of renewing (`:1462-1469`), and a miss renews the term at
the landlord-score multiplier, sets `renewalDay =
missedNoticeRecurrenceDay(...)` (`:1448`) and emits a `LEASE_RENEWAL` notice
(`:1470-1483`). What remains true is narrower: the renewal rent carries no
penalty for the miss (it is the same multiplier either way), and the
renegotiation path is a separate voluntary request, so the deadline costs the
exit option but not money. Re-graded Low; the fix idea (rollover terms on a
miss) is still valid but is a design improvement, not a defect blocker.
Re-verified with `lease-shared.ts:20-31`, `land-auctions.ts:602-654`.

---

## HQ-04 — Sale-lot auction can mint NAV (reserve far below booked market value)

- **Severity:** Critical (money mint).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:520-560`;
  `src/farmbench/catalog/data/land-auctions/auctions.json`;
  `src/farmbench/catalog/data/parcels.json:63-71`.
- **Why it matters:** the `dads_place_240` sale lot has reserve 6,300,000¢ but on
  a win books `marketValueCents = 790,000 × 240 + 2% closing = 193,392,000¢`:
  ~187M¢ NAV
  from ~6.3M¢ cash. Shared auction outlet for all entities.
- **Exact fix:** set `marketValueCents` to the paid `totalCents` (or cap the NAV
  mark at the paid price) and reconcile catalog reserve with catalog value.
- **Positive regression:** winning a sale lot makes NAV land equal the amount
  paid; no instantaneous gain.
- **Negative regression:** a lot priced at catalog value settles identically and
  cannot be re-won (`ALREADY_HELD`).
- Re-verified: `land-auctions.ts:522-530` books `marketValueCents` from
  `parcelSaleQuoteCents` (catalog price × acres + closing), `:555-562` stores it
  on the parcel, while `:509-511` charges only the bid + closing
  (source-verified arithmetic): `dads_place_240` 790,000 × 240 + 2% =
  193,392,000 vs a 6,300,000 reserve (`auctions.json:64-75`,
  `parcels.json:62-72`). Cross-report: `river-bottom-80` RB-04 is the same
  shared outlet/root cause; fix once in `land-auctions.ts`.

---

## HQ-05 — Rent-auction reserve disagrees with catalog rent

- **Severity:** Medium (material price divergence).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:96-120,290-310`;
  `src/farmbench/engine/lease-engine.ts:769-792`;
  `src/farmbench/catalog/data/land-auctions/auctions.json`.
- **Why it matters:** engine reserve ≈ 8,922¢/ac vs catalog 28,000¢/ac. The bid
  path uses the engine figure, so the published rent is not what the agent pays.
- **Exact fix:** make one source authoritative and assert agreement at catalog
  load.
- **Positive regression:** every rent lot's displayed reserve equals the engine
  reserve and the catalog figure (when present).
- **Negative regression:** soil class change still moves the reserve by the
  published multiplier.
- Re-verified: `lease-engine.ts:768-791` (`340,000 × 0.032 × 0.82 × cycle` =
  8,922 at cycle 1), `land-auctions.ts:300-316` (rent reserve = engine figure,
  display = catalog), `auctions.json:4-15` (28,000) (source-verified
  arithmetic). The C multiplier 0.82 is at `lease-engine.ts:721-727`.

---

## HQ-06 — `SOIL_QUALITY_CENTS_PER_ACRE` is private, not a public symbol

- **Severity:** Low (symbol/doc drift).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:252` (non-exported), used at
  `:419-421`.
- **Why it matters:** the prompt cites it as an authority; it cannot be
  imported. The mechanic is live.
- **Exact fix:** export the constant (and barrel it) or correct the docs.
- **Positive regression:** the constant is importable and equals the NAV value.
- **Negative regression:** NAV soil adjustment is unchanged after exporting.
- Re-verified: `scoring.ts:252` is still a module-private `const` (used at
  `:419-421`); no export (source-verified).

---

## HQ-07 — Sale basis ignores recorded acquisition basis; losses not written off

- **Severity:** Medium (wrong capital gain).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:888-892,1077-1120`;
  `src/farmbench/engine/parcel-transfers.ts:94-136`.
- **Why it matters:** for an auction-acquired parcel, basis comes from the
  catalog price rather than what was paid; on a loss the gain is floored to zero
  and residual basis is never posted.
- **Exact fix:** use the recorded basis (`landBasisKey(parcelId)`) and post a
  loss entry when `salePrice < basis`.
- **Positive regression:** buy at auction for X, sell at quote, gain = sale − X.
- **Negative regression:** a profitable sale posts exactly one gain entry and
  the ledger stays balanced.
- Re-verified: `leases.ts:1080-1085` passes the catalog per-acre price into
  `parcelCostBasisCents`, which prefers it over `held.marketValueCents`
  (`parcel-transfers.ts:113-136`); `parcelCapitalGainCents` floors at zero
  (`:94-105`) and `bookBasisCents = min(costBasis, salePrice)` (`leases.ts:1121`)
  with no loss posting (source-verified). The recorded basis
  (`recordPurchaseBasis(landBasisKey(...))`, `leases.ts:888-892`) is never read
  on the sale path; the tax filing pass derives basis from the ledger land
  credit instead (`tax.ts:1086-1116`, `finance-tax.ts:47-78`).

---

## NEW-01 (Low) `bidCents` changes unit between sale and rent lots

- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/tools/registry/land-auctions.ts:307-330,346-372,453,509`
- **Why it matters:** the same public argument `bidCents` (aliases
  `bidCentsPerAcre`/`bid`) is a **total price** for sale lots (`priceCents =
  Math.round(bidCents)`, compared with the catalog reserve) but a **per-acre
  rent** for rent/renewal lots (`agentBidCentsPerAcre: bidCents`,
  `annualRentCentsPerAcre: bidCents`, compared with the engine per-acre
  reserve). The catalog reuses `reserve_price_cents` with the same split
  meaning (`auctions.json:8-10` rent = 28,000/acre vs `:20-21` sale = 6,200,000
  total). An agent copying a sale-lot bid style onto a rent lot can sign a lease
  at a thousand-fold rent, and vice versa the bid silently fails the reserve.
- **Exact fix:** split the argument by kind (`bidCents` total for sale,
  `bidCentsPerAcre` for rent) and reject the wrong one with a specific code; or
  normalise both to per-acre in the schema and convert once in the handler.
- **Positive regression:** a rent bid of the displayed 28,000 (per acre)
  produces a lease at 28,000¢/acre, and a sale bid of 6,300,000 buys the sale
  lot; passing the wrong unit is rejected with a clear code.
- **Negative regression:** the existing neighbour/outbid settlement and
  `ALREADY_HELD` paths are unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| HQ-01 | Confirmed (source-verified); sale case currently unreachable |
| HQ-02 | Confirmed (source-verified arithmetic) |
| HQ-03 | Corrected and re-graded Medium -> Low |
| HQ-04 | Confirmed (source-verified arithmetic); same root cause as river-bottom-80 RB-04 |
| HQ-05 | Confirmed (source-verified arithmetic) |
| HQ-06 | Confirmed (source-verified) |
| HQ-07 | Confirmed (source-verified) |
| NEW-01 | New (Low, source-verified) |

Counts: confirmed 6, corrected 1, invalidated 0, superseded 0, needs-runtime 0,
new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-LAND-DEBT` - Financed land registers/retires a TermLoanState; sale nets payoff. Source: `tools/registry/leases.ts; engine/lender.ts; engine/scoring.ts; engine/state/invariants.ts`. Test: `tests/unit/engine/enh-land-finance.test.ts`.
- `FIX-AUCTION-NAV` - Auction win marks NAV at amount paid; reserve reconciled. Source: `tools/registry/land-auctions.ts; catalog/data/land-auctions/auctions.json`. Test: `tests/unit/engine/enh-auction-nav.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
