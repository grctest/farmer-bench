# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/11-land-expansion-leasing-farmer.md`. All claims are
`source-verified`; no runtime probe was executed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash,
money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material friction), **Low** (localized schema/document/helper drift).

---

## LAND-02 — High — Self-approved, repeatable rent renegotiation with no per-year cap

**Files / symbols**
- `src/farmbench/tools/registry/land-auctions.ts` — `request_rent_renegotiation` (order 108) and `decide_rent_renegotiation` (order 108.5)
- `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`
- `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`
- `src/farmbench/engine/lease-engine.ts#withLeaseAnnualRent`
- `src/farmbench/tools/registry/community.ts#negotiate_lease` (order 89)

**Evidence**
- `decide_rent_renegotiation` is an ordinary agent-admitted tool. Its handler calls
  `decideRentRenegotiationForState` with only the `requestId` and `decision`; the
  same agent that called `request_rent_renegotiation` can immediately accept its
  own request.
- `renegotiateLeaseRent` computes
  `fair = currentRent * cycle * (1 + (50 - score) / 1000)` and accepts any
  `requested` at or above `0.9 * fair` (or clamps above `1.1 * fair`).
  `fair` is anchored to the **current** rent, so every accepted renegotiation
  lowers the anchor.
- `withLeaseAnnualRent` writes the new rent and stamps `lastRenegotiatedYearIndex`,
  but no code anywhere reads `lastRenegotiatedYearIndex` (grep shows it only in
  `lease-engine.ts` declaration and assignment). There is no per-lease/per-year cap.
- Each accepted renegotiation also adds `+1` landlord standing
  (`standingDelta = decision === 'accept' ? 1 : -2`).

**Impact**
A fixed-seed season can call request → accept repeatedly to ratchet rent toward 0
(a ~10% cut per call from a `cycle=1, score=50` anchor) while gaining standing.
This is an economic exploit in the core land-expansion loop.

**Fix**
- Remove `decide_rent_renegotiation` from the agent-admitted surface, or make the
  decision engine/Night-owned (landlord resolves the pending request from persisted
  standing, not from a caller `decision`).
- In `decideRentRenegotiationForState`, reject when
  `agreement.lastRenegotiatedYearIndex === state.clock.yearIndex` with a specific
  code (`RENEGOTIATION_ALREADY_USED`) and return the enabling tool.
- Anchor `fairAnnualRentCents` to the original/base rent (or the catalog rent plus
  the current cycle) rather than the mutated `agreement.annualRentCents`, so
  repeated calls cannot compound.

**Regression scenarios**
- Positive: a single fair request in year 1 is accepted once; `lastRenegotiatedYearIndex`
  is set; a second request in the same year returns `RENEGOTIATION_ALREADY_USED`
  and rent is unchanged.
- Negative: the agent calls `request_rent_renegotiation` then
  `decide_rent_renegotiation` itself → refused (`DECISION_REQUIRES_LANDLORD` /
  tool not agent-admitted); a loop of ten attempts leaves rent equal to the
  original.

---

## LAND-03 — High — `terminate_lease` stops rent but leaves the leased field plantable

**Files / symbols**
- `src/farmbench/tools/registry/leases.ts` — `terminate_lease` (order 29.8)
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/tools/registry/field-work.ts` — `plant_field` (order 14)
- contrast: `src/farmbench/tools/registry/leases.ts` — `sell_land` (order 29.2) retires fields/parcels

**Evidence**
- `terminate_lease` maps `agreements` to set `terminated: true`, filters the
  scheduled rent items, and returns. It does **not** remove the leased
  `land.parcels` entity or the `fields` row pointing at it.
- `assertStateInvariants`'s unique-id sweep only checks that live leases do not
  share a leased parcel id; there is no invariant requiring a `tenure:'leased'`
  parcel to have an active lease.
- `plant_field` / `createPlantingWorkOrder` read `state.fields` and never check the
  parcel's lease status, so the terminated field still accepts a planting order.
- `leaseRentNight` skips terminated leases, so no rent is ever charged.

**Impact**
Terminating the opening lease on day 2 yields 40 plantable acres at zero rent for
the season; after a rent-auction win the agent can keep the auctioned acres the
same way. This is an economic exploit and leaves state inconsistent
(`tenure:'leased'` with no live lease).

**Fix**
- In `terminate_lease`, mirror `sell_land`'s cleanup: remove the lease's leased
  parcel and its fields (clearing work orders, ponds, protected structures, field
  infrastructure, enrollments, and scheduled items tied to that parcel).
- Add an `assertStateInvariants` rule that every `field` whose parcel is
  `tenure:'leased'` belongs to a non-terminated lease (and, for grazing,
  `pastureFieldId`). Optionally add an explicit exit gate in `plant_field` as a
  defense-in-depth.

**Regression scenarios**
- Positive: terminate an active lease → parcel/field removed, plant_field returns
  `PRECONDITION_FAILED`; `assertStateInvariants` passes; `advance_one_day` charges
  no rent.
- Negative: terminating a lease and then re-leasing the same catalog parcel works
  (no `ALREADY_HELD` from the retired parcel); second terminate returns
  `LEASE_TERMINATED`.

---

## LAND-04 — Medium — `no_collateral_sale_without_consent` covenant has no writer

**Files / symbols**
- `src/farmbench/engine/lender.ts#covenantInputsFromState` (reads `COVENANT_COLLATERAL_SALE_MARKER`)
- `src/farmbench/engine/lender.ts#covenantResults` (lists `no_collateral_sale_without_consent`)
- `src/farmbench/engine/covenant-markers.ts#COVENANT_COLLATERAL_SALE_MARKER`
- sale paths: `src/farmbench/tools/registry/leases.ts#sell_land`, `sell_machine`, `sell_product`

**Evidence**
- `COVENANT_COLLATERAL_SALE_MARKER` is imported and read in `covenantInputsFromState`
  and cleared in `checkLenderCovenants`, but `withCovenantMarker(...)` is only ever
  called with `COVENANT_NEW_DEBT_MARKER` (in `borrow_operating_line`). No sale
  handler writes the collateral-sale marker, and there is no lender-consent tool
  for collateral sales that could clear it.
- Consequently `covenantResults` always reports
  `no_collateral_sale_without_consent` as `breached:false`.

**Fix**
Either (a) make the covenant live: have each sale outlet that disposes of pledged
collateral without a lien release/consent call `withCovenantMarker(state,
COVENANT_COLLATERAL_SALE_MARKER, yearIndex)`, and add a consent action that clears
it; or (b) remove `no_collateral_sale_without_consent` from `covenantResults` until
a writer exists. Option (a) is preferred (documented covenant).

**Regression scenarios**
- Positive: sell a pledged asset without consent → marker set → `covenantResults`
  reports the breach and `covenantsNight` applies the remedy.
- Negative: sell after `release_lien`/consent or sell an unpledged asset → no
  breach.

---

## LAND-06 — Medium — Credit underwriting screen ignores term debt and misnames DSCR

**Files / symbols**
- `src/farmbench/tools/registry/finance-credit.ts` — `request_credit` (order 21.6)
- `src/farmbench/tools/registry/finance.ts` — `get_credit_status` (order 26.x)
- `src/farmbench/engine/calibrated-finance.ts#commercialDenialReason`
- reference: `src/farmbench/engine/lender.ts#covenantInputsFromState` (correct total-debt sum)

**Evidence**
- Both handlers compute:
  `currentLiabilitiesCents = Math.max(1, state.finance.debtCents)`,
  `debtToAsset = state.finance.debtCents / navCents`,
  `workingCapitalRatio = state.finance.cashCents / currentLiabilitiesCents`,
  `dscr = state.finance.cashCents / navCents`.
- `state.finance.debtCents` is the operating line only. Term-loan balances
  (`state.finance.termLoans`, including a land mortgage) are excluded, so a farm
  that just financed a `$1.9M` parcel still reports `debtToAsset = 0` on this
  screen. `dscr = cash/nav` is not a debt-service coverage measure.

**Fix**
- Reuse `covenantInputsFromState(state, navCents)` (which sums
  `debtCents + termLoans + accruedInterest`) for `debtToAsset` and
  `workingCapitalRatio`.
- Compute DSCR from actual debt service (scheduled term-loan payments/interest) over
  operating cash flow, using the same authority as `serviceDueTermLoans`.

**Regression scenarios**
- Positive: a farm with an operating line of 0 but a large land mortgage shows a
  `debt_to_asset_above_0_70` commercial screen and cannot unlock government-direct.
- Negative: an unlevered farm with a healthy cash position passes the screen and
  reaches the same decision as today.

---

## LAND-01 — Low — Rent renegotiation registered twice

**Files / symbols**
- `src/farmbench/tools/registry/community.ts#negotiate_lease` (order 89)
- `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation` (order 108)

**Evidence**
- Both tools create a pending `RentRenegotiationState` in
  `state.landAuctions.renegotiations` and both are decided by the single
  `decide_rent_renegotiation` tool. `negotiate_lease` is described as "Ask the
  landlord to renegotiate rent"; `request_rent_renegotiation` is the second entry.
- `providerVisibleTools()` therefore exposes two entries for the same mechanic.

**Fix**
Remove one registration (keep `request_rent_renegotiation` as the single canonical
entry) or turn `negotiate_lease` into an alias resolved by `resolveToolName` with no
separate order-89 entry.

**Regression scenarios**
- Positive: `providerVisibleTools().filter(t => t.action === 'negotiate_lease')`
  returns one entry; one pending request can be created.
- Negative: calling both names resolves to the same handler and does not create two
  pending requests.

---

## LAND-05 — Low — `sell_land` parcel lien guard is unreachable

**Files / symbols**
- `src/farmbench/tools/registry/leases.ts` — `sell_land` (`lienSaleGuard`)
- `src/farmbench/engine/lender.ts#resolveCollateralValueCents`
- `src/farmbench/engine/lender.ts#lienSaleGuard`

**Evidence**
- `sell_land` calls `lienSaleGuard(applications, parcelId)`.
- `pledge_collateral` resolves collateral only through
  `resolveCollateralValueCents`, which matches machines, structures, and inventory
  lots — never `state.land.parcels`. So a parcel can never be pledged and the
  `SALE_REQUIRES_LIEN_RELEASE` branch for land is dead. Real land debt is instead
  netted via `landMortgageLoans` in `sell_land`.

**Fix**
Decide one semantics and encode it: either remove the unreachable parcel
`lienSaleGuard` call in `sell_land` (document `landMortgageLoans` as the land-liability
authority), or extend `resolveCollateralValueCents` + portfolio/`pledge_collateral`
to support owned parcels so the guard is reachable.

**Regression scenarios**
- Positive: if land pledges are supported, pledging a parcel blocks `sell_land` with
  `SALE_REQUIRES_LIEN_RELEASE`; after the lien is released the sale succeeds.
- Negative: an unpledged land sale is not blocked by the lien guard and nets the
  mortgage from proceeds as today.

---

## Resolved items (re-verified in source)

- Lease structure/rent/notice/termination paths and the fixed finance Night order
  are live (`createFinanceSystem` fixed sequence, `createLeaseAgreement` structures).
- Land-enterprise NAV double count removed: `landEnterpriseNavBucket` only adds
  active enrollment `annualPaymentCents`.
- Automation service/power and credit-default consequences are wired.
- No caller-supplied sale price, cost basis, rate, rating, or machine id is accepted
  as authoritative in the traced handlers.
