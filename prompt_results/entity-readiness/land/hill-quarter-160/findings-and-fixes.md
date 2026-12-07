# hill_quarter_160 — findings and fixes

Ranked Critical → Low. Evidence classes: source-verified, committed-artifact,
runtime-probed (none), historical. Setup: seed 42, current ruleset, "standard
diversified farm", 365 days.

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

---

## HQ-03 — Missed lease notice has no consequence (silent auto-renewal)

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
