# Findings and fixes — `dads_place_240`

Re-derived from current source; every finding is **source-verified**. No runtime test, dispatcher probe or model provider was run.

## Severity summary

| ID | Severity | Title | Axis |
|---|---|---|---|
| F-01 | **High** | Parcel acquisition/improvement is not fundable from the standard opening | Economic viability / materially misleading |
| F-02 | **Medium** | `assertLand` has no parcel↔field existence, acreage or feature-parity check | State integrity |
| F-03 | **Low** | Fields created by buy/lease/auction omit `parcelFeatures` (latent; immaterial for this parcel) | Localized helper drift |
| F-04 | **Low** | No lease-to-own conversion for a non-starting-lease parcel such as `dads_place_240` | Agent friction |

No Critical finding: no money-mint, harness crash or core-loop blocker was found in the current source. Every named helper in the prompt has a live caller or a correctly labeled advisory caller.

---

## F-01 — High [source-verified] — parcel acquisition/improvement not fundable from standard opening

- **Where**: `src/farmbench/catalog/data/parcels.json` (`dads_place_240`: 790,000¢/ac × 240 ac = 189,600,000¢); `engine/scenario.ts#STARTING_CASH_CENTS = 10_000_000`, `#OPERATING_LINE_CENTS = 5_000_000`; `engine/parcel-transfers.ts#PARCEL_MAX_LTV_PCT = 80`, `#parcelMinimumDownPaymentCents`; `tools/registry/leases.ts#buy_land` (refuses when cash < down payment); `tools/registry/land-auctions.ts#bid_on_land_auction` (sale path requires full `totalCents` cash); `tools/registry/field-work.ts#install_tile` (95,000¢/ac × 240 = 22,800,000¢ cash).
- **Arithmetic**: buy price + 2% closing = 193,392,000¢; 80%-LTV minimum down = 38,678,400¢, which exceeds opening cash + operating line (15,000,000¢) by 28,678,400¢. The auction sale needs ~193,392,000¢ cash outright. A gated `request_credit` → `government_guaranteed` (max 255,800,000¢, 21-day lag, commercial denial required) could theoretically bridge the gap, but approval was not probed and underwriting gates may refuse.
- **Fix**: in `tools/registry/land-auctions.ts#bid_on_land_auction`, for `kind: 'sale'` route through the same LTV mortgage path as `leases.ts#buy_land` (call `parcelMinimumDownPaymentCents`, post a `term_loan` leg, set `parcel.mortgageBalanceCents`) instead of requiring full cash; and publish an explicit affordability block on `get_land_auctions` rows (`requiredDownPaymentCents`, `enablingTool: 'request_credit'`) in `get_land_auctions`' `lots.map`. Keep `marketValueCents = min(catalog quote, cash paid)` so no NAV is minted.
- **Positive regression**: a fixed-seed 365-day run obtains an approved `government_guaranteed` disbursement, wins `auction_dads_place_sale`, and posts exactly one land debit, one cash credit and one term-loan credit with `marketValueCents ≤ totalCents`.
- **Negative regression**: a below-minimum down payment or a caller-supplied `salePriceCents` is refused/ignored and cash/NAV are unchanged; a second bid on a won lot returns `AUCTION_CLOSED`.
- **Evidence class**: source-verified (arithmetic); runtime success **not** claimed.

---

## F-02 — Medium [source-verified] — `assertLand` lacks parcel↔field parity

- **Where**: `src/farmbench/engine/state/invariants.ts#assertLand` (lines 1660–1673) checks only `owned ⇒ marketValueCents present` and `leased ⇒ no mortgageBalanceCents`. No check that a parcel has a field, that acres/soilClass match, or that `FieldState.parcelFeatures` matches the parcel's catalog features. A repository-wide grep finds `parcelId` only in `field-state.ts`, `land-state.ts`, `land-auction-state.ts`, `invariants-sensing-marketing-water.ts` (lot), and two read sites in `invariants.ts` — no structural parity check anywhere.
- **Why it matters here**: a corrupt/forged `dads_place_240` field (wrong 240 acres, wrong B+ soilClass, or invented features) passes the nightly invariant gate and reaches NAV/settlement. The buy/lease/auction handlers happen to create consistent fields, so this is a latent gap rather than an active corruption.
- **Fix**: in `assertLand`, build `const byParcel = new Map(state.fields.map(f => [f.parcelId, f]))`; for each parcel require exactly one field, `Math.abs(field.acres − parcel.acres) <= ZONE_ACRES_TOLERANCE` (or a dedicated land acreage tolerance), `field.soilClass === parcel.soilClass`, and (when either side declares features) parity with the catalog row's `features` where available; also reject a field whose `parcelId` resolves to no parcel. Import the tolerance from `field-zones.ts#ZONE_ACRES_TOLERANCE` or define a land-specific constant in `land-state.ts`.
- **Positive regression**: the standard opening and a freshly bought `dads_place_240` pass `assertStateInvariants` with matching 240 ac / B+ / empty features.
- **Negative regression**: mutating a persisted field's acres to 200 or soilClass to `A+` makes `assertStateInvariants` throw at the next night close with a land-subsystem attribution.
- **Evidence class**: source-verified.

---

## F-03 — Low [source-verified] — acquisition-created fields omit `parcelFeatures`

- **Where**: `tools/registry/leases.ts` field creation in `buy_land` (lines 980–995), `create_lease` (lines 500–512) and the payout/buyout variant (lines 650–661); `tools/registry/land-auctions.ts#fieldForParcel` (called from `bid_on_land_auction`, lines 487–493). None sets `parcelFeatures`. The opening path `scenario.ts:714` does set `parcelFeatures: [...lease.features]`.
- **Effect on this entity**: `dads_place_240` has `features: []`, so the omission changes nothing for `dads_place_240` (`parcelSupportsIrrigation` is correctly false, CRP eligibility is read from the catalog row at `leases.ts:2145`). It remains a latent defect for any featured parcel bought or leased at runtime, and the docs state tool readers must treat an absent list as "no published features."
- **Fix**: add `parcelFeatures: [...parcel.features]` to each created field object (four sites above), using the catalog row already resolved in each handler.
- **Positive regression**: buying a parcel with `irrigation_pivot`/`program_eligible` preserves those features on the field and `get_field_status` publishes them.
- **Negative regression**: a bought field never inherits features from a different parcel; a `dads_place_240` field still reports no features.
- **Evidence class**: source-verified.

---

## F-04 — Low [source-verified] — no lease-to-own conversion for `dads_place_240`

- **Where**: `tools/registry/leases.ts#buy_land`, `isBuyout` predicate (lines 813–816) requires `parcel.starting_lease === true`; `catalog/data/parcels.json` marks `dads_place_240.starting_lease = false`. An agent that first calls `create_lease` for dads (allowed — any unheld catalog parcel) then calls `buy_land` gets `ALREADY_HELD`; it must call `terminate_lease` first. `terminate_lease` publishes only advisory early-termination/improvement quotes.
- **Fix**: broaden `isBuyout` to `held !== undefined && held.tenure === 'leased'` when the agent holds the lease and the parcel has a listed `purchase_price_cents_per_acre`, and keep `startingLeaseBuyoutPricePerAcreCents` only as the fallback for a starting-lease parcel with no listed price. Reuse the existing lease-retirement and scheduled-item filtering branch (lines 948–1010).
- **Positive regression**: leasing dads then buying it converts tenure to `owned`, terminates the lease and stops future rent, with one cash/land/term-loan settlement.
- **Negative regression**: an unrelated parcel's price or features never affect the dads buyout quote; buying an already-owned dads parcel still returns `ALREADY_HELD`.
- **Evidence class**: source-verified.

---

## Resolved since prior audit

Cross-checked against the prior report in this folder and the prompt's post-remediation notes; these are **not** re-reported as open:

- **LAND-B** (buyout quote from another parcel's minimum): `startingLeaseBuyoutPricePerAcreCents` is used only for `starting_lease === true` parcels; `dads_place_240` is not one, so it is out of scope (F-04 covers the distinct lease-to-own gap).
- **LAND-C** (published rent vs bid gate): resolved — `get_land_auctions` publishes both `reserveCentsPerAcre` (for the dads sale lot, 189,600,000/240 = 790,000, equal to the actual gate) and `engineReserveCentsPerAcre`, and `bid_on_land_auction` reports both on refusal.
- **LAND-E / L-02** (advisory land/lease quotes): resolved — `get_field_status#landRightsAdvisory` labels `drainageAssessmentCents`/`practicePremiumCents`/`seedProductionContractQuoteCents` with `advisory: true`, `noLedgerPosting: true`; `terminate_lease#settlementAdvisory` labels the lease quotes. Source callers are reads only, matching the docs.
- **Notice / renewal / renegotiation**: confirmed live — `expireRentRenegotiations` via `financial-lifecycle.ts`, `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` via `lease-engine.ts`, 14-day expiry at `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS`. Not dead or advisory-only.
- **Capital gain / LTV / zoned NAV / irrigation authority**: confirmed live — `revaluedLandQuoteCents` bounded mark, `parcelMinimumDownPaymentCents` clamp, `zoneCropValues` in `computeDetailedNav`, `water-rights.ts#parcelSupportsIrrigation` via `ensureFieldWater` and `water-operations.ts`. Not re-reported.
- **LAND-D** (parcel↔field invariant): **still open** — re-reported here as F-02 because `assertLand` remains unchanged.
- **LAND-A** (features dropped on acquisition): **still present in source** but re-ranked F-03 Low because `dads_place_240.features` is empty, so it is immaterial for this entity.
- **L-01 private constants / L-05 unwired helpers / L-07 narrow catalog basis**: not materialized as findings for this entity — the auction pricing constants are published via `LEASE_AUCTION_PRICING`, every prompt-named land helper has a live caller, and the single catalog row is source-verified. Economic caveat is captured in F-01 rather than asserted as a code defect.
