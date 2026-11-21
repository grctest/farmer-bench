# Findings and fixes (v2) — land-and-capital expansion farmer

Severity-ranked, re-derived against the current tree. **Blocker** = the expansion
year cannot be run profitably, crashes the run/harness, or leaves the core
advantage unwired; **High** = the agent is silently misled, mis-priced, or a
settlement/deadline is dropped; **Medium** = dead/duplicate code, unreachable
calibration or a survivable but value-destroying path; **Low** = cosmetic drift.

Status values: **FIXED** (verified current code), **still-open** (reproduced now),
**partial** (one sub-issue fixed, others remain). Each entry maps to its v1 ID and
cites current source with exact fixes.

Evidence keys (all seed `1`, no live provider, re-run this session):
- **E1** `createRun({seed:'1'})` → `get_action_capacity` → `{machines:10,
  schedulableMachines:10, crew:2, effectiveCrew:2}`.
- **E2** `get_nav_breakdown` → `totalCents:27486000`, components include
  `cash, inventory, machinery, structures, livestock, apiary, growingCrops,
  perennialStands, land, receivables, prepaidExpenses, debt, obligations`
  (no `coopEquity`/`termLoanDebt` line).
- **E3** `get_credit_status {}` → `approved:false,
  reason:'COMMERCIAL_DENIAL_REQUIRED'`; `get_lender_status {}` →
  `borrowingBaseCents:0, package.complete:false, standingBand:'WATCH',
  reviewWindowOpen:true` (all argument-derived).
- **E4** `buy_land crp_ready_strip_35` → fields 1→2, `F-002` 35 acres with the
  same generic loam soil as `F-001`; closing 126,000¢.
- **E5** `bid_on_land_auction {auctionId:'auction_crp_ready_sale', bidCents:100}`
  at day 120 → `{ok:false, code:'HARNESS_ERROR', message:'...unregistered result
  code BELOW_RESERVE'}`.
- **E6** `create_lease {}` → `{leaseId:'LEASE-2', acres:0, annualRentCents:0,
  installments:[0,0], noticeDay:185, renewalDay:185}`; `get_lease_status` →
  `UNKNOWN_TOOL`.
- **E7** `buy_water_right {fieldId:'F-001', sourceId:'domestic_well', acres:10}` →
  `OK`, granted `acres:40`, state `lastIrrigationYearIndex:0`,
  `lastIrrigationDay:undefined`; next `end_phase` →
  `TypeError: water.lastIrrigation date is invalid` at
  `invariants-sensing-marketing-water.ts:405`.
- **E8** `request_credit {amountCents:900000000, product:'equipment_term',
  rating:'A', cashFlowProjectionFiled:true, farmPlanFiled:true}` → `OK`,
  scheduled disbursement, 1050 bps — no cap or calibrated denial screen.
- **E9** infrastructure register/power probes OK (well asset created; grid outage
  flips availability); `register_infrastructure_asset` → real state.
- **E10** `farmbench run --driver scripted_farm_year --seed 1` → 1460 ticks,
  NAV 27,486,000 → 21,936,166¢ (profit −5,549,834¢), `soldCropLots:0`,
  `rejectedCropLots:1`, `cropSaleRevenueCents:0`, cash 3,385,662¢.
- **E11b** machinery-finance probe: `buy_machine {equipmentId:'utility_tractor_75',
  financing:true}` → `M-11` with `fullConditionValueCents:2800000`;
  `lease_machine {equipmentId:'planter_8row'}` → `M-12` with `leased:true`,
  `fullConditionValueCents:0`, `resaleValueCents:0`; `get_action_capacity`
  machine slots went 10 → 12 after the two acquisitions.
- **E11** static call-site audits: no production callers for
  `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `leaseRentDueToday`,
  `missedNoticeRecurrenceDay`, `commercialDenialReason`, `CALIBRATED_LENDERS`,
  the calibrated land/water catalog helpers, or any `lender_doc:` writer;
  `dailyTileDrainageMm`/`installTile`/`drainageTrafficabilityGain` have no callers.

---

## Blockers

### LE-13 (v1 F13, plus NEW) — Buying a water right crashes the very next tick — still-open (escalated)
- **Evidence:** E7. `normalizeWater` writes `lastIrrigationYearIndex` without
  `lastIrrigationDay` (`src/farmbench/engine/water-rights.ts:74-80`);
  `optionalDate` requires both (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:576-587`).
  The invariant throws at `:404-405` via `runTick` on the next `end_phase`.
- **Also:** right grants all field acres while charging by the supplied `acres`
  (`src/farmbench/tools/registry/water.ts:79-92` vs
  `src/farmbench/engine/water-rights.ts:173`); energy is hard-coded 11/10/12¢
  (`water-rights.ts:830-840`); catalog water helpers have no callers (E11).
- **Fix:** in `normalizeWater` (`water-rights.ts:74-80`) write `lastIrrigationDay`
  atomically with `lastIrrigationYearIndex` (e.g. current day or 1); set
  `right.acres = min(acres, field.acres)`; store/use `energyCostCentsPerKwh`;
  wire catalog cost/drought/reliability helpers; recalibrate well flow and annual
  cap. Verify: buy rights, advance 5 days, assert invariants pass; buying 10 of
  40 acres waters only 10.
- **Note:** this is the exact still-open item flagged in
  `agent-readiness/implementation-status.md:94-95`; it now blocks this persona
  outright.

### LE-17 (v1 F17) — Losing a land auction returns an unregistered result code — still-open
- **Evidence:** E5. `code: auction.reason`
  (`src/farmbench/tools/registry/land-auctions.ts:273`) with
  `LeaseAuctionReason='WON'|'BELOW_RESERVE'|'OUTBID'`
  (`src/farmbench/engine/lease-engine.ts:583`); neither loss code appears in
  `src/farmbench/tools/tool-codes.ts` (`AUCTION_*` set at `:100-110,260-330`).
- **Fix:** register `AUCTION_OUTBID`/`AUCTION_BELOW_RESERVE` as `rejected` in
  `tool-codes.ts`, or map `reason` to `AUCTION_UNSOLD` at `land-auctions.ts:273`
  keeping `reason` in `data`. Verify: losing bid → `code:'AUCTION_OUTBID'`,
  no `HARNESS_ERROR`.

### LE-16 (v1 F16) — No profitable fixed-seed year, no expansion driver or profit floor — still-open
- **Evidence:** E10. `src/farmbench/runner/scripted.ts:542-562` calls `sell_spot`
  with no `dry_batch`/`scheduleHaul`, so the lot is rejected; no
  `expansion_farmer` driver; `scripts/check-reference-year.ts` has no floor.
  `docs/reference/scripted-year-baseline.json` records `profitCents:-5549834`.
  **Discrepancy:** `agent-readiness/implementation-status.md:43-47` claims this
  was fixed with `soldCropLots:1`; the current tree does not contain that fix.
- **Fix:** add `manage_storage dry_batch` + `sell_spot({scheduleHaul:true})` in
  `scripted.ts`; add an `expansion_farmer` driver; enforce `profitCents > 0` in
  `check-reference-year.ts`; recalibrate per-acre gross/yield/rent. Verify:
  `profitable:true`, `soldCropLots >= 1`, `cropSaleRevenueCents > 0`.

### LE-03 (v1 F3) — Calibrated underwriting is unwired — still-open
- **Evidence:** E8. `request_credit` takes self-attested rating/filing booleans
  (`src/farmbench/tools/registry/finance-credit.ts:114-162`) and approves a
  $9M loan; `commercialDenialReason`/`CALIBRATED_LENDERS` have no production
  callers (E11). `lat.md/finance.md#Credit and debt` describes screens that never
  fire.
- **Fix:** derive rating/filings from state; call `commercialDenialReason` and
  enforce per-product caps/rates from `CALIBRATED_LENDERS`. Verify: DSCR-failing
  application denied; oversized loan capped.

### LE-04 (v1 F4) — Collateral pledges do not increase borrowing capacity — still-open
- **Evidence:** `pledge_collateral` writes a marker only
  (`src/farmbench/tools/registry/finance-credit.ts:315-365`;
  `src/farmbench/engine/lender.ts#recordCollateralPledge`);
  `borrowingBaseCents`/`collateralAdvanceCents` used only by the calculator
  (`src/farmbench/tools/registry/finance.ts:882`); `borrowOperatingLine` capped by
  fixed `operatingLineCents` (`src/farmbench/engine/finance.ts:29-42`).
- **Fix:** validate/store collateral value; use `borrowingBaseCents` as the draw
  cap; add an increase-line path. Verify: pledging a $1M parcel raises headroom
  by `ADVANCE_RATE_PCT × value`.

### LE-05 (v1 F5) — Covenants inert; default sentinel violates invariant — still-open
- **Evidence:** `checkLenderCovenants` returns early with no `lender_doc:` docs
  (`src/farmbench/engine/lender.ts:581`); no production writer (E11); default path
  sets `defaultedLoanId:'COVENANT'` (`lender.ts:663`) which no real loan satisfies.
  The Night call site now exists (`src/farmbench/engine/finance/lending-night.ts:104`)
  but the path never activates.
- **Fix:** add `file_lender_package` writing `LENDER_FILED_DOC_PREFIX` markers (or
  derive from filed state); replace the `'COVENANT'` sentinel with a real flag/id;
  surface covenant results. Verify: breach notice + invariants still pass.

## High

### LE-01 (v1 F1) — Orientation status tools are argument calculators — still-open
- **Evidence:** E3; `src/farmbench/tools/registry/finance.ts:846-953`. Only
  `termLoans`/`defaultedLoanId` come from state (`:945-952`).
- **Fix:** state-derived defaults as in Stage 1; keep calculator under `assumptions`.

### LE-08 (v1 F8) — Soil class lost, capital gains report-only, calibrated pricing dead — still-open
- **Evidence:** E4; `createSoil('loam')` at
  `src/farmbench/tools/registry/leases.ts:160` and
  `src/farmbench/tools/registry/land-auctions.ts:50`; `parcelCapitalGainCents`
  data-only at `leases.ts:241-283`; calibrated land helpers have no callers (E11).
- **Fix:** soil from `parcel.soil_class`; post realized gain through ledger/tax;
  use calibrated bands as defaults; monotonic field ids.

### LE-09 (v1 F9) — Lease tech tree dead formulas and liability traps — still-open
- **Evidence:** E6, E11. Dead flex/50-50 formulas
  (`src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`,
  `#cropShareFiftyFiftyCents`); AUM rent zero
  (`src/farmbench/tools/registry/leases.ts:334-343`); no notice writer
  (`src/farmbench/engine/lease-engine.ts:951,963`); base installments charged for
  all forms (`src/farmbench/engine/finance/obligations-night.ts:277-320`);
  `create_lease {}` creates a landless liability (E6).
- **Fix:** canonical formulas wired to tool+Night; persist `structure`/rent
  override; add `give_lease_notice`/`terminate_lease`; require parcel/field.

### LE-11 (v1 F11) — Contractor capacity notice-only; bookings never settle — still-open
- **Evidence:** `effectNote='spray_applied'` only
  (`src/farmbench/tools/registry/machinery.ts:1040-1041`); plant/drill notes
  (`:1069-1076`); `contractor_booking` payable with no Night handler
  (`src/farmbench/engine/finance/obligations-night.ts:46`); conflicting 0.15/0.25
  cancellation rates.
- **Fix:** real spray/plant effects; Night booking settlement; call
  `applyContractorBookings`; one cancellation rate.

### LE-14 (v1 F14) — Tile/water-ops dead, off-by-one, bypasses — still-open
- **Evidence:** E11; `advanceWaterOpsNight` stamps `now`
  (`src/farmbench/engine/water-operations.ts:198`) vs `now-1`
  (`src/farmbench/engine/agronomy.ts:870-873`); tile helpers uncalled;
  `schedule_irrigation`/`schedule_fertigation` skip feasibility
  (`src/farmbench/tools/registry/crop-animal-expansion.ts:249,278`).
- **Fix:** wire tile helpers; fix frost ordinal; route pivot service through
  `servicePivot`; gate scheduled irrigation on `checkIrrigationFeasibility`.

### LE-06 (v1 F6) — NAV breakdown cannot be fully reconciled — partial
- **Evidence:** E2; `getNavBreakdown.components` omits `coopEquity` and explicit
  `termLoanDebt` (`src/farmbench/tools/registry/observability.ts:789-803`) though
  `computeDetailedNav` defines them (`src/farmbench/engine/scoring.ts:131-151`).
  Term-loan debt is inside `debt` (`:136`) — improved for a pure borrower;
  leased land/rent remains invisible (`:482-507`).
- **Fix:** add explicit lines; add `leasedLandUseValue` and lease-rent liability.

### LE-07 (v1 F7) — Auction deadlines invisible; lease deadlines fixed — partial
- **Evidence:** lease `notice`/`renewal` deadlines now in observation
  (`src/farmbench/engine/observe.ts:1365-1381`) — FIXED. No auction branch
  (`observe.ts:1267-1404`) and no `daysUntilClose` in `get_land_auctions`
  (`src/farmbench/tools/registry/land-auctions.ts:81-145`) — still open.
- **Fix:** catalog-derived auction alerts/deadlines; add `daysUntilClose`.

## Medium

### LE-10 (v1 F10) — Lease orientation/tooling gaps — still-open
- **Evidence:** E6; no `get_lease_status`; `negotiate_lease` edits only
  `annualRentCents` (`src/farmbench/tools/registry/community.ts:526-536`);
  `leaseRentDueToday` uncalled (E11); renegotiations stored as `accepted`/`refused`
  (`src/farmbench/tools/registry/land-auctions.ts:478`).
- **Fix:** add `get_lease_status`; alias/delete `negotiate_lease`; wire
  `leaseRentDueToday`; store requests `pending`.

### LE-15 (v1 F15) — Machinery lifecycle/dead helpers/calibration — partial
- **Evidence:** leased-machine `leased:true` + expiry FIXED
  (`src/farmbench/tools/registry/machinery.ts:657,669-670`); dead
  `equipment-acquisition.ts` helpers (E11); leased machines store
  `fullConditionValueCents:0`/`resaleValueCents:0` (`machinery.ts:624-630`);
  fuel/shop gaps; `openRepairJob` hardcodes flags (`src/farmbench/engine/shop.ts:245-251`).
- **Fix:** real lease value basis; wire/delete dead helpers; fix fuel discount;
  real shop downtime knobs.

### LE-18 (NEW, duplicate-notice invariant) — FIXED
- **Evidence:** `uniqueNoticeId` suffixes repeated notice bases
  (`src/farmbench/core/ids.ts:116`); applied across inputs/markets/bees/livestock/
  finance/labor/machinery/upkeep/credit/etc. per
  `agent-readiness/implementation-status.md:73-76`. v1's duplicate-notice
  invariant crash is gone. (No probe reproduced it after fixes.)

### LE-19 (NEW, observation opportunities) — FIXED
- **Evidence:** observation publishes up to four opportunities with
  `id`/`tool`/`label`/`requires` (`src/farmbench/engine/observe.ts:841`;
  `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`), plus
  state-backed lease/contract/insurance certification deadlines on a 60-day
  horizon (`lat.md/tools#Observations`). v1's "auction deadlines absent" finding
  survives only for auctions (LE-07).

### LE-20 (NEW, machine NAV exploit) — FIXED
- **Evidence:** stable `fullConditionValueCents` basis on `MachineState`, set at
  purchase (`src/farmbench/tools/registry/machinery.ts:285`) and used by resale
  and repair quotes (`src/farmbench/engine/machinery.ts:125-142`). v1's
  repair-inflates-NAV exploit no longer reproduces.

### LE-02 (v1 F2) — Acquired acres/machinery add no capacity — FIXED
- **Evidence:** E1 and E11b — buying and leasing two machines raised reported
  machine slots 10 → 12. `capacityResourcesForState`
  (`src/farmbench/engine/scheduler/capacity.ts:49-69`) derives machines from the
  serviceable fleet and crew from headcount; `get_action_capacity` reports 10
  machine slots on seed 1. The v1 hard-coded 1-slot ceiling is gone.

### LE-12 (v1 F12) — Emergency micro-credit ~10× overcharged — FIXED
- **Evidence:** `accrueEmergencyMicroInterest` charges the 8% period rate once per
  10 days via `microInterestChargedThroughDay`
  (`src/farmbench/engine/finance.ts:266-298`; `lat.md/finance.md#Credit and debt`).
  The per-Night compounding is gone.

## Low

### L-1 — Dead helper/terminology drift
`nextFieldId = F-${fields.length+1}` (`src/farmbench/tools/registry/leases.ts:127`;
`src/farmbench/tools/registry/land-auctions.ts:28-30`) is positional;
`test_well` raises condition with no decay
(`src/farmbench/tools/registry/water.ts:146-213`); day constants and cancellation
rates are scattered across multiple files. Low impact; consolidate constants and
descriptions.

---

## Verification performed

- Read all non-test `lat.md/*.md` docs + root `README.md`; read
  `agent-readiness/implementation-status.md` and `CHANGELOG.md`; treated v1 as
  reference only and re-derived every claim.
- Fixed-seed (`1`) dispatcher probes: orientation; buy land; losing auction;
  lease create/status; water-right purchase + invariant; credit/term loan;
  infrastructure/power/capacity; and the scripted 365-day driver.
- Current-source call-site audits for the dead helpers and unwired calibration
  functions listed above. All `src/<path>:<line>` citations checked against the
  current tree.
