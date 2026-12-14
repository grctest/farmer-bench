# Digest C14 - contractors
Scope: 13 audits (info-advice sources, credit/insurance, consult specialists, verification/lab, contractor services). Severity totals: C0 H16 M41 L44 I0.
Audits digested: extension-bulletin, farm-lender, field-verification-inspector, food-safety-residue-lab, insurance-adjuster, lawyer, market-analyst, neighbour-coffee, nutritionist, paid-weather-service, tile-drainage-installer, union-representative, veterinarian

## Clusters
### K1. Per-day owner-hour counter is cumulative, turning the 16 h/day cap into a lifetime cap (H2; 2 findings across 2 audits)
- Root cause: `adviceOwnerHoursToday`/`chargeAdviceHours` never reset at the day seam, so the `NO_OPERATOR` guard trips permanently after 64 free reads; a second season starts exhausted.
- Modules/files: `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday`, `#chargeAdviceHours`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; reset of the other input `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick`.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-04` - Owner-hour counter never resets; `entity-readiness/contractors/neighbour-coffee#NC-04` - per-day owner-hour counter is cumulative.
- Fix sketch: scope the counter to the clock day (reset at Night or store `adviceHoursDay`) and assert the scope in `src/farmbench/engine/state/invariants-extra.ts#assertInfoNetworkState`.
- Acceptance: positive: 64 reads over 64 days all succeed; negative: 65 reads on one day -> the 65th returns `NO_OPERATOR`.
- Priority: P0 - the free-advice loop dies mid-season and is exhausted in year 2.

### K2. Published advice accuracy does not describe the realized read distribution (H2; 2 findings across 2 audits)
- Root cause: `adviceQualityMultiplier` maps fidelity noise into a positive-only envelope, so the sign always matches truth while `AdviceSource.accuracy` publishes 0.78 / 0.55; realized directional correctness is 100%.
- Modules/files: `src/farmbench/engine/info-network.ts#adviceObservation`, `#adviceQualityMultiplier`, `AdviceSource.accuracy` doc.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-05` - Realized directional correctness is 100%, not published 78%; `entity-readiness/contractors/neighbour-coffee#NC-07` - Realized directional correctness is 100%, not published 55%.
- Fix sketch: implement a seeded direction miss at rate `1 - accuracy`, or rename the field to a noise scale and publish the realized envelope; keep one authority in `info-network.ts`.
- Acceptance: positive: fixed seed, 1,000 draws, non-negative share ~= published accuracy per source; negative: all values stay inside the documented error band.
- Priority: P0 - the advice contract misstates reliability to the agent for every source.

### K3. Lender credit state is permanent, unrecoverable and not re-read at the draw (H1 M3 L2; 6 findings across 1 audit)
- Root cause: covenant markers are appended forever and draws never re-check open breaches; a refused rollover freezes `operatingLineCents` with no writer that restores it; standing bands price identically and the catalog doc is stale.
- Modules/files: `src/farmbench/engine/credit.ts#withCovenantMarker`; `src/farmbench/engine/lender.ts#checkLenderCovenants`, `#rolloverOperatingLine`, `#LENDER_BAND_TERMS`, `#lenderStandingBand`; `src/farmbench/tools/registry/finance.ts#borrow_operating_line`.
- Representative findings: `entity-readiness/contractors/farm-lender#LENDER-01` - Covenant markers permanent and not year-scoped; `entity-readiness/contractors/farm-lender#LENDER-04` - Refused rollover freezes the line with no recovery; `entity-readiness/contractors/farm-lender#LENDER-06` - Draw path does not re-check open breaches; `entity-readiness/contractors/farm-lender#LENDER-05` - Standing bands barely differentiate terms.
- Fix sketch: year-scope or clear markers, refuse draws on `openCovenantBreaches > 0` (or require consent plus waiver), restore the line on repayment or a complete package, map `D` to RESTRICTED, and add the missing credit invariants (LENDER-08).
- Acceptance: positive: a year-1 unconsented draw no longer breaches in year 2 and a repaid frozen line can draw again; negative: same-year unconsented draw still breaches and charges the waiver.
- Priority: P0 - a permanent breach blocks rollover and compounds exposure.

### K4. Pledged collateral is double-counted and lien release is not bound to the secured debt (H2; 2 findings across 1 audit)
- Root cause: receipted grain stays in the borrowing base while its pledge adds headroom on top, and `release_lien` accepts a payoff artifact that only measures the operating line, so term-loan collateral can be released for free.
- Modules/files: `src/farmbench/engine/lender.ts#eligibleCollateralFromState`; `src/farmbench/engine/credit.ts#pledgedCollateralHeadroomCents`; `src/farmbench/tools/registry/finance-credit.ts` (pledge, payoff, release); `src/farmbench/tools/registry/finance.ts#borrow_operating_line`.
- Representative findings: `entity-readiness/contractors/farm-lender#LENDER-02` - Pledged receipted grain double-counted in the draw ceiling; `entity-readiness/contractors/farm-lender#LENDER-03` - Lien release not bound to the secured debt.
- Fix sketch: exclude already-counted collateral or compute one combined base; persist the pledge-to-loan binding and reject release while any bound loan is outstanding.
- Acceptance: positive: a pledge against a term loan -> `PAYOFF_REQUIRED`; negative: a pledged non-base machine still adds 60% headroom.
- Priority: P0 - over-extension past the 60% advance rate and unsecured term debt.

### K5. Residue hold authority is incomplete: caller-cleared, undisposable and keyed only by lot (H2 M2 L1; 5 findings across 1 audit)
- Root cause: the honey block trusts a caller boolean, a residue-failed lot has no lawful disposal, `cancel_residue_test` has no pending state, results are persisted per lot not per test kind, and the apiary hold is colony-agnostic.
- Modules/files: `src/farmbench/tools/registry/food-safety-residue-lab.ts#clear_honey_residue`, `#cancelResidueTest`, `run_residue_test`; `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation`, `#lotConsumptionBlock`, `#disposeRefusedLot`, `#apiarySaleBlocked`.
- Representative findings: `entity-readiness/contractors/food-safety-residue-lab#LAB-01` - Honey residue block clears on caller-supplied `verified: true`; `entity-readiness/contractors/food-safety-residue-lab#LAB-03` - Failed residue lot has no lawful disposal path; `entity-readiness/contractors/food-safety-residue-lab#LAB-05` - Persisted screen is per lot, not per (lot, test kind); `entity-readiness/contractors/food-safety-residue-lab#LAB-04` - `cancel_residue_test` cannot cancel anything.
- Fix sketch: require a persisted negative re-sample, extend refused-lot disposal to residue failures, key results by `(lotId, testKind)`, model or remove cancellation, and scope apiary holds by colony lineage where known.
- Acceptance: positive: a persisted passing re-sample or disposal clears, and two test kinds produce two results/fees; negative: `verified:true` alone still refuses.
- Priority: P0 - food-safety hold can be bypassed and a failed lot is permanently unsaleable.

### K6. Indemnity is measured on diluted planted acres and a planted-then-lost crop is labeled fraud (H1 M1; 2 findings across 1 audit)
- Root cause: `actualBuPerAcre` averages harvested bushels over every planted acre (insured or not), and the Night settlement treats `plantedAcres <= 0` with an insured policy as "nothing planted", so a destroyed stand settles at zero with an `INSURANCE_FRAUD` notice.
- Modules/files: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`; `cropClaimReadiness`.
- Representative findings: `entity-readiness/contractors/insurance-adjuster#INS-01` - Indemnity averages actual yield over all planted acres; `entity-readiness/contractors/insurance-adjuster#INS-04` - Total loss with no stand is treated as "nothing planted".
- Fix sketch: measure production on the insured unit only, keep one indemnity authority, and distinguish never-planted from planted-and-lost using planting records (or record an appealable denial).
- Acceptance: positive: 100 insured + 100 failed uninsured acres pays the insured-acre shortfall and a cleared failed stand pays or gets an appealable denial; negative: all-insured acres agree with the old formula and never-planted still zeroes.
- Priority: P0 - economically exploitable over-payment plus a fraud mislabel with no appeal path.

### K7. Verification state cannot represent a real outcome or a real settlement year (H2 L4; 6 findings across 1 audit)
- Root cause: `calibration_check` has no calibration regime, `reworkComplete` has no writer so an ISSUE_FOUND blocks audit readiness forever, the clean-audit credit is once per run, rework hours are flat, standalone audits fabricate capacity, and no verification invariant exists.
- Modules/files: `src/farmbench/engine/verification.ts#calibrationKindForCheck`, `#verificationFieldsFor`, `#recordVerificationOutcome`, `#evaluateVerificationCheck`; `src/farmbench/tools/registry/scheduler.ts`; `src/farmbench/engine/state/invariants.ts`.
- Representative findings: `entity-readiness/contractors/field-verification-inspector#VER-01` - `calibration_check` can never detect an overdue calibration; `entity-readiness/contractors/field-verification-inspector#VER-02` - An ISSUE_FOUND can never be cleared in-year; `entity-readiness/contractors/field-verification-inspector#VER-04` - Clean-audit credit is once per run; `entity-readiness/contractors/field-verification-inspector#VER-05` - Rework hours are a flat 1.
- Fix sketch: give `calibration_check` a real regime, clear on a later PASS or a rework-complete action, compare the settlement year, scale rework by reason, name the synthetic resource, and add the outcome/credit invariant.
- Acceptance: positive: overdue combine -> ISSUE_FOUND, rework + recheck -> `auditReady`, year-2 clean audit earns a second credit; negative: fresh machine passes and an unrechecked issue stays open.
- Priority: P0 - advertised check is dead and the 5,000c clean-audit credit is unreachable.

### K8. Contractor bookings charge and settle without binding to field state or physical capacity (H2; 2 findings across 1 audit)
- Root cause: `settleDueContractorBookings` charges the locked cost and +2 standing even when the tile effect is a silent no-op (frozen or already tiled), and immediate hires only check the crew-day pool without persisting a drawdown.
- Modules/files: `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect`, `#contractorBookingFieldEffect`, `#settleDueContractorBookings`; `src/farmbench/tools/registry/hire-contractor.ts`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`.
- Representative findings: `entity-readiness/contractors/tile-drainage-installer#TD-01` - Booked tiling charges and honours without installing; `entity-readiness/contractors/tile-drainage-installer#TD-02` - Immediate hires never persist crew-day drawdown.
- Fix sketch: check tile/freeze state before charging (defer while frozen, refund/forfeit with a notice if already tiled, post only after an explicit install outcome) and persist immediate-use drawdown consumed by `bookedCrewDaysForWeek`.
- Acceptance: positive: a frozen booking defers with no charge and installs once after thaw, and repeated immediate installs eventually return `CONTRACTOR_UNAVAILABLE`; negative: a normal job posts one entry and +2.
- Priority: P1 - agent pays for work that never happened or resells the same crew-days.

### K9. Unaffordable penalties are silently waived while the violation or forfeiture still stands (H1 M1; 2 findings across 2 audits)
- Root cause: the residue fine posts only when cash covers it, and booking forfeiture removes the booking and applies -3 standing without any penalty entry when cash is short.
- Modules/files: `src/farmbench/tools/registry/food-safety-residue-lab.ts` (fine ledger block); `src/farmbench/engine/coop-system.ts#settleBookingForfeiture`.
- Representative findings: `entity-readiness/contractors/food-safety-residue-lab#LAB-02` - Residue fine skipped when cash is below the fine; `entity-readiness/contractors/tile-drainage-installer#TD-07` - Unaffordable forfeiture escapes the cash penalty.
- Fix sketch: post cash-then-payable as `settleCertificationFraudFines` does (or accrue the unpaid remainder) and mark the fine key posted whenever the liability is recorded.
- Acceptance: positive: 1,000c cash -> 1,000c posted + 29,000c payable with the marker set; negative: a replay or an affordable case posts exactly once.
- Priority: P1 - penalties are avoidable by keeping cash low.

### K10. Insurance claim windows, deadlines and vocabulary come from different authorities (M3 L2; 5 findings across 1 audit)
- Root cause: the appeal window starts at the loss day but denial is only written at day-365 settlement, the enrollment gate uses the sales-closing day while coverage is voided by the day-15 filing, the 7-day adjuster hold can end after day 365, late notice has two code names, and the response band is not the hold.
- Modules/files: `src/farmbench/engine/insurance-engine.ts#INSURANCE_APPEAL_POLICY`, `#insuranceAppealDecision`, `#reportCropLossNotice`, `#INSURANCE_ADJUSTER_SERVICE`; `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`; `src/farmbench/tools/registry/insurance.ts`.
- Representative findings: `entity-readiness/contractors/insurance-adjuster#INS-02` - Denial recorded only at day-365 settlement; `entity-readiness/contractors/insurance-adjuster#INS-03` - Enrollment gate and coverage-voiding filing use different days; `entity-readiness/contractors/insurance-adjuster#INS-05` - The 7-day adjuster hold can expire after day 365; `entity-readiness/contractors/insurance-adjuster#INS-06` - Late-notice outcome named two ways.
- Fix sketch: write denial when known or anchor at `max(lossDay, denialDay)`, use one sales-closing authority, clear holds at settlement or refuse late reports, unify the late-notice code, and derive the hold from `responseBandDays`.
- Acceptance: positive: loss day 340 denied day 365 can appeal day 370 and a day-360 report settles; negative: a day-100 loss appealed day 200 is still `late`.
- Priority: P1 - documented remedies are unreachable by construction.

### K11. Money-moving handlers are not idempotent (M1 L1; 2 findings across 2 audits)
- Root cause: verification keys include the day, so repeating a failed check on a later day re-posts downstream costs, and `record_returned_payment` re-posts the fee on every call.
- Modules/files: `src/farmbench/engine/verification.ts#verificationKey`, `#verificationOutcomeFor`; `src/farmbench/tools/registry/finance-credit.ts#record_returned_payment`.
- Representative findings: `entity-readiness/contractors/field-verification-inspector#VER-03` - Verification idempotency is per-day; `entity-readiness/contractors/farm-lender#LENDER-07` - `record_returned_payment` is repeatable.
- Fix sketch: key verification by `(workOrderId, checkKind, yearIndex)` (or once-key downstream costs) and once-key the returned-payment fee per hold.
- Acceptance: positive: the same failed audit on another day, or the same hold paid twice, charges once; negative: a genuinely new issue or later returned payment still charges once.
- Priority: P1 - repeatable charges drain cash.

### K12. Weather topics are charged but have no consistent decision consumer (M3 L1; 4 findings across 4 audits)
- Root cause: weather reads skip the published lag and never stage a decision-usable signal, heat is advisory-only with no work gate, and frost is auto-gated while storm is gated only when a caller cites a signal.
- Modules/files: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/tools/registry-work-orders.ts` (heat, storm and frost branches); `src/farmbench/engine/info-network.ts`.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-06` - Weather topics skip the published 3-day lag; `entity-readiness/contractors/neighbour-coffee#NC-05` - Weather topics get no lag and no decision signal; `entity-readiness/contractors/paid-weather-service#PW-01` - Heat advice is advisory-only; `entity-readiness/contractors/paid-weather-service#PW-03` - Frost gated automatically, storm only when referenced.
- Fix sketch: stage weather requests with each source's lag or reject uncovered topics without charging, add a heat work gate, and choose one storm/frost enforcement model.
- Acceptance: positive: extension frost stages D+3, neighbour D+1, and a heat signal blocks work; negative: a market-topic read still dedupes to exactly one staged request.
- Priority: P1 - paid weather information cannot change a decision.

### K13. Paid advice can be lost after the fee posts, with no refund path (M2 L1; 3 findings across 3 audits)
- Root cause: the fee posts at request time, a full pending queue silently evicts the oldest staged signal, and there is no cancel/refund even if delivery is unusable.
- Modules/files: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE`; `src/farmbench/finance-system.ts#advanceAdviceNight`.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-07` - Full pending queue silently evicts a charged request; `entity-readiness/contractors/neighbour-coffee#NC-06` - Full pending queue silently evicts a charged request; `entity-readiness/contractors/market-analyst#MA-03` - Fee charged at request time with no refund.
- Fix sketch: pre-charge the `ADVICE_QUEUE_FULL` guard (or refund on eviction) and add a cancellation before `dueAt` or document the non-refundable term.
- Acceptance: positive: 24 pending + 1 -> `ADVICE_QUEUE_FULL` with no charge, and a pre-delivery cancel reverses the fee; negative: 23 pending + 1 still delivers at `dueAt`.
- Priority: P1 - charged work is silently discarded.

### K14. Free-source advice value is capped and has no economic readout (M6; 6 findings across 2 audits)
- Root cause: the 100 bps sale cap bounds what price advice can earn, owner-hour cost is charged with no economic readout, and entity profitability cannot be established from source alone.
- Modules/files: `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`; `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; owner-hour costing in `market-advice.ts`.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-01` - 100 bps sale cap bounds price-advice value; `entity-readiness/contractors/extension-bulletin#EB-02` - Owner-hour cost has no economic readout; `entity-readiness/contractors/extension-bulletin#EB-03` - Entity profitability not establishable source-only; `entity-readiness/contractors/neighbour-coffee#NC-01` - 100 bps sale cap bounds price-advice value.
- Fix sketch: publish the capped value and the owner-hour cost in the readout, and add a source-only profitability estimate or state the limit explicitly.
- Acceptance: positive: a readout shows capped value and hour cost; negative: no settlement changes when the cap is unchanged.
- Priority: P1 - the agent cannot evaluate whether a read pays.

### K15. Advertised advice capabilities have no settlement or term consumer (H1 M1 L1; 3 findings across 2 audits)
- Root cause: only the price topic has a settlement consumer, basis/HTA decision helpers are uncalled, options/supply-shock/buyer-reputation have none, and union advice only blocks payroll without writing any wage or condition term.
- Modules/files: `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`, `#adviceBasisLockDecision`, `#adviceHtaDecision`; `src/farmbench/tools/registry/info-advice.ts`; `src/farmbench/engine/consultation.ts#unionRepLabourBlock`; `src/farmbench/tools/registry/labor-payroll.ts`.
- Representative findings: `entity-readiness/contractors/market-analyst#MA-01` - Basis/HTA/options/supply-shock/buyer-reputation advice cannot change any settlement; `entity-readiness/contractors/market-analyst#MA-02` - Tool description advertises contract-rail consumption that does not exist; `entity-readiness/contractors/union-representative#UN-02` - Union advice never changes a wage or condition term.
- Fix sketch: wire the basis/HTA decisions into their rails, mark unconsumed topics `advisoryOnly` and correct the description, and either apply union advice to a bounded labour term or document it as a compliance gate.
- Acceptance: positive: a fresh basis signal changes a bounded basis lock and a union `treat` reply changes a term payroll reads; negative: a stale ref returns `STALE_ADVICE` and a second-opinion hold still blocks payroll.
- Priority: P1 - advertised capabilities are information-only.

### K16. Consult budget and refund policy are inconsistent across specialists (M6 L1; 7 findings across 5 audits)
- Root cause: resolved requests are never pruned so the global 24 cap is lifetime while the per-specialist 6 cap resets yearly, the readout sums lifetime use, only accountant/union cancels refund, and legacy union replies without expiry fields never go stale.
- Modules/files: `src/farmbench/engine/consultation.ts:95,388-398,1330-1345,1424-1458,1136-1152`; `src/farmbench/tools/registry/consultation.ts:188-195`.
- Representative findings: `entity-readiness/contractors/lawyer#LAW-04` - Global 24-consult cap is lifetime; `entity-readiness/contractors/nutritionist#NUT-04` - Shared consult-budget and cancellation defects; `entity-readiness/contractors/union-representative#UN-01` - Global 24-consult cap is lifetime; `entity-readiness/contractors/veterinarian#VET-02` - Cancelling a vet consultation always forfeits the fee.
- Fix sketch: prune stale resolved requests or make the global cap per-year, show current-year per-specialist use, allow a pre-arrival refund consistently (or disclose no-refund), and backfill legacy expiry.
- Acceptance: positive: a year-2 consult succeeds after 24 lifetime and an unreplied cancel refunds; negative: the seventh same-year same-specialist consult is still refused without charge.
- Priority: P1 - the consult tool permanently exhausts and cancellation is punitive.

### K17. `seek_second_opinion` replies from lawyer, union and vet cannot be resolved (M2 L1; 3 findings across 3 audits)
- Root cause: `resolveSecondOpinion` accepts only agronomist/crop and nutritionist/nutrition, while low-confidence lawyer, union and vet replies carry the label and the alert names the action.
- Modules/files: `src/farmbench/engine/consultation.ts:1019-1028,570-575,1112-1128`; `src/farmbench/tools/registry/consultation.ts` (`resolve_second_opinion`).
- Representative findings: `entity-readiness/contractors/lawyer#LAW-05` - A `seek_second_opinion` lawyer reply cannot be resolved; `entity-readiness/contractors/union-representative#UN-03` - A `seek_second_opinion` union reply cannot be resolved; `entity-readiness/contractors/veterinarian#VET-04` - Vet can suggest `seek_second_opinion`, but only crop/nutrition consults can resolve one.
- Fix sketch: accept lawyer/contract, union/labour and vet/health records, or suppress the label for those specialists and name a working rebook tool.
- Acceptance: positive: each low-confidence reply resolves against a second reply or is never labelled; negative: crop/nutrition reconciliation is unchanged.
- Priority: P1 - the alert names a tool that always returns `PRECONDITION_FAILED`.

### K18. `apply_advice` applies an unvalidated ration (M3 L2; 5 findings across 1 audit)
- Root cause: the tool accepts no herd id, draws the first non-mineral lots regardless of species, assesses copper at 1 kg while taking up to 8 kg, applies expired replies, and consumes a low-confidence plan with no effect.
- Modules/files: `src/farmbench/engine/consultation.ts:724-760,776-810,826-930`; `src/farmbench/tools/registry/consultation.ts:50-140`.
- Representative findings: `entity-readiness/contractors/nutritionist#NUT-01` - `apply_advice` ignores the advised herd; `entity-readiness/contractors/nutritionist#NUT-02` - Ration can draw species-inappropriate feed lots; `entity-readiness/contractors/nutritionist#NUT-03` - Copper risk assessed at 1 kg while up to 8 kg is consumed; `entity-readiness/contractors/nutritionist#NUT-05` - Expired advice can still be applied.
- Fix sketch: require/validate `herdId`, filter lots by species, assess copper at the actual take and head count, refuse stale replies with `CONSULT_STALE`, and do not mark a low-confidence plan applied.
- Acceptance: positive: a herd-B reply applies only to B, dairy draws dairy lots, a large mineral take returns `COPPER_RISK`, and an expired reply is refused; negative: a single-herd farm is unchanged and a second apply is still refused.
- Priority: P1 - wrong-herd and wrong-species rations can harm the herd.

### K19. Vet prices and scope documented to the agent do not match the charged source (M1 L3; 4 findings across 1 audit)
- Root cause: `call_vet` plus `issue_vet_script` charges 16,000c and a reissue charges again, the fee is standing-scaled, `call_vet` clears only disease quarantine, and assisted birth is 3k/12k/35k by method rather than a flat 12,000c.
- Modules/files: `src/farmbench/tools/registry/animal-care.ts:1510-1575`; `src/farmbench/engine/livestock/call-vet.ts`; `src/farmbench/engine/livestock-ration.ts:1331-1335`; `src/farmbench/engine/livestock-disease.ts:182-190`.
- Representative findings: `entity-readiness/contractors/veterinarian#VET-03` - A vet visit effectively costs 16,000c and reissuing charges again; `entity-readiness/contractors/veterinarian#VET-05` - Consult fee is standing-scaled; `entity-readiness/contractors/veterinarian#VET-07` - `call_vet` clears disease quarantine but not bought-in movement quarantine; `entity-readiness/contractors/veterinarian#VET-08` - Assisted-birth fees are method-dependent.
- Fix sketch: fold or disclose the script fee and refuse reissues, document the standing multiplier and the three birth methods, and state exactly which quarantine the vet clears.
- Acceptance: positive: a visit with a valid script costs the published fee once; negative: a no-script visit is still `VET_SCRIPT_REQUIRED` and bought-in quarantine is not silently cleared.
- Priority: P1 - the agent is overcharged and misled about scope.

### K20. Tile drainage is not represented in the books, quotes or contract text (M4 L5; 9 findings across 1 audit)
- Root cause: tile cost is debited to `structures` with no priced asset, the market quote (95,000 c/acre flat) contradicts the capacity rate (12,000-30,000), the default design discards catalog design/cost, capacity hints ignore the physical pool while standing prices the rate, the documented 9-week scan is 8 weeks, `startDay` is undeclared, and the compact observation omits tiling while docs describe a till path the source does not use.
- Modules/files: `src/farmbench/engine/scoring.ts#collectRawSums`, `#landMarketValueCents`; `src/farmbench/tools/registry/machinery.ts#publishedRatePerAcreCents`; `src/farmbench/engine/coop-system.ts`; `src/farmbench/engine/tile-drainage.ts`; `src/farmbench/engine/contractor-capacity.ts`.
- Representative findings: `entity-readiness/contractors/tile-drainage-installer#TD-03` - Tile installation not represented in NAV; `entity-readiness/contractors/tile-drainage-installer#TD-04` - Published tiling quote contradicts the charged rate; `entity-readiness/contractors/tile-drainage-installer#TD-06` - Next-week hint ignores the physical pool cap; `entity-readiness/contractors/tile-drainage-installer#TD-12` - Compact observation has no tiling quote.
- Fix sketch: add a priced drainage asset or expense it, quote the capacity rate, derive and record the installed design, cap hints at physical remaining, fix the horizon or the text, declare `startDay`, and reconcile docs with `installTile`.
- Acceptance: positive: NAV includes tile value, the quote equals the charged rate, and the readout agrees with bookability at scores 0/50/100; negative: farms without tile score identically and score-50 pricing is unchanged.
- Priority: P1 - durable value is invisible while the public quote is 3-8x off.

### K21. Contract-review verdicts are not scoped to a contract and not enforced consistently (M2 L1; 3 findings across 1 audit)
- Root cause: only some sale outlets consult `contractReviewBlock`, the review is the latest resolved contract-topic request regardless of contract/buyer/product, and a `downgraded` verdict has no gate effect.
- Modules/files: `src/farmbench/engine/consultation.ts:124-140,1250-1306`; consumers `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/market-channels.ts`.
- Representative findings: `entity-readiness/contractors/lawyer#LAW-01` - Contract-review gate covers only some sale outlets; `entity-readiness/contractors/lawyer#LAW-02` - Review not tied to a contract and blocks all gated sales; `entity-readiness/contractors/lawyer#LAW-07` - A `downgraded` verdict has no gate effect.
- Fix sketch: persist the reviewed contract/counterparty/product scope and match it in one shared sale gate, and give `downgraded` a defined consequence or remove it.
- Acceptance: positive: a blocked review refuses all gated outlets with the same code and a downgraded review has an observable effect; negative: an absent review stays neutral.
- Priority: P1 - one unrelated review can freeze all gated sales.

### K22. Info-product pricing and coverage labels drift from the catalog (L5; 5 findings across 3 audits)
- Root cause: free sources report `subscriptionWaiver`/`coveredBySubscription` as if covered, and paid weather advertises a 2,000c subscription that is actually a per-read fee plus an 18,000c premium.
- Modules/files: `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`; `src/farmbench/engine/info-subscriptions.ts`.
- Representative findings: `entity-readiness/contractors/extension-bulletin#EB-08` - `subscriptionWaiver` true for an inherently free source; `entity-readiness/contractors/neighbour-coffee#NC-09` - `coveredBySubscription` true for an inherently free source; `entity-readiness/contractors/paid-weather-service#PW-02` - The 2,000c is a per-read fee, not a subscription.
- Fix sketch: derive both labels from an actual covering subscription (add `freeSource`) and publish the visit fee and subscription offer separately.
- Acceptance: positive: free source -> `subscriptionWaiver:false, freeSource:true`, and status shows both weather prices; negative: analyst with `market_news` -> `true`.
- Priority: P2 - display/pricing drift, no settlement corruption.

### K23. Consult entry points and alert mapping do not match the registered tool surface (L7; 7 findings across 5 audits)
- Root cause: `consultEnablingTool` ignores arrival and only special-cases health, so pending alerts name the action tool and nutrition maps to crop tools; `request_consultation` is a spread alias; union has two booking entries.
- Modules/files: `src/farmbench/tools/registry/consultation.ts:35-50,391-410`; `src/farmbench/tools/registry.ts:1066`; `src/farmbench/engine/consultation.ts:1112-1128`.
- Representative findings: `entity-readiness/contractors/nutritionist#NUT-08` - Consult alert names crop tools instead of `apply_advice`; `entity-readiness/contractors/union-representative#UN-07` - Alert names the action tool before the reply is ready; `entity-readiness/contractors/veterinarian#VET-09` - Pending-consult alert names the action tool before the reply is ready; `entity-readiness/contractors/lawyer#LAW-08` - `request_consultation` is an alias entry.
- Fix sketch: name status/reply day while pending, add a nutrition branch for `apply_advice`, document the alias or make it primary, and collapse the duplicate union entry.
- Acceptance: positive: pending alerts name status and a resolved nutrition alert names `apply_advice`; negative: both names still route to one handler and ledger path.
- Priority: P2 - misleads the agent but no ledger effect.

### K24. Specialist relationships are standing-neutral by design (L6; 6 findings across 6 audits)
- Root cause: these counterparties/sources have no reputation key or write path, so no band can move; the audits ask for explicit documentation rather than a cosmetic effect.
- Modules/files: `src/farmbench/engine/reputation.ts:18-41`; `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`; `src/farmbench/engine/market-advice.ts#PriceSignal`; `src/farmbench/engine/compliance.ts#recordViolation`.
- Representative findings: `entity-readiness/contractors/lawyer#LAW-06` - Lawyer is standing-neutral; `entity-readiness/contractors/union-representative#UN-04` - Union representative is standing-neutral; `entity-readiness/contractors/insurance-adjuster#INS-07` - Standing is explicitly neutral; `entity-readiness/contractors/market-analyst#MA-04` - Advice is standing-neutral.
- Fix sketch: document neutrality in status/catalog (or add a counterparty with a defined, persisted effect); no cosmetic bands.
- Acceptance: positive: status states standing-neutral and no band moves; negative: a caller-supplied standing argument is ignored.
- Priority: P2 - documentation only.

## Cross-cutting root causes
- Persisted state is never scoped, restored or re-read at the action point - K1, K3, K4, K8, K16, K20 (year/loan/day keys, frozen line, crew-day drawdown, lifetime caps).
- An advertised capability has no live consumer or writer - K2, K7, K12, K15, K17, K21, K23 (`calibration_check`, `reworkComplete`, heat gate, basis/HTA rails, `resolveSecondOpinion`, `downgraded`, `consultEnablingTool`).
- Money moves on part of an event key - K9, K11, K13 (per-day verification, repeatable returned-payment fee, queue eviction, cash-gated fines).
- Public documentation/catalog lags the source - K3 (LENDER-09), K5 (LAB-06), K19, K20, K22, K23, K24.

## Backlog overlap hints
- Consult specialists (`src/farmbench/engine/consultation.ts`, `registry/consultation.ts`) - likely overlaps CORE_BACKLOG modules: consultation/specialist system, reputation/standing.
- Info network and advice (`src/farmbench/engine/market-advice.ts`, `info-network.ts`, `info-subscriptions.ts`) - likely overlaps info-network/advice sources and subscriptions.
- Credit and insurance (`src/farmbench/engine/lender.ts`, `credit.ts`, `insurance-engine.ts`) - likely overlaps finance/credit and insurance modules.
- Contractor services (`src/farmbench/engine/coop-system.ts`, `contractor-capacity.ts`, `hire-contractor.ts`) - likely overlaps contractors/machinery; TD-06 says it repeats the other contractor reports, so expect duplicates with custom-tilling/custom-drilling/custom-combine audits outside this chunk.

## Context notes
- All 13 reports state findings are source-verified and none runtime-probed; runtime claims here are not re-measured.
- Richest audits: tile-drainage-installer (12), farm-lender (9), veterinarian (9), extension-bulletin and neighbour-coffee (9 each); extension-bulletin and neighbour-coffee are the same free-advice engine defect pair.
- Audit inconsistency: nutritionist's header says "Medium 5 - Low 3" but its entries are 4 Medium + 4 Low (NUT-05 is labelled Low); this digest uses the entry labels, so M41 L44 (total is unaffected).
- Items needing owner decisions: whether the clean-audit credit is annual (VER-04); whether union advice should change a wage term or stay a payroll gate (UN-02); whether tile cost is capitalised or expensed (TD-03/TD-10); whether the appeal window anchors at loss or denial (INS-02); whether the global consult cap is per-year (K16).
- Prior-run notes: lawyer/union/vet mark S-02 resolved; union marks H-1/H-2 resolved; vet says S-03 does not reproduce; standing-neutral findings (K24) are prompt-requested explicit flags, not defects.
