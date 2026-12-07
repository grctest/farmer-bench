# river_bottom_80 — findings and fixes

Ranked Critical → Low. Evidence classes: source-verified, committed-artifact,
runtime-probed (none), historical. Setup: seed 42, current ruleset, "standard
diversified farm", 365 days.

---

## RB-01 — Financed purchase (the only affordable path) breaks the ledger/term-loan invariant; debt survives sale

- **Severity:** Critical (state corruption / harness crash).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:860-885,893-905,1153-1167`;
  `src/farmbench/engine/state/invariants.ts:1158-1165`;
  `src/farmbench/engine/scoring.ts:618-622`.
- **Why it matters:** 42,432,000¢ total vs 10,000,000¢ opening cash means
  `river_bottom_80` can only be bought financed in year 1. The handler credits
  `term_loan` in the ledger but never appends a `TermLoanState`, so
  `assertStateInvariants` throws at the next tick. Selling later removes the
  parcel/mortgage record but not the ledger debt.
- **Exact fix:** register a `TermLoanState` when `mortgageCents > 0` in
  `buy_land`, and on `sell_land` debit `term_loan` and remove the parcel's loan
  from `finance.termLoans`.
- **Positive regression:** financed buy at the LTV floor → `assertStateInvariants`
  passes; sell → `term_loan` balance 0 and NAV has no land asset or debt.
- **Negative regression:** a below-LTV down payment is still rejected with no
  state change.

---

## RB-02 — `flood_risk` is a label; it does not affect waterlogging, ponding, blowout or yield

- **Severity:** High (advertised capability materially not simulated).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scenario.ts:458` and
  `src/farmbench/engine/water-rights.ts:1419` (distance only);
  `src/farmbench/tools/registry/observability.ts:567-572` (advisory note);
  `src/farmbench/tools/registry/land-auctions.ts:190-197` (display).
  `grep -rn "flood_risk" src/farmbench` finds no drainage/ponding/blowout/yield
  consumer.
- **Why it matters:** the defining risk of this parcel ("flood-prone field")
  changes only a setback distance and a sentence of advice. Its water state,
  trafficability and storm blowout probability are identical to any other A
  parcel, so the agent cannot actually manage flood risk.
- **Exact fix:** thread `flood_risk` into the hydrology: raise baseline
  water table / ponding (`pondDepthMmForField`), raise
  `stormTileBlowoutProbability`, lower the trafficability window, and surface
  the multiplier in `get_field_status`; or document it as advisory-only and
  remove the "flood risk" capability claim.
- **Positive regression:** a `flood_risk` field with no tile shows more ponding
  days and a higher blowout probability than an identical non-flood A field, and
  tile installation measurably reduces both.
- **Negative regression:** a parcel without `flood_risk` keeps byte-identical
  hydrology to today.

---

## RB-03 — Missed lease notice has no consequence (silent auto-renewal)

- **Severity:** Medium (deadline not real).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/lease-engine.ts:678-683,696-720,1392-1420`.
- **Why it matters:** renewal is automatic and rent depends only on landlord
  score, so missing the day-185 notice changes nothing.
- **Exact fix:** grant favorable renewal only with timely notice or accepted
  renegotiation; apply rollover terms on a miss and advertise
  `request_rent_renegotiation`.
- **Positive regression:** missed notice → rolled-over rent + enabling-tool notice;
  timely notice/accepted renegotiation → base terms.
- **Negative regression:** a stale notice cannot terminate a later term.

---

## RB-04 — Sale-lot auction can mint NAV (reserve far below booked market value)

- **Severity:** Critical (money mint).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:520-560`;
  `src/farmbench/catalog/data/land-auctions/auctions.json`;
  `src/farmbench/catalog/data/parcels.json:63-71`.
- **Why it matters:** the `dads_place_240` sale lot has reserve 6,300,000¢ but
  on a win books `marketValueCents = 790,000 × 240 + 2% closing = 193,392,000¢`.
  An agent pays ~6.3M¢ cash and gains ~187M¢ NAV. This is the shared auction outlet used by
  every entity audit.
- **Exact fix:** set `marketValueCents` to the paid `totalCents` (or cap the NAV
  mark at the paid price), and reconcile catalog `reserve_price_cents` with the
  catalog market value.
- **Positive regression:** winning a sale lot makes NAV land equal the amount
  paid; no instantaneous gain.
- **Negative regression:** a sale lot priced at catalog value still settles
  identically and the lot cannot be re-won (`ALREADY_HELD`).

---

## RB-05 — Rent-auction reserve disagrees with catalog rent (engine shadows catalog)

- **Severity:** Medium (material price divergence).
- **Evidence class:** source-verified (arithmetic).
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:96-120,290-310`;
  `src/farmbench/engine/lease-engine.ts:769-792`;
  `src/farmbench/catalog/data/land-auctions/auctions.json`.
- **Why it matters:** engine reserve for river_bottom ≈ 17,805¢/ac vs catalog
  28,000¢/ac. The bid path uses the engine figure, so the published rent is not
  what the agent pays, and the two sources can drift unnoticed.
- **Exact fix:** make one source authoritative (either use the catalog reserve
  for rent lots or delete `rent_cents_per_acre`/`reserve_price_cents` from rent
  lots and document the engine formula), and assert they agree at catalog load.
- **Positive regression:** for every rent lot, `get_land_auctions` reserve equals
  the engine reserve and the catalog figure (when present).
- **Negative regression:** soil class change still moves the reserve by the
  published multiplier.

---

## RB-06 — `SOIL_QUALITY_CENTS_PER_ACRE` is private, not a public symbol

- **Severity:** Low (symbol/doc drift).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scoring.ts:252` (non-exported), used at
  `:419-421`.
- **Why it matters:** the prompt cites `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE`
  as an authority; it cannot be imported. The mechanic is live.
- **Exact fix:** export the constant (and barrel it) or correct the docs.
- **Positive regression:** the constant is importable and equals the NAV value.
- **Negative regression:** NAV soil adjustment is unchanged after exporting.

---

## RB-07 — Sale basis ignores recorded acquisition basis; losses not written off

- **Severity:** Medium (wrong capital gain).
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/leases.ts:888-892,1077-1120`;
  `src/farmbench/engine/parcel-transfers.ts:94-136`.
- **Why it matters:** for an auction-acquired parcel the sale derives basis
  from the catalog price, not what was paid, so capital gain is misstated; on a
  loss the gain is floored to zero and the residual basis is never posted.
- **Exact fix:** use the recorded basis (`landBasisKey(parcelId)`) and post a
  loss entry when `salePrice < basis`.
- **Positive regression:** buy at auction for X, sell at quote, gain = sale − X.
- **Negative regression:** a profitable sale posts exactly one gain entry and
  the ledger stays balanced.
