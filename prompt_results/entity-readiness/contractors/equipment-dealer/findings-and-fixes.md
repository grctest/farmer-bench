# Findings and fixes - `equipment_dealer`

Fixed evidence parameters for every finding below: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState` (default home-place farm), horizon 365 days / 1,460 ticks. No runtime probe was authorized, so every finding is **source-verified** (or **committed-artifact** where a committed test pins it) and no finding claims runtime behavior. `bun test` and the check chain were not run.

Severity counts: **Critical 0 · High 1 · Medium 6 · Low 9**.

Prior IDs preserved: `EQD-01` is the pre-existing Medium ("the dealer quote is advice-driven and is not the purchase charge authority") and is kept with its original scope. The `ED-01`..`ED-14` readiness fixes are covered by the committed `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts`; they are treated as prior findings, not re-reported, and the test was not run.

---

## EQD-01 - Medium - `equipmentDealerQuote` is a parallel readout, not the charge authority

**Evidence.** `src/farmbench/engine/quote.ts#equipmentDealerQuote` computes `newPriceCents`, `usedPriceCents`, `repairQuoteCents`, `relistFeeCents` and `financing`. In practice:

- `src/farmbench/tools/registry/machinery.ts#buy_machine` prices the purchase from the catalog itself - `costCents = (used ? usedPrice : equipment.purchase_price_cents) + optionsAdjust.priceCents` (around lines 890-892) - and calls the quote only to merge `ignoredArgs` (907-915) and echo `dealerQuote` (1305). Its `newOrUsed` is a seeded draw independent of the caller's `used` flag, and its `repairQuoteCents` is priced from caller `conditionGainApplied`/`express` yet never settled.
- `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` charges `src/farmbench/engine/machinery.ts#machineRepairQuote` (309-320), not `equipmentDealerQuote`.
- `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` falls back to `AUCTION_RELIST_COST_CENTS` (237-240) rather than settling `dealerQuote.relistFeeCents`.
- Dealer financing is priced by `src/farmbench/tools/registry/machinery.ts#dealerFinancingTerms` (354-399), not by `quote.ts`.

**Fix.** Make `equipmentDealerQuote` the single priced input of each dealer charge: `buy_machine` takes new/used price and financing from the quote (passing the real `used` flag), `repair_machine` prices its dealer-labour leg from `repairQuoteCents`, and the failed-sale fee settles `relistFeeCents`. If the quote is meant to stay read-only, delete its duplicated pricing fields and label it a preview so no caller can mistake it for the authority.

**Positive regression.** For one fixed state/seed, `equipmentDealerQuote(state, catalog, { equipmentId, used: true }).usedPriceCents` equals `buy_machine`'s returned `purchasePriceCents` and the persisted `purchaseCostCents`; `financing.rateBps` equals the persisted loan's `annualInterestBps` at neutral standing.

**Negative regression.** Forged `priceCents`/`rateBps` still appear in `ignoredArgs` and change no price (the committed `tests/dealer-quote.test.ts` assertion).

---

## EQD-02 - High - Machinery NAV basis is path-dependent: new units carry cost, used units carry the appraisal mark

**Evidence.** In `src/farmbench/tools/registry/machinery.ts#buy_machine` (around 1162-1196), `fullConditionBasisCents = used ? equipment.purchase_price_cents : costCents`, and `resaleValueCents` is `costCents` for a new unit but `src/farmbench/engine/machinery.ts#realisticResaleValueCents` for a used one. That helper (machinery.ts 580-595) applies `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122-137): wear `min(0.6, hours/5000)`, aging `min(0.4, ageYears*0.05)` and a 25% haircut. `src/farmbench/engine/scoring.ts#computeNav`/`collectRawSums` sums `machine.resaleValueCents` (780-783), and `src/farmbench/engine/machinery.ts#applyMachineWear` re-bases through `withRecomputedResale` on the very first wear tick (265-295).

Source arithmetic for `row_crop_tractor_150` (new 7,000,000c, used 3,675,000c = 52.5%):

- used purchase: appraisal `7,000,000 x 0.58 = 4,060,000`; wear `2000/5000 = 0.4`; aging `2 x 0.05 = 0.1`; `4,060,000 x (1 - 0.5) x 0.75 = 1,522,500c` - an immediate `-2,152,500c` (-58.6%) NAV loss;
- new purchase: booked at 7,000,000c, then the first wear tick drops it to roughly `7,000,000 x (1 - wear) x 0.75 ≈ 5,250,000c` (-25%).

**Fix.** Choose one machinery NAV basis in `src/farmbench/engine/machinery.ts`/`scoring.ts`: either carry acquisitions at `purchaseCostCents` and recognize the appraisal loss only at sale/forced liquidation, or mark both new and used at `realisticResaleValueCents` at acquisition (and in the used path derive `fullConditionValueCents` from a basis that does not re-depreciate an already-depreciated used price). A single `machineNavBasisCents` helper should be read by both `buy_machine` and `computeNav`.

**Positive regression.** Buying one new and one used unit of the same model produces NAV deltas that agree with each unit's price on the chosen basis (±1c), and the first wear tick does not drop a new machine by ~25%.

**Negative regression.** Forced-liquidation NAV still applies `FORCED_LIQUIDATION_HAIRCUTS`, and a used machine auctioned the same day never realizes more than its appraisal.

---

## EQD-03 - Medium - Dealer financing has two different caps, and all term loans consume the equipment cap

**Evidence.** `buy_machine` uses `limitCents = Math.min(loanProduct.max_cents, creditProductCapCents('dealer_financing'))` (`src/farmbench/tools/registry/machinery.ts` 1089-1092). The catalog `equipment_loan` row is `max_cents: 20000000` (`src/farmbench/catalog/data/finance/finance.json`), while `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_CAPS_CENTS.dealer_financing` is `100000000`. `src/farmbench/tools/registry/finance-credit.ts#request_credit` applies only `creditProductCapCents` (275-276). `combine_class9` costs 24,000,000c, so a financed buy is `LOAN_LIMIT_EXCEEDED` (pinned by the committed ED-05 negative test) while `request_credit('dealer_financing')` can approve the same amount. In addition, `outstandingTermLoans` sums **every** term loan (1093-1096), so an unrelated government loan shrinks dealer headroom.

**Fix.** One cap authority shared by both entry points, and exposure computed only from loans drawn on that product (ids `equipment-loan-*` / `CREDIT-dealer_financing-*`) rather than all `termLoans`.

**Positive regression.** A 24,000,000c `combine_class9` financed purchase succeeds up to the shared published cap on both entry points and both report the same remaining headroom.

**Negative regression.** A request above the shared cap is still refused with unchanged state and a specific code.

---

## EQD-04 - Medium - Quoted dealer-financing rate differs from the persisted loan rate

**Evidence.** `src/farmbench/tools/registry/machinery.ts#dealerFinancingTerms` returns `creditRateBps('dealer_financing', rating, DEFAULT_PRIME_PCT)` (395) and `buy_machine` reports it as `financing.rateBps` (1135-1144). `src/farmbench/engine/finance.ts#issueTermLoan` multiplies the rate by `lenderStandingTermFactor` before persisting (458-467); that factor is `2 - reputationTermsMultiplier(score)` (`src/farmbench/engine/credit.ts` 902-905) - 0.93 at lender standing 85, 1.07 at 15. `src/farmbench/engine/quote.ts#equipmentDealerQuote` (108-116) also quotes the unadjusted rate.

**Fix.** Resolve effective terms once: pass the standing factor into `dealerFinancingTerms` (or return the effective loan from `issueTermLoan`) and publish the persisted `annualInterestBps` in the tool result and quote.

**Positive regression.** With lender standing 85, reported `financing.rateBps` equals the persisted loan's `annualInterestBps`, and the interest accrued that night uses it.

**Negative regression.** At neutral standing 50 the rate stays exactly `800 bps + rating spread` and no discount appears.

---

## EQD-05 - Medium - The calibration kit is redundant at purchase and inert (but charged) through `configure_machine`

**Evidence.** `buy_machine` stamps `kitCalibrationDays(...) ?? deliveredCalibrationDays(...)` (`src/farmbench/tools/registry/machinery.ts` 1238-1248), so every purchased machine with a plant/spray/harvest capability is stamped calibrated even when the 35,000c `calibration_kit` (`MACHINE_FACTORY_OPTIONS`, machinery.ts 1263-1267) is not bought. Conversely `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` accepts `calibration_kit` through `resolveFactoryOptions`, charges `factoryOptionsAdjustments` (397-476, 691-712) and stamps `installedOptions`, but never writes `calibrationDays`; the real post-purchase path is `src/farmbench/tools/registry/machinery-logistics.ts#calibrate_equipment` (109-314).

**Fix.** At purchase, stamp calibration only when the kit is bought (drop the unconditional `deliveredCalibrationDays` fallback) or publish the kit's marginal effect explicitly. In `configure_machine`, either refuse `calibration_kit` with `enablingTool: calibrate_equipment` or stamp through the same `deliveredCalibrationDays` helper.

**Positive regression.** A sprayer bought without the kit has no `calibrationDays['sprayer']` (overdue on day 1); with the kit it is stamped day 1; configuring the kit either stamps the same day or refuses with a redirect - it never charges silently.

**Negative regression.** Non-calibration options still move price/weight, and unknown option ids still fail closed.

---

## EQD-06 - Medium - `cancel_machine_order` fails opaquely after a partial loan repayment

**Evidence.** `src/farmbench/tools/registry/machinery.ts#cancel_machine_order` (1317-1455) sets `principal = machine.purchaseCostCents ?? 0`, `accruedInterest = loan ? max(0, loan.balanceCents - principal) : 0`, posts a `term_loan` debit of `principal`, and removes the loan record. `src/farmbench/engine/finance.ts#repayTermLoan` (854-952) allows partial repayment and lowers `balanceCents`. After repaying `R`, the ledger holds `P - R` but the cancel debits `P`; `src/farmbench/engine/state/invariants.ts#assertLedger` (1262-1270) requires ledger `term_loan` to equal the loan balances, so the dispatcher rejects the result as `VALIDATION_ERROR`/`INVARIANT_VIOLATION` with no state committed. Post-purchase option/repair debits on the same machine are also left stranded in the `equipment` account.

**Fix.** In `cancel_machine_order`, derive the loan leg from `loan.balanceCents` and interest from `loan.principalCents ?? loan.balanceCents`; settle `machine.purchaseCostCents - loan.balanceCents` as a cash refund; and reverse or explicitly refuse post-purchase capital debits with a specific code.

**Positive regression.** Buy financed, `repay_loan` half, then cancel: the tool succeeds, the loan record is gone, ledger `term_loan` is 0 and cash is whole relative to the post-repayment position.

**Negative regression.** An untouched financed order still cancels exactly as the committed ED-06 test pins (cash back to opening, zero `term_loan`).

---

## EQD-07 - Medium - The dealer recommendation has no farm context and no economic effect

**Evidence.** `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` receives only `sourceId`, `bias`, `accuracy`, `fidelity`, `machines` and `seed`; it sorts stock by `purchase_price_cents` descending and picks `floor((1-quality)*n/2)` (62-75), so a perfect dealer (accuracy 1, bias 0) still names the most expensive catalog machine and nothing about fields, crops, owned fleet or cash participates. `buy_machine` (`src/farmbench/tools/registry/machinery.ts` 999-1045) validates `recommendationId` against `equipmentId`/`newOrUsed`, but a matching recommendation changes no price, approval, lead time or eligibility, and omitting it is always allowed.

**Fix.** Pass farm context (planted crops and their equipment scope, owned fleet capabilities, cash/credit) into `dealerEquipmentRecommendation` and rank fit before the seeded bias draw; give a matching recommendation one real, published dealer effect (for example a stated queue priority or a catalog-backed incentive), or declare it advisory-only in the schema.

**Positive regression.** A farm with no sprayer and a sprayer-scoped crop receives a sprayer recommendation, and passing that `recommendationId` changes a disclosed purchase term.

**Negative regression.** A mismatched recommendation is still `VALIDATION_ERROR` with unchanged state, and a low-accuracy/high-bias read still has lower confidence than a high-quality one.

---

## EQD-08 - Low - Equipment-topic observation is grounded on an unrelated machine and labelled non-decision-usable

**Evidence.** `src/farmbench/tools/registry/info-advice.ts` 536-537: `truth = (catalogMachines[0]?.purchase_price_cents ?? 0) / 100`, while `recommendation.equipmentId` may be any other catalog machine. The same result returns `decisionUsable: false` and `advisoryOnly: true` (744-745) even though `buy_machine` consumes the recommendation within its 3-day freshness window.

**Fix.** Ground the equipment observation on the recommended machine's price (or a recommendation-specific value) and mark the recommendation sub-read decision-usable within its freshness window.

**Positive regression.** For a fixed seed, `observation.value` equals the recommended machine's catalog price / 100.

**Negative regression.** Price-topic reads keep their market truth and band.

---

## EQD-09 - Low - Recommendation quality double-counts the source's accuracy and bias

**Evidence.** `get_advice` builds fidelity including `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` - `(accuracy - bias) x 0.9` (490-498) - and `dealerEquipmentRecommendation` then multiplies by `accuracy` and `(1 - bias)` again (`src/farmbench/engine/equipment-advice.ts` 47-53).

**Fix.** Pass a fidelity that excludes source quality (sensors/subscriptions/knowledge flags only), or drop `accuracy`/`bias` from the recommendation's quality formula.

**Positive regression.** Quality equals `accuracy x fidelity x (1 - bias)` exactly once; for the published dealer it is `0.65 x fidelity x 0.8`.

**Negative regression.** Lower accuracy still yields lower confidence (the committed ED-02 low-vs-high assertion).

---

## EQD-10 - Low - Free sources are reported as subscription-covered/waived

**Evidence.** `src/farmbench/tools/registry/info-advice.ts` 371-377 sets `coveredBySubscription: advisedVisitCostCents(...) === 0`, and 738 sets `subscriptionWaiver: visitCostCents === 0`. `src/farmbench/engine/info-subscriptions.ts#advisedVisitCostCents` (176-186) returns 0 when covered **or** when the published price is already 0, so the 0c dealer reports both flags with no subscription.

**Fix.** Derive coverage from `activeSubscriptions(...).some(s => s.coveredSourceIds.includes(source.id))` and report a waiver only when the published price was positive.

**Positive regression.** The dealer with no subscription reports `coveredBySubscription: false` and `subscriptionWaiver: false`; with `advisory_desk` both are true.

**Negative regression.** `market_news` still waives `market_analyst`'s 50,000c fee.

---

## EQD-11 - Low - The `buy_machine` idempotency replay branch is unreachable in normal play

**Evidence.** `src/farmbench/tools/registry/machinery.ts#equipmentOrderKey` (254-269) embeds the freshly allocated `machineId` from `src/farmbench/core/ids.ts#nextMachineId` (251-268), so a repeat after a committed purchase gets a new key and never matches the replay marker checked at 924-957. The committed ED-08 test has to rewrite the marker by hand to exercise the branch (`tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` 255-292). The operative duplicate guard is `duplicateEquipmentAcquisition` (machinery.ts 963-969).

**Fix.** Key the order marker on intent only (year, day, `equipmentId`, used, financed, sorted option ids) and resolve the produced machine separately; or remove the `idempotentReplay` claim from the tool description.

**Positive regression.** A second identical call on the same day returns `idempotentReplay: true` with the first machine and unchanged cash.

**Negative regression.** A different option set, or a purchase after the first machine was sold, still creates a new machine.

---

## EQD-12 - Low - One-unit-per-catalog-model fleet cap is an undisclosed limit

**Evidence.** `src/farmbench/engine/equipment-acquisition.ts` is not the gate; `duplicateEquipmentAcquisition` in `src/farmbench/tools/registry/machinery.ts` (593-600) refuses any second unit of the same catalog `equipmentId` with `DUPLICATE_EQUIPMENT` (buy 963-969, lease 1759-1765). `get_machinery_status` publishes no such cap.

**Fix.** If multiple units are intended, allow them with unique machine ids; otherwise publish the cap as a fleet limit in the status schema with its enabling tool.

**Positive regression.** Two `grain_truck_25t` units can be owned and bound to different haul orders.

**Negative regression.** A same-intent duplicate order in one day still cannot double-charge.

---

## EQD-13 - Low - Failed-sale auction fee posts to `contractor_expense`

**Evidence.** `src/farmbench/tools/registry/machinery-auction.ts` 243-260 posts `contractor_expense` debit / `cash` credit for the 7,500c failed-sale fee. `contractor_expense` is the contractor-cost account (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` 95); `marketing` (115) is the auction/marketing expense class.

**Fix.** Post the fee to `marketing` (or register a dedicated `equipment_auction_expense` account in `CHART_OF_ACCOUNTS` and map it into every report view).

**Positive regression.** The 7,500c appears under `marketing` on a failed settlement and cash drops by exactly 7,500.

**Negative regression.** Relisting still posts nothing.

---

## EQD-14 - Low - Undelivered machines are accepted by repair, calibration, sale and auction

**Evidence.** `configure_machine` refuses undelivered machines (`src/farmbench/tools/registry/machinery-configure.ts` 116) and work binding refuses them (`src/farmbench/engine/scheduler/machine-capability.ts` 234), but `repair_machine` (`machinery-repair.ts` 92-496), `calibrate_equipment` (`machinery-logistics.ts` 118-312), `sell_machine` (`machinery.ts` 1466-1604) and the auction tools (`machinery-auction.ts`) never call `machineDelivered`.

**Fix.** Add one shared delivered gate with code `MACHINE_NOT_DELIVERED` (enabling tool `get_machinery_status`, or `cancel_machine_order` on disposal) before any cost or state write in those handlers.

**Positive regression.** Repairing, calibrating or selling an undelivered lead-time machine is refused with the code and no cash moves.

**Negative regression.** Delivered machines follow the existing paths unchanged.

---

## EQD-15 - Low - The dealer has no counterparty identity; standing is neutral only by omission

**Evidence.** `src/farmbench/engine/reputation.ts#COUNTERPARTY` has no dealer key, and `src/farmbench/engine/negotiation.ts#counterpartyKind('equipment_dealer')` falls through to `unknown` (32-67). No dealer path writes reputation, so dealer interactions are standing-neutral - but the identity is untyped rather than deliberately neutral, and any future standing-scaled dealer term would silently read the neutral default.

**Fix.** Add `dealer: 'equipment_dealer'` to `COUNTERPARTY` and a `dealer` case to `counterpartyKind`, or document and type the neutrality explicitly (a `standingNeutral` marker on the dealer source).

**Positive regression.** `counterpartyKind('equipment_dealer')` returns a dealer type and `getReputationScore` returns the seeded neutral 50 without mutation.

**Negative Regression.** Other counterparties keep their existing kinds and scores.

---

## EQD-16 - Low - Documentation drift on auction/relist fees

**Evidence.** `lat.md/tool-catalog.md` line 90 says "a failed reserve leaves cash untouched, and `relist_machine_auction` posts the 7,500-cent fee once as it reopens the listing". Current source posts the fee at the failed settlement (`src/farmbench/tools/registry/machinery-auction.ts` 234-290) and relisting is free (489-508), which matches `lat.md/machinery-labor.md` line 75 but not tool-catalog.

**Fix.** Update the tool-catalog sentence to the failed-settlement authority (documentation change only; `lat.md/` was not modified by this audit).

**Positive regression.** The doc states that the failed settlement posts the fee once and relisting is free.

**Negative regression.** No code change; `tests/dealer-quote.test.ts` still pins the current behavior.
