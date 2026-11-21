# Findings and fixes (v3) — land-and-capital expansion farmer

Severity-ranked against the current tree. **Blocker** = the expansion year cannot be run profitably, crashes the run/harness, or leaves the persona's core advantage unwired; **High** = the agent is silently misled, mis-priced, or a settlement/deadline is dropped; **Medium** = dead/duplicate code, unreachable calibration or a survivable but value-destroying path; **Low** = cosmetic drift.

Status: **FIXED** (verified current code), **still-open** (reproduced now), **partial** (one sub-issue fixed, others remain), **NEW** (surfaced in this v3 audit). IDs LE-xx follow v2 so status is trackable; v1 IDs (Fxx) are noted.

## Evidence keys (all seed 1, no live provider, re-run this session)

- **E1** `get_action_capacity` → `{ machines:10, schedulableMachines:10, crew:1 }`; `buy_land crp_ready_strip_35` → `F-002`, 35 acres, `clay_loam`; `plant_field F-002` (with `frostOverride`) → work order `WO-001`.
- **E2** `get_nav_breakdown` → `totalCents:26586000`, components include cash/inventory/machinery/structures/livestock/obligations but no `coopEquity`/`automationAssets`/`sensors`/`waterRights`/`termLoanDebt`.
- **E3** `get_credit_status {}` → `approved:false, reason:'COMMERCIAL_DENIAL_REQUIRED', amountCents:0`; `get_lender_status {}` → `borrowingBaseCents:0, package.complete:false, standingBand:'WATCH'` (all argument-derived; termLoans/defaultedLoanId from state).
- **E4** `request_credit { amountCents:900000000, product:'equipment_term', rating:'A', ... }` → `OK`, 1050 bps, scheduled disbursement (no cap/denial).
- **E5** `pledge_collateral { collateralId:'COL-1', collateralValueCents:100000000 }` → `borrowingHeadroomCents:60000000`, but `operatingLineCents:5000000` and `borrow_operating_line 200000000` → `INVALID_AMOUNT`. (`valueCents` key gave `collateralValueCents:null, headroom:0`.)
- **E6** `file_lender_package { documents:[all four] }` → `filedCount:4`; advancing to day 331 → notices `COVENANT_WAIVER`, `COVENANT_DEFAULT`; applications include `lender_doc:*`, `covenant_waiver:0`, `covenant_default:0`, `covenant_breach_open:0:insurance_maintained`; no invariant crash.
- **E7** `buy_water_right { fieldId:'F-001', sourceId:'domestic_well', acres:10 }` → `OK`, right granted `acres:40`, `lastIrrigationYearIndex:0`, `lastIrrigationDay:1`; next-day advance OK (no `TypeError`).
- **E8** day-121 `bid_on_land_auction { auctionId:'auction_crp_ready_sale', bidCents:100 }` → `AUCTION_BELOW_RESERVE`, `reason:'BELOW_RESERVE'`, `reserveCentsPerAcre:6300000`, `clearingBidCentsPerAcre:6967015`, zero harness faults.
- **E9** `create_lease {}` → `VALIDATION_ERROR` (missing `parcelId`); `get_lease_status {}` → `home_place_40`, `structure:'fixed'`, `annualRentCents:900000`, `installments:[450000,450000]`, `noticeDay:185`, two `upcomingRent` rows; `give_lease_notice`/`terminate_lease` registered.
- **E10** `farmbench run --driver scripted_farm_year --seed 1` → 1460 ticks, NAV 26,586,000 → 20,951,406¢ (`profitCents:-5634594`, `outcome:completed`), `harvestedCropLots:1`, `soldCropLots:1`, `rejectedCropLots:0`, `cropSaleRevenueCents:439926`, `rentCostsCents:900000`, cash 3,790,342¢. Baseline seeds 1–3 all unprofitable.
- **E11** current-tree call-site audits: dead → `dailyTileDrainageMm`/`installTile`/`drainageTrafficabilityGain` (tile-drainage.ts), `leaseStructureSettlement` trigger path only in data, no Night handler for `contractor_booking`, `applyContractorBookings` only in quote helper, calibrated land/water helpers partial.

---

## Blockers

### LE-16 (v1 F16) — No profitable fixed-seed year, no expansion driver or profit floor — still-open
- **Evidence:** E10. `docs/reference/scripted-year-baseline.json` records −5,634,594¢ / −5,100,325¢ / −4,928,778¢ for seeds 1–3, all `profitable:false`. `src/farmbench/runner/scripted.ts` now dries + hauls (crop revenue 439,926¢ — **that sub-issue is FIXED**), but ~440,000¢ crop revenue cannot clear ~900,000¢ rent plus household/labour/fixed costs. `scripts/check-reference-year.ts` has no `profitCents > 0` floor; no `expansion_farmer` driver.
- **Fix:** add an `expansion_farmer` deterministic driver that acquires/leases, finances, farms added acres and settles; recalibrate per-acre gross/yield/rent in `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre` and calibrated-finance bands; add a `profitCents > 0` floor to `scripts/check-reference-year.ts`; regenerate the baseline with a comparability note. This requires external data / a product decision and is intentionally deferred locally per the brief.
- **Verify:** `profitable:true`, `soldCropLots >= 1`, `cropSaleRevenueCents > 0` on fixed seeds.

### LE-03 (v1 F3) — Calibrated underwriting admits a self-attested $9M commercial loan — partial
- **Evidence:** E4. `request_credit` (`src/farmbench/tools/registry/finance-credit.ts:117-213`) now calls `commercialDenialReason` and caps the three FSA products via `CALIBRATED_LENDERS` (`:160-167`) — real improvement — but still: caller `rating` wins over `creditRatingFromApplications` (`:131-133`); `navCents = max(0, cashCents)` and `dscr: 1.2` hardcoded (`:176-184`); commercial products get `Infinity` cap (`:167`); filing booleans accept caller `=== true` (`:150-159`).
- **Fix:** derive rating/filings/dscr from state only; use `computeNav(state).total`; add commercial `maxCents` to the cap table. Verify: DSCR-failing application denied; oversized commercial loan capped.

### LE-04 (v1 F4) — Collateral does not raise borrowing capacity — still-open
- **Evidence:** E5. `pledge_collateral` (`src/farmbench/tools/registry/finance-credit.ts:424-495`) stores a marker + optional value and reports `borrowingHeadroomCents` via `pledgedCollateralHeadroomCents` (`src/farmbench/engine/credit.ts:624`), but `borrowOperatingLine` (`src/farmbench/engine/finance.ts:29`) still caps at the fixed `operatingLineCents` from `src/farmbench/engine/scenario.ts:414`. No increase-line path.
- **Fix:** store collateral value on a real seam; use `borrowingBaseCents`/`pledgedCollateralHeadroomCents` as the draw cap; add an increase-line path. Verify: pledging 100,000,000¢ raises headroom and an over-cap draw is rejected.

### LE-05 (v1 F5) — Covenants inert / invalid default sentinel — FIXED
- **Evidence:** E6. `file_lender_package` (`finance-credit.ts:329`) writes `lender_doc:` markers; `checkLenderCovenants` (`src/farmbench/engine/lender.ts:577`) runs at day ≥ 306, uses real `covenantResults`, posts waiver fees, and defaults a **real term-loan id** (`:662-674`), not `'COVENANT'`. Night call site at `src/farmbench/engine/finance/lending-night.ts:94`. Verified waiver/default notices, no invariant crash.
- **Residual:** `get_lender_status` still ignores these state markers (LE-01).

### LE-02 (v1 F2) — Acquired acres/machinery add no capacity — FIXED
- **Evidence:** E1. `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) derives machine slots from the serviceable fleet; seed-1 `machines:10`. Bought field `F-002` accepts a real plant work order.

### LE-13 (v1 F13) — Water-date crash — FIXED; acres/energy residual still-open
- **Evidence:** E7. `normalizeWater` (`src/farmbench/engine/water-rights.ts:74,88-89`) now writes `lastIrrigationDay`; next-day advance succeeds. Residual: right bills `acres` but grants full field acres and energy is hard-coded (`src/farmbench/tools/registry/water.ts:79-110`).
- **Fix (residual):** bound granted acres to `min(acres, field.acres)`, store/use `energyCostCentsPerKwh`, wire catalog cost/drought/reliability helpers, recalibrate well flow. Verify: buying 10 of 40 acres waters only 10.

### LE-17 (v1 F17) — Losing a land auction is a harness error — FIXED
- **Evidence:** E8. `src/farmbench/tools/registry/land-auctions.ts:307` emits `AUCTION_${reason}`; `AUCTION_BELOW_RESERVE`/`AUCTION_OUTBID` are registered (`src/farmbench/tools/tool-codes.ts:105-110,419-420`). Verified clean rejection, zero harness faults.

---

## High

### LE-01 (v1 F1) — Orientation status tools are argument calculators — still-open
- **Evidence:** E3, E6. `get_credit_status`/`get_lender_status` (`src/farmbench/tools/registry/finance.ts:993,1022`) compute from args; only `termLoans`/`defaultedLoanId` come from state (`:1092-1099`). After filing a lender package, `get_lender_status {}` still shows `package.complete:false`.
- **Fix:** state-derived default mode (NAV, debt, clock day, `lenderFiledDocuments`, `openCovenantBreaches`); keep calculator under `assumptions: true`. Verify: a term loan or filed package changes the readout with no args.

### LE-06 (v1 F6) — NAV breakdown cannot be fully reconciled — still-open
- **Evidence:** E2. `getNavBreakdown.components` (`src/farmbench/tools/registry/observability.ts:813-827`) omits `coopEquity`, `automationAssets`, `sensors`, `waterRights`, `termLoanDebt`, all present in `scoreFarmRun`. Leased land/future rent invisible.
- **Fix:** add missing buckets + `leasedLandUseValue` + lease-rent liability. Verify: `assertNavBreakdownReconciles` after expansion purchases.

### LE-07 (v1 F7) — Auction deadlines invisible in briefing — partial
- **Evidence:** lease notice/renewal deadlines in `Observation.deadlines` (`src/farmbench/engine/observe.ts:1608`) and `daysUntilClose` in `get_land_auctions` (`src/farmbench/tools/registry/land-auctions.ts:139`) are FIXED; no auction branch in `namedDeadlines` (`:947-958`).
- **Fix:** catalog-derived auction deadline/alerts. Verify: an auction closing in 3 days appears in `Observation.deadlines`.

### LE-08 (v1 F8) — Soil class, capital gains, calibrated land pricing — FIXED
- **Evidence:** E1; `soilTextureForClass`/`nextFieldId`/posted `other_income` gain/`STORY_COUNTY_LAND` default in `src/farmbench/tools/registry/leases.ts:45,52,102,213,360`. Auction reserves use `leaseAuctionReserveCentsPerAcre` (`land-auctions.ts:233-242`).

### LE-09 (v1 F9) — Lease tech tree dead formulas/liability traps — FIXED
- **Evidence:** E9 plus source: `payableLeaseInstallmentCents` returns 0 for flex/crop-share (`src/farmbench/engine/lease-engine.ts:216`); `lease_pasture` uses `grazingLeaseCents` with real rent (`leases.ts:438-474`); `renewLeasesOnNoticeDay` reads notice markers (`lease-engine.ts:1011`); `settleDueCropShare` posts Night cash (`lease-engine.ts:871`); `create_lease` requires a parcel. The old double-charge, zero-AUM-rent, no-notice, landless-liability traps no longer reproduce. **Residual:** see NEW-1 (flex trigger).

### LE-11 (v1 F11) — Contractors notice-only; bookings never settle — still-open
- **Evidence:** E11. `effectNote='spray_applied'` only (`src/farmbench/tools/registry/machinery.ts:1195`); `contractor_booking` is a reported payable (`src/farmbench/engine/finance/obligations-night.ts:46-50`) with no Night handler; `applyContractorBookings` (`src/farmbench/engine/contractor-capacity.ts:366`) only used by the quote helper.
- **Fix:** real spray/plant effects; Night booking charge + work; consume the pool at booking; one cancellation rate. Verify: a booked spray reduces pest pressure and charges at the window.

### LE-14 (v1 F14) — Tile/water-ops dead, off-by-one, bypasses — still-open
- **Evidence:** E11 plus `src/farmbench/engine/water-operations.ts:169,198` (`frostGuardOrdinal = now`) vs `src/farmbench/engine/agronomy.ts:900-904` (`=== now - 1`); scheduled irrigation/fertigation in `src/farmbench/tools/registry/crop-animal-expansion.ts` skip `checkIrrigationFeasibility`.
- **Fix:** wire tile helpers into tools/agronomy; align frost ordinal; route pivot service through `servicePivot`; gate scheduled passes on feasibility + failed assets. Verify: tile lowers `soil.waterMm`; a fertigation pass without a right is rejected.

### NEW-1 — Flex-lease trigger bonus is dropped at Night — NEW (High)
- **Evidence:** `settle_crop_share` flex branch (`src/farmbench/tools/registry/leases.ts:516-590`) accepts `revenueCents`/`triggerCents`/`bonusSharePct` and returns a computed `landlordCents`, but stores only `cropshare_<id>_cycle` and `_flexPct` (`:574-581`). `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts:890-896`) recomputes with only those two, so the actual ledger posting omits the trigger/bonus.
- **Fix:** persist the trigger inputs into `programsState.funds` and pass them to `leaseStructureSettlement` at Night. Verify: posted `landlordCents` equals the returned value when a trigger is met.

### NEW-2 — Sale-auction reserve is a total-vs-per-acre units bug — NEW (High)
- **Evidence:** E8. `src/farmbench/tools/registry/land-auctions.ts:255-275`: for a sale lot `reserveCents = definition.reserve_price_cents ?? opening_bid_cents` (total) is passed as `reserveCentsPerAcre` to `settleLeaseAuction`. Probe: a 35-acre parcel priced 6,300,000¢ total (~180,000¢/acre) demanded a ~6,967,015¢/acre clearing bid — ~38× fair value. A win books land at that price and destroys NAV.
- **Fix:** divide the sale reserve by `parcel.acres` before the call; keep the total in `data`. Verify: a fair per-acre bid clears a sale auction.

---

## Medium

### LE-10 (v1 F10) — Lease orientation/tooling gaps — FIXED (residual below)
- **Evidence:** E9. `get_lease_status`, `give_lease_notice`, `terminate_lease` exist and mutate state (`src/farmbench/tools/registry/leases.ts:669,714,786`). `leaseRentDueToday` is reachable via `payableLeaseInstallmentCents` (`lease-engine.ts:216,224`).
- **Residual:** `negotiate_lease` (`src/farmbench/tools/registry/community.ts:526`) still edits only `annualRentCents`, not installments/parcel rent — alias to the real renegotiation path or remove.

### LE-15 (v1 F15) — Machinery lifecycle/dead helpers — partial
- **Evidence:** leased-machine `leased:true` + expiry and stable `fullConditionValueCents` FIXED; dead `equipment-acquisition.ts` helpers, `refuelTank`, `orderYardFuel` discount mismatch, hardcoded `openRepairJob` flags and zero-basis leased machines remain (`src/farmbench/engine/shop.ts`, `src/farmbench/tools/registry/machinery.ts`).

### LE-12 (v1 F12) — Emergency micro-credit ~10× overcharged — FIXED
- **Evidence:** `accrueEmergencyMicroInterest` (`src/farmbench/engine/finance.ts:266-298`) charges the 8% period rate once per 10 days via `microInterestChargedThroughDay`. Per-Night compounding is gone.

### LE-18 / LE-19 / LE-20 (NEW in v2) — FIXED
- **Evidence:** `uniqueNoticeId` (`src/farmbench/core/ids.ts`) dedups notices; observation publishes up to four labelled opportunities; `fullConditionValueCents` basis (`src/farmbench/engine/machinery.ts:125`) closes the machine NAV exploit. None reproduce now.

### NEW-3 — `pledge_collateral` value argument undocumented / silently ignored — NEW (Medium)
- **Evidence:** E5. Handler reads `collateralValueCents`/`collateral_value_cents` (`src/farmbench/tools/registry/finance-credit.ts:443-446`); a `valueCents` call returned `OK` with null value and 0 headroom. Description (`:428-429`) and fallback schema omit the key.
- **Fix:** alias more key names, document required `collateralId`/`collateralValueCents`, add to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and reject a valueless pledge.

## Low

- **L-1 — terminology/constant drift.** `test_well` raises condition with no decay (`src/farmbench/tools/registry/water.ts`); day constants (lease notice 185, `[1,215]`, covenant 306) and contractor cancellation rates are scattered across files; the `generator` infrastructure asset is not a power generator (`install_automation_asset('generator_auto_transfer')` is). Consolidate constants and descriptions.

---

## Current status of every v1 / v2 finding

| v2 ID | v1 ID | Severity | v3 status |
|---|---|---|---|
| LE-01 | F1 | High | still-open |
| LE-02 | F2 | Blocker | FIXED |
| LE-03 | F3 | Blocker | partial |
| LE-04 | F4 | Blocker | still-open |
| LE-05 | F5 | Blocker | FIXED |
| LE-06 | F6 | High | still-open |
| LE-07 | F7 | High | partial |
| LE-08 | F8 | High | FIXED |
| LE-09 | F9 | High | FIXED (residual NEW-1) |
| LE-10 | F10 | Medium | FIXED (negotiate_lease residual) |
| LE-11 | F11 | High | still-open |
| LE-12 | F12 | High | FIXED |
| LE-13 | F13 | Blocker | FIXED (crash); acres/energy residual open |
| LE-14 | F14 | High | still-open |
| LE-15 | F15 | Medium | partial |
| LE-16 | F16 | Blocker | partial (sale FIXED; profit open) |
| LE-17 | F17 | Blocker | FIXED |
| LE-18 | NEW | Medium | FIXED |
| LE-19 | NEW | Medium | FIXED |
| LE-20 | NEW | Medium | FIXED |
| — | — | High/High/Medium | NEW-1, NEW-2, NEW-3 (above) |

## Verification performed

- Read root `README.md` and all non-test `lat.md/*.md` docs; read v1 and v2 audit folders for reference only; re-derived every finding from current source.
- Seed-1 dispatcher probes: orientation; capital (credit/collateral/covenants); land buy/sell + plant; losing auction; water right + next-day advance; lease status/notice/termination; contractor/capacity reads; and the 365-day scripted driver.
- Current-tree call-site audits for all dead/unwired helpers named above. All `src/<path>:<line>` citations checked against the current tree.
