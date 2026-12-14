# Digest C17 - finance-credit
Scope: 12 audits (finance family). Severity totals: C0 H9 M26 L14 I0.
Audits digested: collateral-lien, coop-capital-call, crop-insurance-policy, emergency-microloan, flower-enterprise-budget, forward-marketing-contract, futures-position, government-direct-credit, operating-line, option-position, term-loan, warehouse-receipt

## Clusters
### K1. Lien enforcement is per-caller and the covenant marker fires on refused sales (H3 M2; 5 findings across 3 audits)
- Root cause: The lien guard lives in individual callers instead of the shared `sellSpotLot` primitive, so co-op delivery, neighbour trades, donations, negotiated sales, crop-share settlement and florist settlement can realize pledged collateral without payoff or release. The same guard inconsistently writes the collateral-sale covenant marker when a sale is *blocked* (and never clears it), while a real unguarded sale leaves no marker.
- Modules/files: `engine/markets.ts#sellSpotLot`; `engine/lender.ts#lienSaleGuard`/`#lienSaleStatusForLot`/`#covenantInputsFromState`; `tools/registry/community.ts` (`deliver_to_coop`, `trade_with_neighbour`, `donate`); `tools/registry/advanced-systems.ts#settle_negotiated_sale`; `engine/lease-engine.ts`; `engine/flower-enterprise.ts#settleFloristDemand`; `tools/registry/markets.ts#sell_product`.
- Representative findings: `collateral-lien#LIEN-05` - Pledged lots can be sold or consumed through unguarded outlets; `warehouse-receipt#WR-06` - Pledged stored grain can be sold through unguarded outlets; `flower-enterprise-budget#FBE-09` - Florist settlement consumes pledged lots without the lien guard; `collateral-lien#LIEN-06` - A blocked sale can permanently mark a collateral-sale covenant breach
- Fix sketch: Enforce lien status inside `sellSpotLot` (explicit internal bypass for non-agent disposals only), pass consumed lot ids rather than product keys, and stop writing the breach marker on refusal; use a dated attempt marker cleared on release, and ensure a true unauthorized sale sets the breach.
- Acceptance: a pledged unreleased lot is refused at every named outlet with `SALE_REQUIRES_LIEN_RELEASE`, the next enabling tool, and unchanged cash/inventory; unpledged and released lots sell; blocked sales leave the covenant clean; a true unauthorized sale marks it.
- Priority: P0 - collateral can be realized without payoff, and a refused sale can falsely breach a covenant.

### K2. Warehouse receipt is an unverified and unobservable eligibility proof (M3; 3 findings across 2 audits)
- Root cause: `recordWarehouseReceipt` checks only that the lot id exists, so freshly harvested or otherwise unstored grain becomes eligible collateral; no readout exposes which lots are receipt-backed, so the sole eligibility proof is hidden from the agent.
- Modules/files: `engine/lender.ts#recordWarehouseReceipt`, `#resolveCollateralValueCents`, `#hasWarehouseReceipt`; receipt tool in `tools/registry/finance-credit.ts`/`markets.ts`; `get_lender_status`, `get_inventory`.
- Representative findings: `collateral-lien#LIEN-08` - Warehouse receipts can be filed for unstored inventory; `warehouse-receipt#WR-05` - A warehouse receipt can be filed for an unstored lot; `warehouse-receipt#WR-08` - No receipt observation view
- Fix sketch: Require a real `lot.storageStructureId` (and positive stored quantity) before writing the marker, with a specific refusal and storage enabling tool; derive eligibility at read time; add `receiptedLots` (crop, stored qty, value, pledged/released) to `get_lender_status`.
- Acceptance: an unstored lot is refused and a stored lot is receipted/pledged; a re-file is idempotent; the readout lists receipted lots and flipping pledge state; a lot that loses storage stops counting.
- Priority: P1 - the borrowing base can be inflated against unverifiable grain.

### K3. Pledge does not record the secured loan, so release is not payoff-gated (M1 L1; 2 findings across 1 audit)
- Root cause: `pledge_collateral` discards `loanId` (marker is `collateral_pledge:<collateralId>`) and `pay_off_lien` always pays `operating_loan`, so collateral pledged against a term loan is released by paying a different debt; the release alias also lacks `loanId`.
- Modules/files: `tools/registry/finance-credit.ts#pledge_collateral`, `#pay_off_lien`; `engine/lender.ts#recordCollateralPledge`; generated alias schema for `record_lien_release`.
- Representative findings: `collateral-lien#LIEN-07` - Pledge does not persist which loan it secures; payoff always targets the operating line; `collateral-lien#LIEN-10` - Alias schema drift: `record_lien_release` lacks `loanId`
- Fix sketch: Persist `collateral_lien:<collateralId>` with `{loanId, amount}` (backward-compatible legacy read), have `pay_off_lien` pay that loan's balance, and add `loanId`/`loan_id` to the release alias.
- Acceptance: term-loan collateral cannot be released until that term loan is paid and the payoff posts against it; a legacy pledge with no loan id still releases after the operating line is paid; releasing one collateral does not mark another.
- Priority: P1 - release is not tied to the debt it secures.

### K4. Identity and guard keys derive from mutable live state or the current year (H1 M2; 3 findings across 2 audits)
- Root cause: Futures ids use `positions.length`, the manual co-op call writes a different guard key than the engine, and overdue co-op debt is keyed by `clock.yearIndex`; each duplicates or strands records when state changes between calls.
- Modules/files: `tools/registry/markets.ts#buy_futures` (~1202); `tools/registry/finance.ts#schedule_coop_capital_call`, `#pay_coop_call`; `engine/coop-system.ts#scheduleEngineCoopCapitalCall`, `#settleOverdueCoopCalls`; `engine/state/invariants.ts#assertUniqueIds`.
- Representative findings: `futures-position#FUT-04` - Same-day open/close/open reuses a futures position id; `coop-capital-call#COOP-06` - Manual scheduling does not share the engine's year guard; `coop-capital-call#COOP-08` - A default can be stranded at the year boundary or attributed to the wrong year
- Fix sketch: Allocate from monotonic authorities (`futuresIdSequence`, shared `coop_call_scheduled:<dueYear>` key), key defaults by the call's due year or id, and let `pay_coop_call` settle all outstanding default keys.
- Acceptance: same-day futures ids stay unique and every position is closable with a fee; an early co-op call is not re-issued on day 30; a year-N default remains payable in year N+1; a future-year call is not defaulted early.
- Priority: P0 - FUT-04 can trip the unique-notice invariant and invalidate state; co-op debt can become unpayable.

### K5. Secondary debt fields and records are not derived from the ledger (M3; 3 findings across 2 audits)
- Root cause: The emergency micro row publishes `annualInterestBps: 0` (actual cost is 8%/10 days), `finance.debtCents` is not updated by emergency issue/accrual, and defaulted co-op call debt lives only in a `programsState.funds` key outside NAV and liabilities - so debt gates understate risk exactly in distress.
- Modules/files: `engine/finance.ts#requestEmergencyMicro`, `#issueTermLoan`, `#accrueEmergencyMicroInterest`, `#borrowOperatingLine`; `tools/registry/finance.ts#request_emergency_micro`; `engine/coop-system.ts#applyCoopCallDefault`; `engine/lender.ts#covenantInputsFromState`.
- Representative findings: `emergency-microloan#EM-05` - The loan row publishes a zero interest rate; `emergency-microloan#EM-06` - `finance.debtCents` is not synced with the emergency loan; `coop-capital-call#COOP-07` - Defaulted call debt is off-ledger and outside NAV
- Fix sketch: Put the true period/annual rate on `TermLoanState` and make every reader use it; sync `debtCents` from ledger liability accounts (or have gates read the ledger); post the defaulted co-op call as a payable settled by `pay_coop_call`.
- Acceptance: draw/accrual raise the published rate and `debtCents`, repayment lowers them; a co-op default raises NAV liabilities and paying clears them; the 8%/10-day charge is unchanged and not double-charged.
- Priority: P1 - leverage and cost are understated exactly when distress gates matter.

### K6. Published caps are advisory because they are checked per draw, per disbursement or per outlet (H1 M2; 3 findings across 3 audits)
- Root cause: The emergency micro cap is per draw (concurrent loans unlimited), the credit product cap is per pending disbursement (repeat loans bypass aggregate exposure), and florist demand is consumed by only two tools while other flower outlets sell without debiting it.
- Modules/files: `engine/finance.ts#requestEmergencyMicro`; `tools/registry/finance-credit.ts#request_credit` (`hasPendingCreditDisbursement`); `engine/flower-enterprise.ts#floristDemandCapBunches`, `#flowerDemandHeadroom`; `tools/registry/market-channels.ts#sellDirect`; `EMERGENCY_MICRO_LOAN_CAP_CENTS`, `CREDIT_PRODUCT_CAPS_CENTS`.
- Representative findings: `flower-enterprise-budget#FBE-08` - The demand cap can be bypassed at other flower sale outlets; `emergency-microloan#EM-07` - The cap is per draw; concurrent micro loans are unlimited; `government-direct-credit#GOV-07` - The product cap is per disbursement, not aggregate
- Fix sketch: Track aggregate outstanding principal per product/loan and refuse or cap headroom; route every flower bunch sale through one demand-consumption helper with `CAPACITY_EXCEEDED`.
- Acceptance: a second micro draw with the cap outstanding is refused; a new credit request with the product cap outstanding is refused or capped to zero; selling the demand cap blocks the next bunch at any outlet.
- Priority: P1 - advertised exposure limits are not enforced.

### K7. Government guarantee is added to principal instead of priced as a term (H1; 1 finding across 1 audit)
- Root cause: `request_credit` schedules `amountCents + guaranteedCents` as principal, so a 90% guarantee disburses 1.9x the request as cash and debt, and the commercial $1M cap binds instead of the guaranteed-product cap.
- Modules/files: `tools/registry/finance-credit.ts#request_credit` (~415-431, ~538); `engine/finance.ts#settleDueCreditDisbursements`; `CALIBRATED_LENDERS.fsaGuaranteed.maxCents`.
- Representative findings: `government-direct-credit#GOV-06` - The government guarantee adds 90% principal to the disbursed loan
- Fix sketch: Schedule only the product-capped `amountCents`; report guarantee share, fee and discounted rate as terms; if a guaranteed share must be financed, model it as separate lender-side exposure, never borrower principal.
- Acceptance: a 10,000,000c request disburses exactly 10,000,000c with the 150 bps fee on the guaranteed portion and the discounted rate; zero guarantee gives the same principal; an above-cap request caps at the product cap.
- Priority: P0 - the agent receives nearly double the requested debt and cash.

### K8. Rolling a forward re-prices at spot and can overwrite a paid min-price floor (H1; 1 finding across 1 audit)
- Root cause: `rollForwardContractTool` sets the roll price to today's spot (unless HTA locked) rather than the delivery-day quote, so a plain forward usually loses its premium while paying carry, a min-price floor is replaced by spot, and basis resets its reference.
- Modules/files: `tools/registry/advanced-systems.ts#rollForwardContractTool` (~1334-1362, ~1428); contract fields `priceCentsPerUnit`, `basisCentsPerUnit`, `deliveryDay`, `deliveryYearIndex`.
- Representative findings: `forward-marketing-contract#FWD-06` - `roll_forward_contract` re-prices at spot and can overwrite the min-price floor
- Fix sketch: Price the roll from the delivery-day term structure (`forwardQuoteCents` with seasonal factor/carry), preserve variant economics (never lower a min-price floor, keep priced HTA locked, basis = spot + basis), and report old/new quote.
- Acceptance: a min-price roll keeps at least the original floor and charges the published fee; a deferred roll prices the deferred day, not spot; no free floor increase when spot rises; an HTA keeps its locked price; two rolls at one instant have zero price delta apart from fees.
- Priority: P1 - economically exploitable and destroys a paid-for floor.

### K9. Buyer-default cascade has no producer and its appeal is deterministic dead RNG (H1 L1; 2 findings across 1 audit)
- Root cause: `buyer_default:<contractId>` is read and cleared but never written, so the haircut/blacklist/collection/notice/standing branch never runs and `appeal_contract_default` can never apply to a listed buyer; the appeal computes a seeded draw then always grants.
- Modules/files: `engine/marketing-contracts.ts#settleDueForwardContracts` (~855); `tools/registry/market-channels.ts#appeal_contract_default` (~287, ~330-350); `engine/reputation.ts#recordDefaultReputation`.
- Representative findings: `forward-marketing-contract#FWD-05` - The buyer-default cascade has no producer; `forward-marketing-contract#FWD-09` - Contract-default appeal always grants and wastes its seeded draw
- Fix sketch: Derive the marker from an unpaid receivable past its payment day (or an evidence-backed report tool), file the notice and standing hit, and either use the draw against a published probability or delete it and document the deterministic grant.
- Acceptance: an unpaid deferred-pay contract gets marker, haircut, blacklist, `BUYER_DEFAULT` notice and standing hit, and a documented appeal clears them; a paid contract produces none; an appeal without a blacklist entry is refused; no unused RNG coordinate.
- Priority: P1 - the advertised buyer protection and appeal path are dead in normal play.

### K10. Caller-supplied or parallel values stand in for one authoritative source (M1 L2; 3 findings across 3 audits)
- Root cause: Buyer capacity is accepted from the caller, the lender-status what-if exposes a caller `baseRateBps` outside the `hypothetical` block, and `creditProductAvailable` is a second prerequisite authority beside `creditDecision`.
- Modules/files: `tools/registry/markets.ts#sign_marketing_contract` (~577, 595-597); `engine/marketing-contracts.ts#signForwardContract`; `tools/registry/finance.ts#get_lender_status`; `tools/registry/finance-credit.ts#request_credit` (~310, ~315-334); `engine/credit.ts` (`creditProductAvailable`, `creditDecision`).
- Representative findings: `forward-marketing-contract#FWD-07` - Buyer capacity is caller-supplied and optional; `collateral-lien#LIEN-09` - `whatIf` guarantee rate is caller-influenced in a top-level object; `government-direct-credit#GOV-08` - `creditProductAvailable` is a parallel authority, not the gate
- Fix sketch: Derive capacity from the catalog channel or a persisted buyer record and ignore caller caps; nest guarantee pricing under `hypothetical`; derive disclosure from the same `creditDecision` result.
- Acceptance: a quantity above the catalog cap is refused even with no caller cap and a huge caller cap has no effect; without `whatIf` no caller pricing appears as a recorded term; the availability reason always equals the decision reason.
- Priority: P2 - misleading inputs/readouts, no direct state corruption.

### K11. Flower enterprise budget lines do not come from ledger-backed authorities (H1 M2; 3 findings across 1 audit)
- Root cause: The cost stack omits seed/plug, fertility and cutter hire; partial settlement culls asymmetrically without posting a cull loss; revenue is matched by memo text and the whole cooler pool is charged to every year.
- Modules/files: `engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#salePostings`, `#coolerPostings`, `#flowerCoolerAllocation`, `#settleFloristDemand`; `catalog/economics.ts#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre`; `equipment-acquisition.ts#leaseMachineCostCents`.
- Representative findings: `flower-enterprise-budget#FBE-07` - The enterprise cost stack omits seed/plug, fertility and cutter hire; `flower-enterprise-budget#FBE-10` - Partial settlement culls asymmetrically and books no cull loss; `flower-enterprise-budget#FBE-11` - Revenue is memo-matched and cooler capital is not year-scoped
- Fix sketch: Add seed/fertility/hire provenance lines from attributable postings (catalog estimates as explicit fallback), cull deterministically with a posted write-down, tag sales with structured ids, and year-scope cooler operating cost while depreciating capital separately.
- Acceptance: a seeded/fertilized flower year reports both lines with posting ids and a margin reduced by exactly those cents; a 10-bunch sale from 100 leaves 90 booked or all culled with an equal posted loss; a non-florist flower sale appears in revenue and year N excludes the year-0 build.
- Priority: P1 - the agent is shown a margin it cannot act on.

### K12. Insurance indemnity uses a double-counted acre denominator and a static price (M1 L1; 2 findings across 1 audit)
- Root cause: `indemnityCentsFromPolicy` sums harvest-log acres plus standing-field acres (double-counting partially harvested fields and multi-pass crops) and prices with the persisted/catalog RMA price rather than the live market.
- Modules/files: `engine/insurance-engine.ts#indemnityCentsFromPolicy`, `#indemnityCents`, `#rmaHarvestPriceCentsPerBu`; `engine/market-system.ts#marketPrice`.
- Representative findings: `crop-insurance-policy#CI-1` - Indemnity yield denominator can double-count acres; `crop-insurance-policy#CI-2` - Indemnity price is a static catalog value, not the run market
- Fix sketch: Derive planted acres once per field and attribute harvested bushels to them (or cap the denominator at the greater of logged and stand acres); read the persisted harvest-price average at settlement with the catalog value as documented fallback.
- Acceptance: one harvest per field pays the true shortfall; a second harvest entry for the same field does not raise the indemnity; a higher live price raises the indemnity on the same shortfall and caller prices stay ignored.
- Priority: P1 - indemnity can be inflated and does not track the season.

### K13. Option positions are outside NAV and exercise destroys time value (M2 L1; 3 findings across 1 audit)
- Root cause: Option marks are persisted but no NAV bucket consumes them, and the only exit (`settle_option`) pays intrinsic for a long based on a moneyness-only "rational holder", silently destroying remaining premium.
- Modules/files: `engine/market-system.ts#markOptionsToMarket`; `engine/options.ts#optionMarkValueCents`, `#shouldExerciseOption`, `#optionInTheMoney`, `#settleOptionPosition`; `engine/scoring.ts#collectRawSums`; `NAV_BUCKET_PRODUCERS`; `tools/registry/advanced-systems.ts` (`open_option`, `settle_option`).
- Representative findings: `option-position#OP-1` - Open option positions are marked in state but absent from NAV; `option-position#OP-2` - No sell-to-close; early exercise forfeits time value; `option-position#OP-3` - `shouldExerciseOption`'s documented "rational holder" ignores time value
- Fix sketch: Add a signed `optionPositions` NAV bucket from the mark authority with a forced-basis haircut; add `close_option` settling at the mark; refuse or warn on early exercise when the mark exceeds intrinsic; tighten the rational-holder check.
- Acceptance: a long option with a positive mark raises NAV by that mark; after settlement no option bucket remains; closing credits the full mark; early exercise with time value is refused/warned; an ITM option with large time value returns false.
- Priority: P1 - open risk/value is invisible and the exit destroys value.

### K14. Term loans are balloons with a one-way default quarantine and no payoff quote (M2 L1; 3 findings across 1 audit)
- Root cause: `TermLoanState` has no amortisation schedule and `serviceDueTermLoans` pays the whole balance at maturity; once defaulted a loan is skipped by accrual and service, cannot be refinanced, and no tool repays it by id; status omits the payoff amount.
- Modules/files: `engine/state/types.ts#TermLoanState`; `engine/finance.ts#accrueTermLoanInterest`, `#serviceDueTermLoans`; `tools/registry/finance.ts#refinance_loan`, `#get_credit_status` (`termLoans`).
- Representative findings: `term-loan#TL-1` - The term loan is a balloon, not an amortising loan; `term-loan#TL-2` - A defaulted term loan has no in-run cure path; `term-loan#TL-3` - Status lists terms but not the next installment or payoff amount
- Fix sketch: Persist an amortisation schedule and settle installments (or correct the advertised description to interest-only balloon); add `repay_term_loan` or allow refinance after arrears and clear the quarantine on full payment; publish `payoffQuoteCents` from the same helper.
- Acceptance: a 12-month loan posts 12 principal+interest installments to zero; a defaulted loan repaid in full clears the marker and stops appearing as enforcement; a partial repayment cannot clear it; the published payoff equals the Night debit and no other loan's balance.
- Priority: P1 - a default is a permanent quarantine that contradicts the recoverable-path gate.

### K15. Operating-line status and Night disagree on rate and ceiling, with silent feedback gaps (M2 L2; 4 findings across 1 audit)
- Root cause: `get_credit_status` prices an unrelated product, the Night cover draw uses the tier cap instead of the persisted package limit, no deadline alert precedes day 275, and a zero payment reports OK.
- Modules/files: `tools/registry/finance.ts#get_credit_status`, `#borrow_operating_line`, `#repay_operating_line`; `engine/finance/lending-night.ts#interestAccrualNight`; `engine/finance.ts#borrowOperatingLine`, `#repayOperatingLine`; `engine/lender.ts#OPERATING_LINE_DUE_DAY`, `#rolloverOperatingLine`.
- Representative findings: `operating-line#OL-1` - `get_credit_status` does not publish the operating line's live rate; `operating-line#OL-2` - Night cash-cover draw ignores the persisted lender package ceiling; `operating-line#OL-3` - No rollover deadline alert before day 275; `operating-line#OL-4` - A repayment that pays nothing reports OK
- Fix sketch: Share one rate helper between status and Night, pass the resolved package limit to the Night draw, emit a rollover deadline item in observations, and return `NO_PAYMENT_APPLIED` with debt/cash on a no-op.
- Acceptance: status rate equals the Night accrual after a covenant step-up; Night draws only to the package limit and not at zero headroom; a day-270 observation lists the rollover with `file_lender_package`; zero debt reports the specific code and moves no cash.
- Priority: P1 - the agent cannot see the line's cost and the Night pass can exceed a filed limit.

### K16. Margin-call lifecycle leaks state and uses the wrong counterparty (M2 L1; 3 findings across 1 audit)
- Root cause: A recovered position keeps its old deadline (immediate liquidation on the next dip), the floor applies the meat processor's standing to a futures margin, no broker default is recorded on a realized shortfall, and legacy ornamental expiry removes the position without releasing its margin.
- Modules/files: `engine/market-system.ts#enforceFuturesMaintenance`, `#futuresMaintenanceFloorCents`, `#settleExpiredFutures`; `engine/reputation.ts#COUNTERPARTY`; `engine/markets.ts#FuturesPosition`.
- Representative findings: `futures-position#FUT-06` - Margin-call deadline is never cleared and can exceed day 365; `futures-position#FUT-07` - Futures default is not remembered and the floor reads the wrong counterparty; `futures-position#FUT-08` - Legacy ornamental expiry strands margin on the ledger
- Fix sketch: Clear `marginCallDeadlineDay`/`marginCallYearIndex` when equity recovers, compute an absolute ordinal deadline and wrap it for the notice, add a `broker` counterparty and `recordDefaultReputation` on liquidation shortfall, and post a one-keyed margin release on ornamental expiry.
- Acceptance: recovery then a new dip issues a fresh call with a valid deadline; low broker standing widens the floor and a 50,000c shortfall drops and persists broker standing; a seeded legacy flower position zeroes margin and credits cash once.
- Priority: P1 - stale deadlines force premature liquidation and margin can be stranded.

### K17. Futures observation and persisted mark disagree with the settlement authority (M1 L2; 3 findings across 1 audit)
- Root cause: The observe-view slice recomputes the maintenance floor from entry price (missing the current mark and standing uplift), `marginFloorCents` is persisted outside the type and never read, and an open position advertises `buy_futures` as the next tool.
- Modules/files: `engine/observe-views.ts` (market-positions slice ~980-999); `engine/market-system.ts#markFuturesToMarket`; `engine/markets.ts#FuturesPosition`; `get_futures_positions`.
- Representative findings: `futures-position#FUT-05` - Observation slice's maintenance floor disagrees with the settlement authority; `futures-position#FUT-09` - `marginFloorCents` is persisted but undeclared and unread; `futures-position#FUT-10` - Observation row points at `buy_futures` for an open position
- Fix sketch: Call `futuresMaintenanceFloorCents(state, position, markCents)` in the slice and keep margin asset as a slice total; declare and invariant the persisted floor or stop writing it; choose `deposit_futures_margin`/`close_position` as enabling tool.
- Acceptance: the slice risk equals `get_futures_positions` under low standing and a high mark; a corrupt persisted floor is rejected by an invariant or absent; no open-position row reports `buy_futures`.
- Priority: P2 - readout inconsistency and dead state, not a settlement error.

### K18. Persisted/readout field contracts drift from the recorded truth (L2; 2 findings across 2 audits)
- Root cause: Forward settlement overwrites the summed paid `deliveredQuantity` with a gross-like figure, and `EligibleCollateral` declares four ineligibility fields that no producer ever populates.
- Modules/files: `engine/marketing-contracts.ts#settleDueForwardContracts` (~1308-1310, receipt ~1474-1484); `engine/lender.ts#EligibleCollateral`, `#eligibleCollateralFromState`.
- Representative findings: `forward-marketing-contract#FWD-08` - `deliveredQuantity` is overwritten and can exceed gross delivered; `warehouse-receipt#WR-09` - Ineligible-collateral fields on `EligibleCollateral` are never populated
- Fix sketch: Keep the summed paid quantity capped at gross and build the receipt from recorded values; populate the ineligibility breakdown from the same state pass or remove the fields.
- Acceptance: a wet lot records `deliveredBu <= grossBu` and `gross - shrink == delivered`; a full dry delivery records `deliveredQuantity == contract.quantity`; a refused grain lot appears under `failedQualityGrainCents` and never in the eligible sum; a clean farm reports zero and the borrowing base is unchanged.
- Priority: P2 - misleading projections with no direct economics.

## Cross-cutting root causes
- Per-caller enforcement instead of one choke point - K1, K6, K9 (lien, caps, demand, default marker all guarded at some callers only).
- Identity/guard keys from mutable live state or the current year - K4, K5, K16 (array length, clock year, stale deadline fields).
- Two authorities for one economic value - K10, K15, K17 (status vs Night, slice vs engine, availability vs decision, caller vs catalog).
- Persisted counters/records not derived from the ledger or the owning authority - K5, K16, K17, K18 (`debtCents`, funds-key debt, `marginFloorCents`, `deliveredQuantity`, ineligible fields).
- Caps checked per transaction rather than in aggregate - K6.
- Dead or unproduced state - K9, K17, K18 (buyer-default marker, appeal draw, `marginFloorCents`, ineligible fields).
- Time value/term structure ignored in pricing - K8, K12, K13 (roll price, indemnity price, option exercise).

## Backlog overlap hints
- finance-credit / lender / collateral / warehouse receipts - likely overlaps CORE_BACKLOG modules: finance-rates, grading-tables, program-terms.
- flower-enterprise-budget - likely overlaps CORE_BACKLOG modules: flower-florist, finance-rates.
- forward-marketing-contract, futures-position, option-position - likely overlaps CORE_BACKLOG modules: market-prices-premiums.
- crop-insurance-policy, government-direct-credit - likely overlaps CORE_BACKLOG modules: finance-rates, program-terms.
- emergency-microloan, term-loan, operating-line, coop-capital-call - likely overlaps CORE_BACKLOG modules: finance-rates, catalog-entities (co-op).

## Context notes
- All audits live under `entity-readiness/finance/`; representative refs use the short audit name. No audit was unreadable.
- Richest audits: futures-position (7 findings, deep state/invariant analysis), collateral-lien (6, with resolved/partial history), flower-enterprise-budget (5, file/symbol-level cost provenance), forward-marketing-contract (5).
- Duplicate findings across audits: LIEN-05 == WR-06 (lien guard bypass), LIEN-08 == WR-05 (unstored receipt), FBE-09 is the same class as LIEN-05, WR-07 is WR-03 partially real. Count each once per underlying defect (done in K1/K2).
- Stale/resolved claims not re-reported: LIEN-01 resolved, LIEN-02 partial (top-level rate persisted, what-if still caller-influenced), LIEN-03 informational; COOP-01/03/04/05 resolved, COOP-02 partial; EM-01/02/04 resolved (EM-04: monotonic `emergency_micro_seq` means no same-day id reuse); FBE-03/05 resolved and the "no flower enterprise" premise is stale; FWD-01/02/03 resolved, FWD-04 informational; FUT-01/02/03 resolved; GOV-02/03/04 resolved/confirmed, GOV-05 re-derived as GOV-08; WR-01/02 resolved, WR-03 partial, WR-04 confirmed.
- Severity bookkeeping: crop-insurance-policy, operating-line, option-position and term-loan have no Counts line (fresh audits); their severities are taken from finding headings (CI M1 L1, OL M2 L2, OP M2 L1, TL M2 L1). All counted audits sum to their stated Counts.
- Owner decisions embedded in findings: TL-1 amortise vs relabel as balloon; FWD-09 stochastic appeal vs documented deterministic grant; WR-09 populate vs remove `EligibleCollateral` fields; LIEN-10 alias symmetry; FBE-11 cooler cost basis; CI-2 catalog vs live price fallback.
- Source-verified vs not re-probed: all findings are source-level reads. FUT-04's invariant failure is a reasoned consequence of duplicate ids, not a live replay. FBE-08/FBE-09 outlet bypasses are source-derived (no runtime probe). No finding is unlabelled or unverifiable.
