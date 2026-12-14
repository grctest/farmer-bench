# Core plan 06 - Finance, credit, insurance and government programs

> **Bundle:** digests C17 (12 finance entities) and C18 (8 government programs) - 20 audits.
> **Evidence:** 293 findings - C0 H18 M59 L48. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/01-settlement-and-credit.md`, plans 05 (labour/contractors, which shares lender/insurance findings) and 17 (sales/contracts).
> **CORE_BACKLOG modules in scope:** finance, scoring, insurance, programs, leases, markets, market-system, compliance-system, grading-tables, finance-rates, program-terms.

## 1. Why this bundle

This is the money-and-authority layer. The audits converge on a few hard
invariants that are currently breakable: **collateral can be realised without
payoff**, **a refused sale can mark a covenant breach**, **a government guarantee
is added to principal**, and **caps are checked per transaction instead of in
aggregate**. Programs add caller-supplied evidence and year-unscoped markers.
Most of these are P0/P1 because they move cash or debt directly.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| C17 finance | 12 | H9 M26 L14 | futures-position (7), collateral-lien (6), flower-enterprise-budget (5), forward-marketing-contract (5) |
| C18 programs | 8 | H9 M33 L34 | fsa-arc-plc (13, 2H), disaster-aid pair, ecosystem trio |

Cross-audit duplicates: `LIEN-05 == WR-06`, `LIEN-08 == WR-05`, `FBE-09` same class as `LIEN-05`; `INS-01` and `CI-1` are the same denominator defect; `FD/GD-01,02,03,05,06,07,09` are shared.

## 3. Shared root causes

1. **Per-caller enforcement instead of one choke point** - lien, caps, demand, default markers.
2. **Identity/guard keys from mutable state or the current year** - array length, clock year, stale deadlines.
3. **Two authorities for one economic value** - status vs Night, slice vs engine, availability vs decision, caller vs catalog.
4. **Persisted counters not derived from the ledger.**
5. **Caps checked per transaction, not in aggregate.**
6. **Dead or unproduced state** - buyer-default marker, appeal draw, `marginFloorCents`, ineligible fields.
7. **Time value/term structure ignored in pricing** - roll price, indemnity price, option exercise.

## 4. Work packages

### WP-F01 Lien choke point and pledge-to-loan binding (P0)
- **Problem:** The lien guard lives in individual callers, so co-op delivery, neighbour trades, donations, negotiated sales, crop-share settlement and florist settlement can realise pledged collateral; a *blocked* sale can write a permanent covenant breach (never cleared) while a real unguarded sale writes none. Pledge discards `loanId`, so `pay_off_lien` always pays the operating line. Warehouse receipts can be filed for unstored grain and no readout shows receipt-backed lots.
- **Evidence:** `collateral-lien#LIEN-05`..`#LIEN-09`, `warehouse-receipt#WR-05`, `#WR-06`, `#WR-08`, `#WR-09`, `flower-enterprise-budget#FBE-09`.
- **Files:** `markets.ts#sellSpotLot`, `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`, `#covenantInputsFromState`, `#recordWarehouseReceipt`, `#resolveCollateralValueCents`, `#hasWarehouseReceipt`, `community.ts` (`deliver_to_coop`, `trade_with_neighbour`, `donate`), `advanced-systems.ts#settle_negotiated_sale`, `lease-engine.ts`, `flower-enterprise.ts#settleFloristDemand`, `markets.ts#sell_product`, `finance-credit.ts#pledge_collateral`, `#pay_off_lien`.
- **Change:** Enforce lien status inside `sellSpotLot` (explicit bypass only for non-agent disposals), pass consumed lot ids, stop writing the breach on refusal (dated attempt marker cleared on release), set the breach on a true unauthorized sale. Persist `collateral_lien:<id> = {loanId, amount}` with legacy read; pay that loan on release; add `loanId` to the release alias. Require a real `storageStructureId` and positive stored quantity before a receipt; add `receiptedLots` to `get_lender_status`.
- **Acceptance:** a pledged unreleased lot is refused at every named outlet with `SALE_REQUIRES_LIEN_RELEASE` and unchanged cash/inventory; blocked sales leave the covenant clean; term-loan collateral cannot be released until that loan is paid; an unstored lot is refused a receipt.

### WP-F02 Debt identity, ledger sync and aggregate caps (P0/P1)
- **Problem:** Futures ids use `positions.length`, the manual co-op call writes a different guard key than the engine, and overdue co-op debt is keyed by the current year (stranding records); the emergency micro row publishes `annualInterestBps: 0`, `finance.debtCents` is not synced by emergency issue/accrual, and defaulted co-op debt lives outside NAV/liabilities; the micro cap is per draw (concurrent loans unlimited) and the credit product cap is per pending disbursement (repeat loans bypass aggregate exposure).
- **Evidence:** `futures-position#FUT-04`, `coop-capital-call#COOP-06`..`#COOP-08`, `emergency-microloan#EM-05`..`#EM-07`, `government-direct-credit#GOV-07`.
- **Files:** `tools/registry/markets.ts#buy_futures` (~1202), `tools/registry/finance.ts#schedule_coop_capital_call`, `#pay_coop_call`, `coop-system.ts#scheduleEngineCoopCapitalCall`, `#settleOverdueCoopCalls`, `#applyCoopCallDefault`, `state/invariants.ts#assertUniqueIds`, `finance.ts#requestEmergencyMicro`, `#issueTermLoan`, `#accrueEmergencyMicroInterest`, `#borrowOperatingLine`, `lender.ts#covenantInputsFromState`, `finance-credit.ts#request_credit`.
- **Change:** Allocate ids from a monotonic authority, share the engine's `coop_call_scheduled:<dueYear>` key, key defaults by due year/call id and settle all outstanding keys; publish the true period/annual rate and make readers use it; sync `debtCents` from ledger liabilities; post defaulted calls as a payable; track aggregate outstanding principal per product and refuse/cap headroom.
- **Acceptance:** same-day open/close/open keeps unique ids and every position closes with a fee; a year-N default is payable in N+1; draw/accrual raise the published rate and `debtCents`, repayment lowers them; a second micro draw at the cap is refused; a new credit request at the product cap is refused or zero-capped.

### WP-F03 Credit product terms and guarantee pricing (P0)
- **Problem:** `request_credit` schedules `amountCents + guaranteedCents` as principal, so a 90% guarantee disburses 1.9x the request as cash and debt; `creditProductAvailable` is a parallel authority beside `creditDecision`; the lender-status what-if exposes a caller `baseRateBps` outside `hypothetical`.
- **Evidence:** `government-direct-credit#GOV-06`, `#GOV-08`, `collateral-lien#LIEN-09`.
- **Files:** `finance-credit.ts#request_credit` (~310-334, 415-431, 538), `finance.ts#settleDueCreditDisbursements`, `credit.ts` (`creditProductAvailable`, `creditDecision`), `tools/registry/finance.ts#get_lender_status`, `calibrated-finance.ts#CALIBRATED_LENDERS`.
- **Change:** Schedule only the product-capped `amountCents`; report guarantee share, fee and discounted rate as terms; delete the parallel availability authority and derive disclosure from `creditDecision`; nest what-if pricing under `hypothetical`.
- **Acceptance:** a 10,000,000¢ request disburses exactly 10,000,000¢ with the guarantee fee on the guaranteed portion and the discounted rate; an above-cap request caps at the product cap; without `whatIf` no caller pricing appears as a term.

### WP-F04 Insurance policy settlement (P1)
- **Problem:** Indemnity averages actual yield over all planted acres (insured and not) and prices with a static catalog RMA price; the acre denominator can double-count partially harvested fields and multi-pass crops.
- **Evidence:** `insurance-adjuster#INS-01`, `#INS-04`, `crop-insurance-policy#CI-1`, `#CI-2`.
- **Files:** `insurance-engine.ts#indemnityCentsFromPolicy`, `#indemnityCents`, `#rmaHarvestPriceCentsPerBu`, `market-system.ts#marketPrice`.
- **Change:** Measure production on the insured unit only; attribute harvested bushels to planted acres once (or cap the denominator at the greater of logged and stand acres); read the persisted harvest-price average with the catalog as documented fallback; distinguish never-planted from planted-and-lost with an appealable denial.
- **Acceptance:** 100 insured + 100 failed uninsured acres pays the insured shortfall; a second harvest entry on the same field does not raise indemnity; a higher live price raises indemnity on the same shortfall and caller prices are ignored.

### WP-F05 Forward contracts: roll pricing, default cascade and delivered quantity (P1)
- **Problem:** Rolling a forward re-prices at today's spot, overwriting a paid min-price floor and resetting basis; the buyer-default marker is read and cleared but never written, so haircut/blacklist/collection/standing never run and appeal can never apply to a listed buyer - and the appeal computes a seeded draw then always grants; settlement overwrites the summed paid `deliveredQuantity` with a gross-like figure.
- **Evidence:** `forward-marketing-contract#FWD-05`, `#FWD-06`, `#FWD-08`, `#FWD-09`.
- **Files:** `advanced-systems.ts#rollForwardContractTool` (~1334-1428), `marketing-contracts.ts#settleDueForwardContracts` (~855, 1308-1310, 1474-1484), `market-channels.ts#appeal_contract_default` (~287, 330-350), `reputation.ts#recordDefaultReputation`.
- **Change:** Price the roll from the delivery-day term structure, preserve variant economics (never lower a min floor, keep HTA locked, basis = spot + basis) and report old/new quotes; derive the default marker from an unpaid receivable past its due day, file notices and standing; use the seeded draw against a published probability or document the deterministic grant; keep `deliveredQuantity` summed and capped at gross.
- **Acceptance:** a min-price roll keeps at least the original floor and charges the fee; no free floor increase when spot rises; two rolls at one instant differ only by fees; an unpaid contract gets marker, haircut, blacklist, notice and standing; a wet lot records `deliveredBu <= grossBu` and `gross - shrink == delivered`.

### WP-F06 Futures and options: identity, NAV, exercise and margin lifecycle (P1)
- **Problem:** Option marks are absent from NAV and the only exit pays intrinsic for a moneyness-only "rational holder", destroying time value; the margin-call deadline is never cleared after recovery (premature liquidation on the next dip), the floor applies the meat processor's standing to futures margin, no broker default is recorded on a shortfall, and legacy ornamental expiry strands margin; the observation slice recomputes the floor from entry price and points an open position at `buy_futures`.
- **Evidence:** `option-position#OP-1`..`#OP-3`, `futures-position#FUT-05`..`#FUT-10`.
- **Files:** `market-system.ts#markOptionsToMarket`, `#enforceFuturesMaintenance`, `#futuresMaintenanceFloorCents`, `#settleExpiredFutures`, `#markFuturesToMarket`, `options.ts#optionMarkValueCents`, `#shouldExerciseOption`, `#optionInTheMoney`, `#settleOptionPosition`, `scoring.ts#collectRawSums`, `NAV_BUCKET_PRODUCERS`, `reputation.ts#COUNTERPARTY`, `markets.ts#FuturesPosition`, `observe-views.ts` (~980-999).
- **Change:** Add a signed `optionPositions` NAV bucket with a forced-basis haircut; add `close_option` at the mark; refuse/warn early exercise when mark > intrinsic; tighten the rational-holder check; clear the margin deadline on recovery; use an absolute ordinal; add a `broker` counterparty and record defaults; post a one-keyed margin release on expiry; call the shared floor helper in the slice and choose a real enabling tool.
- **Acceptance:** a long option with positive mark raises NAV by the mark and closing credits it; after settlement no bucket remains; early exercise with time value is refused/warned; a recovered position gets a fresh call; a 50,000¢ shortfall drops broker standing persistently; a legacy position zeroes margin and credits cash once.

### WP-F07 Loan lifecycle: term loan, operating line and micro row (P1)
- **Problem:** The term loan is a balloon with no schedule (paid at maturity), a default is a permanent quarantine with no cure or payoff-by-id, and status omits the payoff; the operating-line status prices an unrelated product, Night's cover draw uses the tier cap instead of the persisted package limit, no rollover deadline alert precedes day 275, and a zero payment reports OK.
- **Evidence:** `term-loan#TL-1`..`#TL-3`, `operating-line#OL-1`..`#OL-4`.
- **Files:** `state/types.ts#TermLoanState`, `finance.ts#accrueTermLoanInterest`, `#serviceDueTermLoans`, `tools/registry/finance.ts#refinance_loan`, `#get_credit_status`, `#borrow_operating_line`, `#repay_operating_line`, `finance/lending-night.ts#interestAccrualNight`, `finance.ts#borrowOperatingLine`, `#repayOperatingLine`, `lender.ts#OPERATING_LINE_DUE_DAY`, `#rolloverOperatingLine`.
- **Change:** Persist an amortisation schedule and settle installments (or correct the description), add `repay_term_loan` or allow refinance after arrears and clear quarantine on full payment, publish `payoffQuoteCents`; share one rate helper between status and Night; pass the resolved package limit; emit a rollover deadline observation; return `NO_PAYMENT_APPLIED` on a no-op.
- **Acceptance:** a 12-month loan posts 12 installments to zero; a defaulted loan repaid in full clears the marker; status rate equals Night accrual after a covenant step-up; Night draws only to the package limit; a day-270 observation lists the rollover with `file_lender_package`.

### WP-F08 Loan collateral and covenant state (P1) - see also WP-F01
- **Problem:** Pledged receipted grain is double-counted in the draw ceiling; release is not bound to the secured debt; covenant markers are permanent; the draw path never re-checks open breaches; a refused rollover freezes the line with no restoring writer; standing bands barely differentiate terms.
- **Evidence:** `farm-lender#LENDER-01`..`#LENDER-06`.
- **Files:** `lender.ts#eligibleCollateralFromState`, `#checkLenderCovenants`, `#rolloverOperatingLine`, `#LENDER_BAND_TERMS`, `#lenderStandingBand`, `credit.ts#withCovenantMarker`, `#pledgedCollateralHeadroomCents`, `finance-credit.ts`, `finance.ts#borrow_operating_line`.
- **Change:** One combined collateral base; persist pledge→loan and refuse release while bound; year-scope or clear markers; refuse draws on open breaches (or consent+waiver); restore the line on repayment/complete package; map band `D` to RESTRICTED.
- **Acceptance:** a pledge against a term loan returns `PAYOFF_REQUIRED`; a year-1 unconsented draw no longer breaches in year 2; a repaid frozen line draws again.

### WP-F09 Flower enterprise budget provenance (P1)
- **Problem:** The cost stack omits seed/plug, fertility and cutter hire; partial settlement culls asymmetrically with no posted cull loss; revenue is memo-matched and the whole cooler pool is charged to every year; the demand cap is bypassed at other outlets.
- **Evidence:** `flower-enterprise-budget#FBE-07`, `#FBE-08`, `#FBE-10`, `#FBE-11`.
- **Files:** `flower-enterprise.ts#flowerEnterpriseBudget`, `#salePostings`, `#coolerPostings`, `#flowerCoolerAllocation`, `#settleFloristDemand`, `#floristDemandCapBunches`, `#flowerDemandHeadroom`, `catalog/economics.ts#seedCostCentsPerAcre`, `#nitrogenCostCentsPerAcre`, `equipment-acquisition.ts#leaseMachineCostCents`, `tools/registry/market-channels.ts#sellDirect`.
- **Change:** Add provenance lines from attributable postings (catalog estimates as explicit fallback), cull deterministically with a posted write-down, tag sales with structured ids, year-scope cooler operating cost and depreciate capital separately, route every flower sale through one demand-consumption helper.
- **Acceptance:** a seeded/fertilized flower year reports both lines with posting ids and margin reduced by exactly those cents; a 10-bunch sale from 100 leaves 90 booked or all culled with an equal posted loss; selling the demand cap blocks the next bunch at any outlet.

### WP-F10 Caller-supplied finance inputs and parallel authorities (P2)
- **Problem:** Buyer capacity is caller-supplied and optional at contract signing; `creditProductAvailable` duplicates `creditDecision`; the what-if base rate is caller-influenced at the top level.
- **Evidence:** `forward-marketing-contract#FWD-07`, `government-direct-credit#GOV-08`, `collateral-lien#LIEN-09`.
- **Files:** `tools/registry/markets.ts#sign_marketing_contract` (~577, 595-597), `marketing-contracts.ts#signForwardContract`, `finance-credit.ts#request_credit`.
- **Change:** Derive capacity from the catalog channel or a persisted buyer record and ignore caller caps; derive availability from `creditDecision`.
- **Acceptance:** a quantity above the catalog cap is refused even with a huge caller cap; the availability reason always equals the decision reason.

### WP-F11 Finance readout/field-contract convergence (P2)
- **Problem:** `EligibleCollateral` declares four ineligibility fields that no producer populates; `marginFloorCents` is persisted outside the type and never read; the observation floor disagrees with settlement; the flower budget's cooler capital is not year-scoped.
- **Evidence:** `warehouse-receipt#WR-09`, `futures-position#FUT-05`, `#FUT-09`, `#FUT-10`, `flower-enterprise-budget#FBE-11`.
- **Files:** `lender.ts#EligibleCollateral`, `#eligibleCollateralFromState`, `observe-views.ts` (~980-999), `market-system.ts#markFuturesToMarket`, `markets.ts#FuturesPosition`.
- **Change:** Populate the ineligibility breakdown from the same state pass or remove the fields; declare and invariant the persisted floor or stop writing it; call the shared floor helper in the slice; fix the enabling tool.
- **Acceptance:** a refused grain lot appears under `failedQualityGrainCents` and never in the eligible sum; the slice risk equals `get_futures_positions` under low standing and a high mark; no open-position row reports `buy_futures`.

### WP-F12 Ecosystem market integrity (P1)
- **Problem:** Stacking is keyed to the clock year rather than the verified acre-year and enrollment has no guard, so the same acre-year pays twice once the run enters year 1; cancelled/expired/rejected records can be re-verified and settled; measurement uncertainty is caller-declared and defaults to zero; remote-sensing programs issue credits without imagery; habitat evidence can back both a certification and biodiversity credits; contract years are fixed at 1 while permanence is reported from the catalog; NAV and settlement differ between manual and Night paths.
- **Evidence:** `eco-biodiversity#EB-01`..`#EB-07`, `#EB-10`, `eco-carbon-cover#EC-01`..`#EC-09`, `eco-water-quality#EW-01`..`#EW-04`, `#EW-10`.
- **Files:** `ecosystem-markets.ts#ecosystemStackingConflict` (288-299), `#verifyEcosystemCreditsForYear` (422-494), `#verifyEcosystemCreditsFromState` (501-579), `#ecosystemNavCents` (773-782), `advanced-systems.ts#enroll_ecosystem_market` (1917-2047), `registry/programs.ts` (1552-1623), `programs.ts#programStackingAllowed` (108-115), `registry/imagery.ts` (26-55), `certifications.ts#certificationHabitatWorkRecorded` (342-376).
- **Change:** Key conflicts on `[yearIndex, yearIndex+1)` and route both enrollment tools through one guard (`ALREADY_ENROLLED`/`PROGRAM_CONFLICT`/duplicate id); require `record.status ∈ {enrolled,pending}` for verification; derive uncertainty from evidence or a published default; reject remote-sensing verification without fresh imagery (or document the haircut); define certification/biodiversity exclusivity; keep permanence for clawback while disclosing the settlement term; value NAV gross and net pending clawback; stamp settled year/day in the manual path and expire one-season options at the season boundary.
- **Acceptance:** a second same-field enrollment is refused with no fee; two records enrolled in one year cannot both verify in a later year; a cancelled record returns `NOT_ACTIVE` with zero credits; passing uncertainty 0 cannot raise credits; NAV equals settlement value minus pending clawback; a one-season record started day 1 settles day 365.

### WP-F13 Conservation compliance and CRP lifecycle (P1)
- **Problem:** Planting anything on a CRP parcel records a permanent `crp_planting` violation (even `cover_mix`, which the breach check treats as conforming), and compliance checks it regardless of year, disqualifying ARC/PLC, Night payments and EQIP; EQIP's gate considers only that violation; CRP stacking conflicts are farm-wide though CRP is parcel-scoped; reported enrollment effects are never applied; term/expiry/contract id are not persisted and unenroll is free.
- **Evidence:** `crp#CR-01`..`#CR-07`, `#CR-09`, `eqip-cost-share#EQ-06`.
- **Files:** `registry-work-order-planting.ts` (847-856), `compliance.ts#recordViolation` (1066-1100), `programs.ts#fsaEligibilityForState` (1055-1058), `#programStackingConflict` (78-105), `#crpEnrollmentEffects` (728-758), `registry/programs.ts` (990-994, 1248-1288, 1468-1478), `transfers-night.ts` (338-381, 423-472), `leases.ts#enroll_crp` (2215-2274), `#unenroll_crp` (2277-2330).
- **Change:** Record the violation only for non-conforming crops (reuse `CRP_CONFORMING_COVER_CROPS`); scope compliance to the current crop year or clear on settlement; feed all conservation violations (or a defined subset) into EQIP; scope conflicts to the parcel/base-acre crop; apply the effects or label them unapplied; persist the CRP contract and recover on early termination; set the sweep marker only when a parcel was considered.
- **Acceptance:** `cover_mix` on CRP leaves ARC eligibility unchanged while corn on CRP still fines and unenrolls; an open spray-stop violation refuses EQIP; an ARC election on corn no longer blocks CRP on an unrelated parcel; the CRP readout shows a concrete term and year-1 unenroll returns an early-termination code.

### WP-F14 FSA payment authority (P1)
- **Problem:** The ARC benchmark price is caller-supplied and sets the guarantee and cap; the payment limit is applied per crop so three crops can post 3× the statutory cap; the document-closure marker is not year-scoped; remaining low issues include hard-coded election crops, a cash AGI proxy, a missing-price fallback that maximises payment and a replay notice.
- **Evidence:** `fsa-arc-plc#FA-01`, `#FA-02`, `#FA-04`, `#FA-05`, `#FA-07`, `#FA-09`, `#FA-13`.
- **Files:** `registry/finance-filings.ts` (243-245), `programs.ts#recordArcBenchmark` (1410-1467), `#validateArcBenchmarkAgainstState` (1368-1392), `#postFsaArcPlc` (1488-1717), `fsa.ts#fsaPaymentReadout` (112-181), `registry/programs.ts` (1166-1324, 1954-1966), `calibrated-finance.ts` (281-287).
- **Change:** Derive the benchmark price from the calibrated reference or reject outside a band and echo ignored args; track `fsa_paid_total:<year>` and pass the remaining limit into each helper with a notice; key the closure marker by year+program; gate elections on base acres; publish `agiSource`; withhold on a missing price; validate filed acres before mutation.
- **Acceptance:** reference price stores `benchmark == olympicAverageYield * reference`; after corn pays the cap, soybean and wheat pay zero with a notice; a year-1 payment without a fresh closure is withheld; oats base can elect ARC/PLC.

### WP-F15 EQIP preapproval and cost basis (P1)
- **Problem:** Preapproval carries no day and the tool never inspects completed work, so work→preapprove→claim bypasses the approval-before-practice gate; any practice string is accepted with no in-year expiry; the preferred cost basis has no writer so the basis is every expense from any completed field order (or a synthesized acres×3,800¢), and the duplicate guard is per field+practice so one expense total backs several claims.
- **Evidence:** `eqip-cost-share#EQ-02`, `#EQ-03`, `#EQ-07`.
- **Files:** `registry/programs.ts#apply_eqip_preapproval` (1402-1507), claim guard (897-909), practice validation (1432-1442), `#resolveEqipCostBasis` (401-437), `#eqipWorkOrderCostCents` (362-382), duplicate guard (292-307, 940-960).
- **Change:** Stamp the preapproval day and reject a claim when work predates it; validate practices against a catalog and stamp expiry; bind work-order costs to the preapproved practice, write the practice-cost marker from a real tool, make the fallback non-payable or small, and track consumed basis per field-year.
- **Acceptance:** preapproval day 10 then work day 20 pays while work day 20 then preapproval day 25 is rejected `PRACTICE_BEFORE_APPROVAL`; an unknown practice is rejected with the known list; a cover-crop order funds a cover-crop claim once and a planting order's expenses do not justify it.

### WP-F16 Disaster aid lifecycle (P1/P2)
- **Problem:** A second filing for the same event/year replaces the first, so `lossDay`, `filedDay`, `acres` and `documents` become caller-mutable and a later loss day launders the 30-day notice window (lateness is not checked at filing); recovery caps and dedupe keys include the field id or literal `farm`, so farm and field claims get separate caps and prior sums, and only settled insurance is offset; the 45-day payment lag is clamped to day 365; status hides active events until a complete filing exists; document ids are self-attested and requirements are kind-blind.
- **Evidence:** `feed-disaster-aid#FD-01`..`#FD-07`, `grazing-disaster-aid#GD-01`..`#GD-05`, `#GD-08`, `#GD-09`.
- **Files:** `disaster-aid.ts#recordAidFiling` (89-114), notice check (394-403), cap math (161-221, 475-499), `#disasterAidStatus` (255-322), `#FORAGE_DISASTER_EVENTS` (12-19), due day (525), `registry/logistics.ts#file_disaster_aid_documents` (2148-2246), `registry/disaster-aid.ts` (71-79, 250-314).
- **Change:** Filings are append-only (`ALREADY_FILED`) and enforce `claimNoticeMet` at filing with `DEADLINE_PASSED`; compute caps across all buckets and reserve pending insurance; roll the due day into the next year; list active events pre-filing with documents, deadline and enabling tool; bind document ids to state artifacts and make requirements kind-aware; use verified acres.
- **Acceptance:** re-filing returns `ALREADY_FILED` with the stored loss day unchanged; a day-45 report of a day-1 loss is rejected; a second claim is denied once the shared event cap is exhausted; a day-340 claim is due day 20 next year; an active drought with no filing appears with documents and deadline.

### WP-F17 Program readouts and authority helpers (P2)
- **Problem:** Read tools show only post-enrollment state, so catalog terms, base acres, eligibility, deadlines and expected payments are invisible before acting, and hints point at readouts or completed actions; allocation/service-factor/rate/pool/fund-key authorities are duplicated with no callers.
- **Evidence:** `eco-biodiversity#EB-06`, `eco-carbon-cover#EC-05`, `crp#CR-05`, `fsa-arc-plc#FA-06`, `#FA-11`, `eqip-cost-share#EQ-04`, `feed-disaster-aid#FD-07`, `grazing-disaster-aid#GD-09`.
- **Files:** `advanced-systems.ts#get_ecosystem_markets` (284-312), `observe.ts` (1308-1403), `observe-views.ts` (1252-1261), `observe-alerts.ts` (920-937), `programs.ts#allocateExtendedPrograms` (646-678), `registry/programs.ts` (94-119, 995-1019, 1275-1288), `infrastructure-service.ts#fieldInfrastructureServiceFactor` (227-270), `calibrated-finance.ts` (339-412).
- **Change:** Publish the ecosystem program catalog and all base-acre crops with eligibility and constants; show CRP eligible parcels, payment and `unenroll_crp`; point hints at real tools; route claims through `allocateExtendedPrograms` or delete it; consume or de-claim the service factor; use one source per rate/pool and one fund-key helper.
- **Acceptance:** a fresh farm lists base acres, eligibility and constants; `get_ecosystem_markets` lists each program before enrollment; after an ARC election without a benchmark the observation names `record_arc_benchmark`; a calibration change moves both cap and report.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Collateral & credit | WP-F01, WP-F02, WP-F03 | One lender/credit context; P0s first |
| B - Loan lifecycle | WP-F07, WP-F08 | Shared finance/lender files |
| C - Insurance & flower budget | WP-F04, WP-F09 | Policy settlement + enterprise accounting |
| D - Contracts & derivatives | WP-F05, WP-F06 | Forward/futures/options |
| E - Ecosystem & conservation programs | WP-F12, WP-F13 | Shared program/ecosystem files |
| F - FSA/EQIP/disaster | WP-F14, WP-F15, WP-F16 | Shared programs/disaster files |
| G - Readouts & caller inputs | WP-F10, WP-F11, WP-F17 | Low severity |

## 6. Coordination and deferral notes

- Shared files with plan 05: `lender.ts`, `credit.ts`, `insurance-engine.ts`, `finance-credit.ts`. Check for in-progress claims and `git status`; defer contended WPs to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/01` frames the backlog side; link it.
- Owner decisions: term loan amortise vs balloon; appeal deterministic vs stochastic; `EligibleCollateral` populate vs remove; alias symmetry; cooler cost basis; insurance catalog vs live price; conservation violation gating policy.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
