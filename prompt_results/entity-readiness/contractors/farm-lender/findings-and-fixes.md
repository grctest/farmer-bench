# Findings and fixes - `farm_lender`

Re-audit of the farm-lender credit relationship against current source. Every finding below was re-verified in the current tree; the earlier pass's `LEND-A1` is carried forward because it is still present. Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Counts: **0 Critical, 7 High, 13 Medium, 6 Low.**

---

## High

### LEND-01 - Lien release is not bound to the secured debt; one payoff unlocks every pledge

- **Evidence:** `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien` pays only the `operating_loan` ledger balance and records `lender_payoff:<collateralId>`. After the first payoff the operating balance is 0, so a second `pay_off_lien` for another collateral id returns `OK` with `payoffCents: 0` and records its own payoff marker. `src/farmbench/engine/lender.ts#recordLienRelease` then requires only `hasLienPayoff(applications, collateralId)` to write `lien_release:<id>`. Pledges carry no loan binding (`loanId` is only a notice string in `pledge_collateral`).
- **Fix:** `src/farmbench/engine/lender.ts#recordCollateralPledge` should persist the secured loan id with the pledge (e.g. `collateral_pledge:<loanId>:<collateralId>` or a funds `collateral_secured:<collateralId>:<loanId>`), and `#recordLienRelease`/`finance-credit.ts#release_lien` should require that specific loan's payoff (or a pro-rata release amount posted to it). `pay_off_lien` should refuse to stamp a payoff when the collateral's secured balance is not fully discharged.
- **Positive regression:** pledge two machines, borrow 100,000¢ on the line, pay it off, release machine A (succeeds); release machine B must still fail `PAYOFF_REQUIRED` until B's own secured share is paid.
- **Negative regression:** release with no pledge returns `NOT_PLEDGED`; release with a pledge but no payoff returns `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien`.

### LEND-02 - Pledged grain is double-counted in the draw ceiling

- **Evidence:** `src/farmbench/engine/lender.ts#borrowingBaseFromState` counts stored grain with warehouse receipts at the 60% advance rate (`eligibleCollateralFromState` -> `grainWithReceiptsCents`; `COLLATERAL_ADVANCE_PCT = 60`). `src/farmbench/tools/registry/finance.ts#borrow_operating_line` adds `pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)` - another 60% of the same pledged grain - on top of the persisted package limit. The engine `borrowOperatingLine` repeats the same headroom addition.
- **Fix:** in `borrow_operating_line` (and `finance.ts#borrowOperatingLine`), compute collateral headroom only over pledged assets that the borrowing base does not already count, or exclude pledged lots from `eligibleCollateralFromState`. Add one shared helper so both call sites agree.
- **Positive regression:** a receipted and pledged grain lot worth 100,000¢ contributes 60,000¢ of capacity once, not 120,000¢.
- **Negative regression:** an unpledged receipted lot still contributes 60,000¢ to the base; a pledged machine (not in the base) still adds 60% headroom once.

### LEND-03 - `no_collateral_sale_without_consent` has no writer in current source

- **Evidence:** `COVENANT_COLLATERAL_SALE_MARKER` is only read (`lender.ts#covenantInputsFromState` line 1064), cleared (`lender.ts#recordLienRelease`, `#checkLenderCovenants` line 1113) and referenced in `borrow_operating_line` consent conditions. A full-tree search finds no `withCovenantMarker(... COVENANT_COLLATERAL_SALE_MARKER)` call. `lat.md/tool-plumbing.md` claims `sell_structure` writes it on refusal, but `src/farmbench/tools/registry/structures.ts#sell_structure` (lines 230-244) only returns `SALE_REQUIRES_LIEN_RELEASE`.
- **Fix:** either make the refusal path in `structures.ts#sell_structure` (and the other lien-guarded sale handlers) return `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` as documented, or remove the covenant from `LENDER_COVENANTS`/`covenantResults` and correct the docs. Also stop `recordLienRelease` from clearing markers for unrelated years.
- **Positive regression:** attempting to sell a pledged structure without consent writes the year-scoped marker and produces a `no_collateral_sale_without_consent` breach at the next day-306 check.
- **Negative regression:** a successful sale after payoff and release writes no marker and no breach.

### LEND-04 - The donation outlet bypasses the lien guard

- **Evidence:** `src/farmbench/tools/registry/community.ts#donate` (lines 1386-1524) resolves a lot, checks consumption/food-safety and removes quantity/value from `state.inventory`, but never calls `lienSaleGuard`/`lienSaleStatusForLot`. A pledged lot (which requires a warehouse receipt) can therefore be transferred out while the lender's pledge marker remains.
- **Fix:** call `lienSaleStatusForLot(state, lot.id)` (or `lienSaleGuard` on the applications seam) immediately before the inventory update in `donate`, returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien|release_lien`. Audit the remaining inventory-moving outlets the same way.
- **Positive regression:** donating a pledged grain lot is refused with `SALE_REQUIRES_LIEN_RELEASE` and inventory is unchanged.
- **Negative regression:** an unpledged sound lot still donates and books the intake receipt.

### LEND-05 - A complete filing can persist a zero draw ceiling; the package can only shrink the line

- **Evidence:** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` computes `operatingLineLimit(state.finance.operatingLineCents, borrowingBaseFromState(state), ...)`. On the canonical opening farm the borrowing base is 0 (only a leased 40-acre parcel, an untagged herd, no prepaid inputs, no insured crops, no warehouse receipts - `scenario.ts` lines 198-237, 576-584), so a complete day-1 filing persists `lender_line_limit:0:cents = 0`. `borrow_operating_line` then refuses every positive draw against that persisted limit. No state writer raises `operatingLineCents`; the persisted limit can only be recomputed by another filing from the same base. `get_lender_status` shows the same computed `lineLimit` (0) even before any filing, although the draw path enforces nothing until a filing exists.
- **Fix:** do not persist a limit below the current `operatingLineCents` unless the agent explicitly accepts it (require a `acceptReducedLine: true` argument and disclose the delta), or make the package set the limit to at least the current line and at most `tierCap + headroom`. In `get_lender_status`, label the computed `lineLimit` as prospective when `persistedLineLimitCents` is null.
- **Positive regression:** a complete day-1 filing on the opening farm leaves the 5,000,000¢ line drawable (or returns a warning plus a required explicit acceptance).
- **Negative regression:** an incomplete filing still applies the 0.8 limit and +1 pt spread, and a farm with eligible collateral still gets the 100%/80% distinction.

### LEND-06 - Night automatic borrowing bypasses the persisted package limit

- **Evidence:** `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` (lines 91-101) covers negative cash up to `operatingLineCents - debtCents`; `src/farmbench/engine/finance.ts#serviceDueTermLoans` (lines 667-681) does the same to cover a due term loan. Neither reads `lenderLineLimitCents`/`lenderLineSpreadPts`, while the agent-facing `borrow_operating_line` does.
- **Fix:** introduce one `effectiveDrawCeiling(state)` helper (persisted package limit + eligible headroom, else `operatingLineCents`) in `lender.ts` and use it in `borrow_operating_line`, `borrowOperatingLine` callers in Night, and the overdraft-distress predicate.
- **Positive regression:** with a persisted limit of 100,000¢ and cash at -500,000¢, the Night cover draws at most 100,000¢ and leaves the rest as negative cash.
- **Negative regression:** with no package, the Night cover still draws to the full 5,000,000¢ line.

### LEND-07 - A rollover freeze is irreversible; a later successful rollover is a no-op

- **Evidence:** `src/farmbench/engine/lender.ts#rolloverOperatingLine` (lines 1264-1299) lowers `finance.operatingLineCents` to `min(line, debt)` on refusal and writes `line_frozen:<year>`. No code reads `line_frozen`, and the only state writer of `operatingLineCents` in `src/` is that same lowering assignment (`scenario.ts` sets the opening value; `runner/delegation.ts` only projects a worker observation). The `rollsForward` branch returns `state` unchanged, so a complete package and a clean covenant record in a later year cannot restore the line.
- **Fix:** persist the approved line (e.g. `funds.lender_approved_line:<year>`) and, on a successful rollover, restore `operatingLineCents` to the approved limit; or add an explicit `renew_operating_line` action. Read `line_frozen` to expose recovery.
- **Positive regression:** line frozen in year 0; a complete package plus clean covenants in year 1 restores the line at day 275.
- **Negative regression:** no package still freezes and leaves the line at `min(line, debt)`.

---

## Medium

### LEND-08 - The review window is not enforced at rollover

- **Evidence:** `file_lender_package` records `lender_filed_day:<year>` but nothing reads it (`grep lender_filed_day` -> one write, zero reads). `rolloverOperatingLine` checks only `lenderPackageStatus(lenderFiledDocuments(...))`, so documents filed on day 31-274 - outside the review window - still satisfy rollover. `lenderReviewWindowOpen` is used only at filing time and in the status readout.
- **Fix:** in `rolloverOperatingLine`, treat the package as incomplete unless `lender_filed_day` is within `lenderReviewWindowOpen` (or refuse rollover when the persisted limit was never priced in-window). In `file_lender_package`, return a clear `OUTSIDE_REVIEW_WINDOW` warning when persisting an unpenalized package outside the window.
- **Positive regression:** a complete package filed on day 100 does not roll the line at day 275.
- **Negative regression:** a complete package filed on day 10 (or day 275, second window) rolls.

### LEND-09 - `lender_consent:new_debt` is not year-scoped

- **Evidence:** `src/farmbench/tools/registry/finance.ts#borrow_operating_line` (lines 435-454) uses the plain key `lender_consent:new_debt`; `consented = nextApplications.includes(consentKey)` is true for any later call in any later year, so no `new_debt_without_consent` marker is written even when consent conditions no longer hold. `tests/unit/engine/covenant-marker-cure.test.ts` asserts the marker persists.
- **Fix:** stamp consent with the crop year (`lender_consent:new_debt:<year>`) and read only the current year, or clear it at the year boundary in `covenantsNight`.
- **Positive regression:** consent granted in year 0 does not prevent the year-1 new-debt marker.
- **Negative regression:** same-year consent still suppresses the marker.

### LEND-10 - Covenant "default" has no line-default consequence; cure closes at 313, not 306

- **Evidence:** `checkLenderCovenants` writes `${COVENANT_DEFAULT_PREFIX}<year>` and a `NOTICE-COVENANT-DEFAULT` saying "line in default", applies `recordLoanDefaultConsequences` (rating down, reputation hit), but never sets `finance.defaultedLoanId` or `mandatoryPaymentFailure`; `bankruptcyReason` therefore does not treat it as a loan default. `covenantRemedy` sets `cureByDay = COVENANT_CHECK_DAY + CURE_WINDOW_DAYS = 313`, and default applies only when `clock.day > 313`. The audit contract states the breach is cured by day 306.
- **Fix:** decide the contract: either set `defaultedLoanId` (or a dedicated lender-default state consumed by `bankruptcyReason`) on an uncured breach, or rename the notice and document that it is a soft default. Align `CURE_WINDOW_DAYS`/the contract text.
- **Positive regression:** an uncured breach at day 314 makes `bankruptcyReason` return `loan_default`.
- **Negative regression:** a breach cured at day 310 clears the step-up and produces no default.

### LEND-11 - Three of four standing bands are term-identical; rating D never restricts the band on its own

- **Evidence:** `src/farmbench/engine/lender.ts#LENDER_BAND_TERMS`: STRONG/STABLE/WATCH all `{limitPct: 1, spreadPts: 0}`; only RESTRICTED is `{0.8, 1}`. `lenderStandingBand` returns STABLE for rating D when the package is complete and there are no breaches; `get_lender_status` maps D to C before the band. `creditRatingFromApplications` can return D after a returned payment/default.
- **Fix:** either publish distinct terms per band or collapse the table to the bands that actually differ and say so; treat `D` as RESTRICTED in `lenderStandingBand`.
- **Positive regression:** a D-rated farm with a complete package reports RESTRICTED and 0.8/+1.
- **Negative regression:** an A-rated farm with a complete package and no breaches reports STRONG and 1.0/0.

### LEND-12 - `record_returned_payment` is repeatable and charges every call

- **Evidence:** `src/farmbench/tools/registry/finance-credit.ts#record_returned_payment` (lines 1128-1204) always posts `RETURNED_PAYMENT_FEE_CENTS` (3,500) to `fines`/`cash`, always applies `applyReturnedPaymentEvent`, and writes the hold only once. There is no once-key, no cash check and no refusal when a hold already exists.
- **Fix:** add a per-year (or per-hold) marker and return an idempotent result on replay; require cash or accrue the fee; refuse or no-op when the same hold is already open.
- **Positive regression:** two identical calls in one year post the fee once and downgrade once.
- **Negative regression:** a returned payment in a later year posts again after the earlier one was cleared.

### LEND-13 - The accountant projection artifact is not year-bound

- **Evidence:** `src/farmbench/engine/consultation.ts#resolveProjectionArtifact` (lines 1711-1732) checks specialist, topic, deliverable kind, document key and quality, but not `deliverable.basisYearIndex`/`basisDay`, even though the deliverable carries them. `file_lender_package` re-stamps a prior artifact with the current year (`lender_doc:<year>:cash_flow_projection:<consultId>`), so an old projection satisfies a new year.
- **Fix:** require `basisYearIndex === state.clock.yearIndex` in `resolveProjectionArtifact` (and optionally a freshness window), and name the basis in the `MISSING_DOCUMENT` refusal.
- **Positive regression:** a year-0 projection id is refused in year 1.
- **Negative regression:** a current-year projection is accepted.

### LEND-14 - `request_credit` is only duplicate-guarded while a disbursement is pending

- **Evidence:** `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement` checks `state.scheduled` only. `finance-credit.ts#request_credit` says "one pending credit disbursement per product per year", but after the disbursement is removed a second request for the same product in the same year is approved and creates a second loan.
- **Fix:** persist a per-product request marker for the crop year (or key the existing `credit_request_seq` history) and refuse a second approved request for the same product in one year.
- **Positive regression:** a second `equipment_term` request after the first disbursed is refused with `DUPLICATE_CREDIT_REQUEST`.
- **Negative regression:** a different product is still allowed, and the next year is allowed.

### LEND-15 - Five of six package documents are self-attested names

- **Evidence:** `file_lender_package` accepts `balance_sheet`, `cash_flow_projection`, `prior_year_tax_return`, `insurance_proof`, `lease_copies`, `crop_plan`; only the projection is validated (`resolveProjectionArtifact`). The others are written as `lender_doc:<year>:<name>` with no supporting artifact (no balance-sheet report hash, no filed tax marker, no policy id, no lease id, no farm-plan id).
- **Fix:** bind each document to persisted evidence - `insurance_proof` to an active policy id, `lease_copies` to `state.leases.agreements`, `crop_plan` to a farm plan id, `prior_year_tax_return` to the tax-filed marker, `balance_sheet` to `buildBalanceSheetReport` - or label the package as self-attested in the tool description and status.
- **Positive regression:** filing without a real prior-year tax filing is refused with `MISSING_DOCUMENT` naming the evidence.
- **Negative regression:** a package with all evidence present is accepted.

### LEND-16 - The capex covenant tracks only machinery purchases

- **Evidence:** `src/farmbench/engine/credit.ts#withCovenantCapex` has exactly one caller, `src/farmbench/tools/registry/machinery.ts#buy_machine` (line 1274). Land purchases, structure builds, improvements, drainage and other capital postings do not add to `capex_cents`, yet `covenantInputsFromState` reads it as the whole capex for the `capex_cap` covenant. It also reads the literal `'capex_cents'` instead of `COVENANT_CAPEX_FUNDS_KEY`.
- **Fix:** accumulate capex from every capital posting (or derive it from ledger capital accounts over the year), and use the exported funds key.
- **Positive regression:** a 300,000¢ land or structure purchase breaches `capex_cap` at the next check.
- **Negative regression:** ordinary operating expenses do not.

### LEND-17 - Collateral categories disagree between the borrowing base and pledgeable assets

- **Evidence:** `eligibleCollateralFromState` counts tagged livestock (`livestockWithIdCents`) and owned-land equity (`ownedLandEquityCents`), but `resolveCollateralValueCents` only resolves machines, structures and inventory lots - a herd or parcel can never be pledged or lien-guarded. Conversely machinery/structures can be pledged but never enter `borrowingBaseFromState`. `EligibleCollateral` also declares ineligible fields (`failedQualityGrainCents`, `unapprovedBinGrainCents`, `endOfLifeMachineryCents`, `uninsuredCropCents`) that no builder ever populates.
- **Fix:** add herd and owned-parcel branches to `resolveCollateralValueCents` (with the same outlet/value gates), include machinery/structures in the base if pledgeable, and remove or populate the dead ineligible fields.
- **Positive regression:** a tagged herd can be pledged, is sale-guarded, and is counted once.
- **Negative regression:** an untagged herd remains ineligible for the base.

### LEND-18 - The credit rating has no improvement path

- **Evidence:** `applyRatingEvent` has positive branches (`profitable_season`, `land_equity_gain`) but no caller in `src/`; the only writers are `recordLoanDefaultConsequences`, `applyOverdraftDistress` and `record_returned_payment`. `ratingFromSignals` has no live caller either. A farm can only fall from the default B to C/D.
- **Fix:** apply positive events on a clean covenant check, a fully repaid line, or a profitable season, or expose an explicit recovery action; wire `ratingFromSignals` as the baseline when no persisted rating exists.
- **Positive regression:** a year of clean covenants and full repayment moves C to B.
- **Negative regression:** a returned payment still moves B to C.

### LEND-19 - `cash_flow_projection` sent by name is rejected even with a valid artifact

- **Evidence:** `file_lender_package` sets `nameOnlyProjection` from any `documents` entry equal to `cash_flow_projection` (or the bare prefixed name) and returns `MISSING_DOCUMENT` when true - even if `projectionArtifactId` is valid. `get_lender_status.package.missing` lists `cash_flow_projection`, so an agent following the tool's own readout is refused.
- **Fix:** accept the name when a valid `projectionArtifactId` (or a full `lender_doc:cash_flow_projection:<id>` entry) is supplied; reject only when no verified artifact resolves.
- **Positive regression:** all six document names plus a valid artifact id returns `OK`.
- **Negative regression:** the name with no artifact returns `MISSING_DOCUMENT` with `enablingTool: manage_consultation`.

### LEND-20 - Covenant checks and waiver fees run unconditionally on zero-debt, unfiled runs

- **Evidence:** `lending-night.ts#covenantsNight` calls `checkLenderCovenants` every Night. On the opening farm with no insurance policy, `insurance_maintained` is false, so day 275 records a breach and day 306 posts a 25,000¢ waiver fee (the ledger accepts it even when cash cannot cover it), sets a spread step-up and eventually a soft default. New crop insurance is refused after sales-closing day 74 (`insurance.ts:329`), so the insurance breach is uncurable after that day. The farm may have zero debt and no filed package.
- **Fix:** gate covenant pricing on actual lender exposure (debt > 0, a filed package or a drawn line) or make the insurance covenant a notice until exposure exists; disclose the uncurable-after-74 obligation in the day-1 observation.
- **Positive regression:** a zero-debt, unfiled farm with no insurance posts no waiver fee.
- **Negative regression:** a farm with a drawn line and no insurance still breaches.

---

## Low

### LEND-21 - `file_lender_package` schema alternatives `doc`/`documentIds` are unread

- **Evidence:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` declares `file_lender_package: [['documents', 'doc', 'documentIds']]`, but the handler reads only `input['documents']`; `normalizeToolArgKeys` has no `doc`/`documentIds` -> `documents` alias (`registry-types.ts#TOOL_ARG_ALIASES`).
- **Fix:** read the alternatives in `file_lender_package` (or drop them from `REQUIRED_TOOL_ARGS`).
- **Positive regression:** `{doc: ['balance_sheet']}` files the document.
- **Negative regression:** an unknown document still returns `VALIDATION_ERROR`.

### LEND-22 - `request_credit` silently discards declared arguments

- **Evidence:** `request_credit` never reads or echoes `premiumCents`, `premiumRate`, `salesClosingDay`, `acreageReportDay` or `premiumDueDay`; `ignoredArgs` covers only rating, rate/tenor keys, filing booleans, storage/promotion/down-payment/guarantee. `src/farmbench/tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL` even lists `request_credit: ['premiumCents']`.
- **Fix:** add the unread keys to `ignoredArgs` or reject them at the boundary, and correct the `PRICE_ARGS_USED_BY_TOOL` claim.
- **Positive regression:** a caller sending `premiumCents` sees it in `ignoredArgs`.
- **Negative regression:** real arguments still reach the handler.

### LEND-23 - The lender review deadline names the wrong enabling tool

- **Evidence:** `src/farmbench/engine/observe-alerts.ts` (lines 1066-1071) publishes `lender_review_window` with `enablingTool: 'file_report'`. `file_report` (`src/farmbench/tools/registry/compliance.ts:483`) has no lender-package branch; the package is filed with `file_lender_package`.
- **Fix:** point the deadline at `file_lender_package` (or a validated composite reference).
- **Positive regression:** the day-30 deadline names `file_lender_package`.
- **Negative regression:** every enabling-tool reference still resolves through `validateRegisteredToolReference`.

### LEND-24 - `get_upcoming_obligations` hides line/covenant deadlines without term loans

- **Evidence:** `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` adds `line_due` and `covenant_check` only inside `if ((state.finance.termLoans ?? []).length > 0)` (lines 273-280), although the operating line exists from opening and the covenants run regardless.
- **Fix:** gate on `operatingLineCents > 0 || debtCents > 0 || package filed`, not term loans.
- **Positive regression:** the opening farm's obligations readout lists the day-275 due and day-306 check.
- **Negative regression:** no duplicate rows when term loans exist.

### LEND-25 - Legacy unyear-stamped `lender_doc:<name>` markers satisfy every year

- **Evidence:** `src/farmbench/engine/lender.ts#lenderFiledDocuments` (lines 592-626): when the segment after `lender_doc:` is not numeric it pushes the document even when a `yearIndex` was supplied. A legacy bare marker therefore counts for year 0, year 1, and so on.
- **Fix:** when `yearIndex` is supplied, accept only year-stamped entries (keep the bare form for the diagnostics view when `yearIndex` is omitted).
- **Positive regression:** a bare `lender_doc:balance_sheet` does not make year 1's package complete.
- **Negative regression:** `lenderFiledDocuments(apps)` still shows legacy entries for diagnostics.

### LEND-A1 - Lender advice and lender decisions are two different surfaces (carried from the earlier pass, re-verified)

- **Evidence:** `farm_lender` is a free advice source (accuracy 0.72, bias 0.15, 2-day lag, 0.5 owner hours; `src/farmbench/engine/info-network.ts:93-101`) and a covered source of the advisory subscription (`info-subscriptions.ts:80`), while the real package/covenant gates live in `src/farmbench/engine/lender.ts`; the advice can contradict the numeric covenant readout and has no binding to it.
- **Fix:** label the advice source explicitly non-authoritative and surface the covenant readout beside it (or bind the advice generation to `lender.ts` state); keep the subscription description honest.
- **Positive regression:** a lender rumour that contradicts a covenant is displayed with the covenant number and a non-authoritative label.
- **Negative regression:** following the advice alone never changes the covenant result or the persisted terms.
