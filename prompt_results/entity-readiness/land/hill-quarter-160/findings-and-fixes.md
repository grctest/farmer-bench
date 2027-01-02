# Findings and fixes — `hill_quarter_160`

Re-derived from current source on 2026-12-29. All findings are **source-verified**; no dispatcher probe was run. Fixed run identity for any reproduction: seed `"1"`, ruleset `realism_v1`, opening `standard`, 365-day horizon.

## Ranked findings

| ID | Severity | Title | Status |
|---|---|---|---|
| F1 | High | Land-mortgage principal repayment never reduces the land NAV obligation | open |
| F2 | High | Terminated lease leaves the leased parcel and field in state (rent-free, locked out) | open |
| F3 | Medium | Soil-class rent multiplier and auction cap rate are clamped away by the cash-rent band floor | open |
| F4 | Medium | `sell_land` lien guard is unreachable because parcels cannot be pledged | open |
| F5 | Medium | Erosion/runoff exposure is zero/null for a freshly acquired unmanaged C quarter | open |
| F6 | Low | `assertFieldZones` has no invariant-hub caller (equivalent inline duplicate exists) | open |
| F7 | Low | `hill_quarter_160` has no erodibility feature flag in the parcel catalog | open |
| F8 | Low | `stoneLoad` differs between `buy_land`/`create_lease` and auction acquisition for the same parcel | open |

---

## F1 (High) — Land-mortgage repayment does not reduce NAV obligation

- **Where:** `src/farmbench/engine/scoring.ts#outstandingObligationsCents` (adds `state.land.parcels[].mortgageBalanceCents`), `src/farmbench/engine/scoring.ts#collectRawSums` (excludes `isLandMortgageLoanId` loans from `termLoanDebt`), `src/farmbench/tools/registry/leases.ts#buy_land` (only writer of `mortgageBalanceCents`), `src/farmbench/tools/registry/finance.ts#repay_term_loan` / `#refinance_loan` (never touch the parcel).
- **Observed:** `parcel.mortgageBalanceCents` is written once at financed purchase. `repay_term_loan` and `refinance_loan` mutate only `finance.termLoans`. NAV reads the parcel field for the liability and deliberately ignores the land-mortgage term loan. A partial principal repayment therefore reduces `cash` and leaves `obligations` unchanged, so NAV falls by the repayment amount. A refinance changes the live loan but not the NAV charge.
- **Fix:**
  - Make the live loan the single authority: in `outstandingObligationsCents` replace the parcel sum with `landMortgageLoans(state, parcel.parcelId).reduce((t, l) => t + l.balanceCents, 0)` (or derive from `finance.termLoans` across all parcels), and remove the static `mortgageBalanceCents` read for NAV.
  - Keep `mortgageBalanceCents` as a display cache only, and update it in `repay_term_loan`, `refinance_loan`, and payroll/auto settlement paths, or delete it and derive it.
- **Positive regression:** start from an owned financed `hill_quarter_160`; repay 50% of the land mortgage; `computeNav().obligations` and `computeNav().total` are unchanged apart from any accrued interest; the parcel's reported mortgage balance equals the loan balance.
- **Negative regression:** a parcel with a remaining land mortgage is still charged the exact live balance once (not double-counted via `termLoanDebt`), and an un-mortgaged owned parcel shows no obligation.

## F2 (High) — Terminated lease leaves parcel and field in state

- **Where:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (`timely !== null && timely <= agreement.noticeDay` branch sets `terminated: true` only), `src/farmbench/tools/registry/leases.ts#terminate_lease` (same).
- **Observed:** Both termination paths flip `agreement.terminated` and stop future rent, but leave the `land.parcels` entry (`tenure: 'leased'`) and its `state.fields` entry in place. The field remains plantable; `create_lease` and `buy_land` return `ALREADY_HELD`; there is no tool to clear the parcel. The same gap exists for pasture fields (`pastureFieldId`).
- **Fix:** On termination (both notice action and immediate termination), remove the leased parcel from `state.land.parcels` and its field(s) from `state.fields` (or reset the parcel to unheld and the field to a released-free state) and clear the parcel `annualRentCents`; preserve agronomic history only if the field record is kept. If the ground should remain until term end, release it in the day-185 sweep for the *closing* term, not the next, and expose the release notice.
- **Positive regression:** lease `hill_quarter_160` via `create_lease`/auction, call `give_lease_notice` before day 185, run the day-185 Night sweep; by day 186 the agreement is terminated, the parcel is gone from `state.land.parcels`, the field is gone, rent installments stop, and `create_lease` can re-lease the parcel.
- **Negative regression:** a lease without timely notice still renews at the 5% missed-notice uplift and keeps its parcel/field; an immediate `terminate_lease` releases exactly that parcel and does not touch other parcels or leases.

## F3 (Medium) — Soil-class rent multiplier and cap rate clamped away

- **Where:** `src/farmbench/engine/lease-engine.ts#leaseAuctionReserveCentsPerAcre` (produces 8,922¢/ac for `hill_quarter_160`), `src/farmbench/tools/registry/land-auctions.ts#rentAuctionReserveCentsPerAcre` and `src/farmbench/tools/registry/leases.ts#catalogLeaseRentPerAcreCents` (both clamp to `LEASE_RENT_PER_ACRE_BAND_CENTS.min = 24,500`).
- **Observed:** `340,000 × 0.032 × 0.82 = 8,921.6 → 8,922`; the band floor is 24,500. For `irrigated_120` (A+, 680,000¢/ac) the quote is `24,371`, also below the floor. So every catalog parcel resolves to the same 24,500¢/ac reserve and rent, and commodity cycle changes cannot move the quote. The published C discount and cap rate are economically decorative for this parcel.
- **Fix (choose one):**
  - Make the band itself soil-aware: compute `reserve = clamp(quote, band.min × soilMultiplier, band.max × soilMultiplier)` (or derive the band from `STORY_COUNTY_LAND` tiers × soil multiplier), keeping a hard floor for the bid gate; or
  - Lower `LEASE_RENT_PER_ACRE_BAND_CENTS.min` (or use the published `low` tier as a hard floor only for top soils) so the cap-rate quote and soil multiplier remain visible; or
  - Change the reserve formula to a value-based rent yield above the floor for C ground, and update the auction catalogue to state the effective reserve.
- **Positive regression:** at cycle 1, `get_land_auctions` for `hill_quarter_160` reports a reserve strictly below `irrigated_120`'s and `create_lease` charges the same reserve; a 0.6-low cycle lowers the quoted reserve.
- **Negative regression:** a bid below the effective reserve (or below the absolute `min` band) is still rejected with `AUCTION_BELOW_RESERVE`; existing fixtures that assert a valid band-bounded rent continue to pass.

## F4 (Medium) — Parcel lien guard is unreachable

- **Where:** `src/farmbench/tools/registry/leases.ts#sell_land` calls `lienSaleGuard`; `src/farmbench/engine/credit.ts#resolveCollateralValueCents` / `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` accept only machine, structure, or inventory lot.
- **Observed:** No public tool can record `collateral_pledge:<parcelId>`. A financed `hill_quarter_160` records only a `land-mortgage-<parcelId>` term loan (no lien marker). The sale's `SALE_REQUIRES_LIEN_RELEASE` refusal, the `pay_off_lien`/`release_lien` guidance, and `lienSaleGuard` are therefore unreachable through supported paths for a parcel.
- **Fix:** Either (a) allow `pledge_collateral` to accept an owned parcel id, valuing it as `max(0, marketValueCents − mortgageBalanceCents)` and recording the lien marker so `sell_land` blocks and names `pay_off_lien`→`release_lien`; or (b) treat the land mortgage itself as the lien (if any `landMortgageLoans` exist, require payoff/release in `sell_land`) and align the documentation.
- **Positive regression:** pledge an owned parcel; `sell_land` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'`; after `pay_off_lien` + `release_lien`, the sale succeeds.
- **Negative regression:** an unpledged owned parcel still sells; a leased parcel cannot be sold; a machine/structure/lot pledge still blocks its own outlet.

## F5 (Medium) — Erosion exposure hidden on an unmanaged C quarter

- **Where:** `src/farmbench/engine/agronomy-field-weather.ts:158-161` (`managedField = cropStand !== undefined || residueKgHa !== undefined || erosionLossKgHa !== undefined`), `src/farmbench/engine/agronomy.ts:1540-1566`, `src/farmbench/tools/registry/observability.ts#get_field_status` / `#get_erosion_status`.
- **Observed:** A freshly bought/leased `hill_quarter_160` has no crop stand, residue, or prior erosion value, so the agronomy tick leaves `field.erosionLossKgHa` unset and computes 0 runoff. `get_field_status` publishes `erosionLossKgHa: null`; `get_erosion_status` reports `erosionLossKgHa: 0`, `runoffPKgHa: 0`, `runoffKKgHa: 0` while `slopePct: 6` shows the steep C ground. The low C soil's erosion exposure is only visible after the first crop or residue.
- **Fix:** Treat any field whose soil has a live `SoilState` as managed for the erosion/runoff read (or compute a slope/cover-based exposure estimate in `get_field_status` and `get_erosion_status` without requiring the persisted `managedField` flag); keep the persisted field-level loss update governed by the same predicate.
- **Positive regression:** after acquisition (before first planting), `get_erosion_status` on `hill_quarter_160` returns a non-zero `erosionLossKgHaPerYear` estimate and a non-zero runoff estimate when rain > 0; `get_field_status` shows the erosion rate or an explicit "not yet managed" estimate.
- **Negative regression:** an already-managed field's persisted `erosionLossKgHa` and Night soil debit are unchanged; an unplanted field still does not accrue a persisted soil loss if that is the intended contract.

## F6 (Low) — `assertFieldZones` has no invariant-hub caller

- **Where:** `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts` (inline duplicate of the bounds) vs `src/farmbench/engine/field-zones.ts#assertFieldZones`.
- **Observed:** The invariant hub checks zone count, per-zone bounds and acreage tolerance inline, not through `assertFieldZones`. The docs say "Structural bounds are checked in invariants", which is true, but the exported helper is only reachable from scenario builders and `createFieldZones`.
- **Fix:** Either call `assertFieldZones` from the hub (avoiding the import cycle via a leaf validator) or document that the hub owns the invariant and the helper is a write-seam assertion.
- **Positive regression:** a corrupted zone array with `zone.acres` over `field.acres + 0.01` still throws on the next Night/hub validation.
- **Negative regression:** a valid 1–6 zone layout passes the hub and `createFieldZones`; a legacy zone-less field is unchanged.

## F7 (Low) — No erodibility parcel feature for `hill_quarter_160`

- **Where:** `src/farmbench/catalog/data/parcels.json` (`features: []`) and `ParcelFeatureSchema` (`catalog/parcels.ts`).
- **Observed:** `river_bottom_80` advertises `flood_risk`; the C-class hill quarter advertises no erodibility/slope feature even though `slopePctForField` derives 6% from `soilClass` only. `get_land_auctions` therefore returns no `parcelFeatures` for it.
- **Fix:** Add a catalog feature (e.g. `erodible` or `steep_slope`) to the enum, tag `hill_quarter_160`, and propagate it to the `get_land_auctions`/`get_field_status` feature readout and any risk note.
- **Positive regression:** `get_land_auctions` returns `parcelFeatures` containing the erodibility flag and a slope/exposure note for `hill_quarter_160`.
- **Negative regression:** parcels without the feature keep an omitted `parcelFeatures` (bit-identical observation).

## F8 (Low) — `stoneLoad` differs by acquisition route

- **Where:** `src/farmbench/tools/registry/lease.ts#buy_land` and `#create_lease` construct the `FieldState` without `stoneLoad`; `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` sets `stoneLoad: initialStoneLoadForTexture(texture, uniform(...))`.
- **Observed:** A `hill_quarter_160` acquired by `buy_land`/`create_lease` has no initial stone load; the same parcel won at auction gets a seeded stone load. The acquisition route changes the field's future stone dockage and soil-quality NAV write-down.
- **Fix:** Reuse one field-creation helper (or the seeded `initialStoneLoadForTexture` value) in `buy_land` and `create_lease`, and ideally in the opening, so the parcel's stone exposure is route-independent.
- **Positive regression:** buy `hill_quarter_160` and separately win the rent auction from the same opening; both fields have equal `stoneLoad`.
- **Negative regression:** existing openings and locked golden hashes remain unchanged for parcels that never set the seam.

---

## Source-current notes checked (not findings)

- `request_rent_renegotiation` pending state + 14-day expiry is live (`land-auctions.ts`, `lease-engine.ts#expireRentRenegotiations`, called from `obligations-night.ts` and `financial-lifecycle.ts`).
- `leases.ts#leaseNoticeRequiredDay` / `#missedNoticeRecurrenceDay` are live in `renewLeasesOnNoticeDay`.
- `cropShareSettlementCents` is consumed by the `settle_crop_share` handler (`leases.ts:2178`).
- `drainageAssessmentCents`, `seedProductionContractCents`, `practicePremiumCentsPerAcre` remain advisory-only (emitted in `get_field_status.landRightsAdvisory` with `noLedgerPosting: true`), matching the docs.
- `leaseEarlyTerminationCents` and `leaseImprovementCompensationCents` remain advisory-only in `terminate_lease.settlementAdvisory`.
- `zonedRotationPenaltyFactor` reads `zoneHistories` and is live via `plantingRotationQuality`.
- `get_field_status` / `get_land_auctions` publish soil class; current code matches the "resolved in audit" notes except F5/F7.

---

## Implementation status (2027-01-01)

Re-verified against the current shared working tree. All eight findings are implemented and covered by the regression file `tests/unit/entity-readiness/land-hill-quarter-160.test.ts` (9 tests, 48 assertions).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `engine/lender.ts#syncLandMortgageBalances` (present from tree), `engine/finance.ts` (`accrueTermLoanInterest`, `repayTermLoan`, `serviceDueTermLoans`), `engine/scoring.ts#settleInsolvency`; this worker added `tools/registry/finance.ts#refinance_loan` sync (import `syncLandMortgageBalances`) so a refinanced replacement balance also stamps the parcel | `land-hill-quarter-160.test.ts` F1: financed `buy_land`, a 10,000,000¢ principal repayment drops `NAV.obligations` by exactly 10,000,000¢ and the parcel `mortgageBalanceCents` equals the live loan; `refinance_loan` mirrors the fee-capitalized replacement balance on the parcel |
| F2 | High | Implemented and verified | `engine/lease-engine.ts#releaseLeaseGround` (new), `engine/lease-engine.ts#releaseRefusedLeaseGrounds` (new), `engine/finance/obligations-night.ts#leaseRentNight` calls the sweep; `tools/registry/leases.ts#terminate_lease` already released on immediate termination | `land-hill-quarter-160.test.ts` F2: give notice day 60 → day-185 refusal keeps possession; year-1 day-1 Night marks the lease terminated, removes the parcel and field, stops rent, and `create_lease` re-leases the ground. F2b: a missed notice still renews and keeps the parcel |
| F3 | Medium | Implemented and verified | `tools/registry/leases.ts#catalogLeaseReservePerAcreCents` (new) used by `create_lease`; `tools/registry/land-auctions.ts#rentAuctionReserveCentsPerAcre` already gates on the raw engine quote (no band clamp) | `land-hill-quarter-160.test.ts` F3: `get_land_auctions` hill reserve = 8,922¢/ac (strictly below irrigated 24,371¢/ac), `create_lease` charges the same 8,922¢/ac, and a 0.6 cycle lowers the quote. Stale band-floor fixtures updated: `tests/unit/engine/v3-owned-fixes.test.ts` (hill rent now the reserve) and `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-05 (reserve, not clamped) |
| F4 | Medium | Implemented and verified | `engine/lender.ts#resolveCollateralValueCents` already values an owned parcel at `max(0, marketValue − mortgage)`; `tools/registry/finance-credit.ts#pledge_collateral` description/error now name owned land; `tools/registry/leases.ts#sell_land` guard reaches `pay_off_lien`/`release_lien` | `land-hill-quarter-160.test.ts` F4: buy, `pledge_collateral` on the parcel returns a positive equity value; `sell_land` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` |
| F5 | Medium | Implemented and verified | `tools/registry/observability.ts#fieldErosionExposureKgHa` (new) uses the persisted Night rate when present and otherwise the same slope/cover/rain estimate the tick writes; both `get_field_status` and `get_erosion_status` publish it plus `erosionBasis` (`estimated`/`persisted`), and `erosionLossKgHa` is no longer listed in `notPublished` | `land-hill-quarter-160.test.ts` F5: a freshly bought hill field reports `slopePct: 6`, a non-zero `erosionLossKgHa` with `erosionBasis: 'estimated'`, the field row publishes the same non-zero rate, and a 20 mm rain event produces non-zero P/K runoff |
| F6 | Low | Implemented and verified | `engine/state/invariants-advanced-systems.ts#assertRealismContracts` now calls `assertFieldZones` (import from `engine/field-zones.ts`), so the hub owns the same write-seam zone validator | `land-hill-quarter-160.test.ts` F6: valid opening state passes `assertStateInvariants`; inflating one zone's acres to `field.acres + 1` now throws |
| F7 | Low | Implemented and verified | `catalog/parcels.ts#ParcelFeatureSchema` adds `erodible`; `catalog/data/parcels.json` tags `hill_quarter_160`; `observability.ts#get_field_status` and `land-auctions.ts#get_land_auctions` publish `parcelFeatures`, `erodible` and `erosionRiskNote` | `land-hill-quarter-160.test.ts` F7: the hill auction lot and the bought field row both contain `parcelFeatures: ['erodible']` and a string `erosionRiskNote`; parcels without the feature keep no new labels |
| F8 | Low | Implemented and verified | `tools/registry/leases.ts#acquiredFieldStoneLoad` (present from tree) applied in `create_lease`, settled negotiated lease, `buy_land`, `lease_pasture`; `land-auctions.ts#fieldForParcel` uses the same `stone-load:<fieldId>` seed | `land-hill-quarter-160.test.ts` F8: bought field and rent-auction-won field share the same seeded `stoneLoad` |

### Intentional behaviour changes

- `create_lease` for a purchase-priced catalog parcel now charges the soil/cycle reserve (8,922¢/ac for `hill_quarter_160` at cycle 1) instead of the band floor (24,500¢/ac). The cash-rent band still caps overbids on the auction path and still bounds negotiated `settle_negotiated_lease` rent.
- A timely day-185 notice keeps possession through the refused term (so the day-215 installment still bills) and releases the parcel and field on the first Night of the next term, emitting a `LEASE_TERMINATED` notice.
- `get_field_status`/`get_erosion_status` report an estimated annual erosion rate for fields not yet ticked rather than `null`/`0`; the persisted Night rate still wins once written.

### Affected golden/reference artifacts

- `tests/golden/canary-hashes.ts` catalog-related hashes are already stale from parallel catalog edits (e.g. `home_place_40` `program_eligible`, the hill `erodible` tag, the dads rent auction). Goldens were not regenerated per the task constraint; any noop-run golden comparison must be re-baselined after the shared catalog settles.
- Tool descriptions changed for `create_lease` and `pledge_collateral`; if a generated tool-catalog snapshot exists it is stale for those descriptions.

### Shared-tree failures observed (not caused by this report)

- `tests/unit/engine/v3-owned-fixes.test.ts` "trigger-flex" fails at `settle_crop_share` because the runner now rejects `revenueCents` as an unsupported argument (`unsupportedArgs: ['revenueCents']`) — a shared boundary-policy change outside this report.
- `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-06 (relationship-score 50 vs 80/20) fails in the shared tree for the same reason class of in-flight edits.
- `tests/unit/land-fixes-auctions-observation.test.ts` get_field_status tests fail because the state-invariant hub rejects the cloned field `F-901` whose `gridRef.fieldId` is `F-001`; pre-existing shared-tree invariant.

