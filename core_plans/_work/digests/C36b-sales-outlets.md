# Digest C36b - sales-outlets
Scope: 12 audits (agent-sales-readiness-v2 family; all paths under `prompt_results/agent-sales-readiness-v2/`). Severity totals: C1 H7 M27 L34 I0.
Audits digested: limit-order-price-provenance-farmer, macro-coupling-farmer, noncrop-insurance-claim-farmer, options-pricing-farmer, prevented-planting-indemnity-farmer, price-forecast-farmer, price-spike-event-farmer, report-day-announcement-farmer, revenue-protection-guarantee-farmer, seasonal-price-path-farmer, supply-shock-pricing-farmer, warehouse-receipt-collateral-farmer

All 12 audits are source-verified against the current tree; no dispatcher probe was run, so no runtime outcome is claimed. Audit short names are unique; finding ids (e.g. `NEW-01`) are not, so always read them with the audit name.

## Clusters
### K1. Insurance indemnity is not computed from a verified, policy-scoped, market-bound loss (C1 H2 L1; 4 findings across 2 audits)
- Root cause: Settlement counts every field of the crop (standing stands included) as planted acres but takes harvested bushels only from the harvest log, so a standing field yields zero actual yield and pays the full guarantee while remaining in NAV. The harvest price is a static catalog constant with no projected-price floor, the policy's `fields` are ignored when acreage is assembled, and the prevented-planting block disqualifies on any planted acre of the crop.
- Modules/files: `finance/insurance-night.ts#insuranceSettlementNight`; `insurance-engine.ts#indemnityCentsFromPolicy`/`#preventedPlantingAcresBlock`; `calibrated-finance.ts#rmaHarvestPriceCentsPerBu`; `crop-valuation.ts#growingCropValueCents`; `registry/insurance.ts` enrollment.
- Representative findings: `revenue-protection-guarantee-farmer#F-70-01` - standing unharvested acres count as zero actual yield and pay the full guarantee; `#F-70-02` - indemnity uses a static catalog harvest price with no projected-price floor; `#F-70-08` - `policy.fields` is ignored at settlement; `prevented-planting-indemnity-farmer#F69-01` - any planted acre of the crop blocks the whole prevented-planting claim.
- Fix sketch: Compute the yield basis from harvested acres only (or require an adjuster appraisal for unharvested acres) and cap the indemnity at the measured loss; price with the day-365 close and `max(projected, harvest)`; restrict the audit to `policy.fields`; scope the prevented-planting check to the policy fields or net planted acres out.
- Acceptance: A healthy standing field with a reported loss pays zero and stays in NAV while a recorded failure with partial harvest pays the measured shortfall once; a below-projected close still pays at the projected price; a policy on two fields is unaffected by a third.
- Priority: P0 - the only Critical in the chunk (money mint) plus the core guarantee semantics.

### K2. Lien/pledge guard is enforced per entry point, not on the lot (H2; 2 findings across 1 audit)
- Root cause: `sell_spot` resolves its guard lot separately from the settlement lot, and several lot-consuming outlets (livestock products, donate, feed/seed, processing) never call `lienSaleGuard`, so pledged inventory leaves the farm while the pledge marker remains.
- Modules/files: `tools/registry/markets-tool-sell-spot.ts`; `engine/market-sale-paths.ts`; `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `tools/registry/community.ts#donate`; `engine/lender.ts` receipt acceptance.
- Representative findings: `warehouse-receipt-collateral-farmer#F-71-02` - `sell_spot` guards one lot but can settle another; `#F-71-03` - several lot-consuming outlets never consult the lien gate.
- Fix sketch: Resolve the settlement lot once and guard that exact id; enforce lien status in the shared lot-consumption helper before any inventory mutation; restrict warehouse receipts to stored grain.
- Acceptance: Selling any pledged lot (grain, egg, milk, seed) is refused with `SALE_REQUIRES_LIEN_RELEASE`; an unpledged lot still sells while a different lot is pledged; donating a pledged grain lot is refused.
- Priority: P0 - lender collateral can be sold or donated out from under the pledge on live outlets.

### K3. The pledge ledger is a marker, not a bound security interest (H1 M3 L1; 5 findings across 1 audit)
- Root cause: Pledged lots stay in the borrowing base and their headroom is added again to a persisted limit; a pledge stores no loan id; receipts have no eligibility, warehouse identity, fee, expiry or revocation; machinery ids are aliased (`machineId` vs `equipmentId`) so a pledge is invisible to the sale guard or double-counted; the lock rationale and NAV-priority claim are stale.
- Modules/files: `engine/lender.ts#eligibleCollateralFromState`/`#borrowingBaseFromState`/`#recordWarehouseReceipt`; `tools/registry/finance-credit.ts` pledge/release/pay-off; `tools/registry/machinery.ts`, `machinery-auction.ts`; `engine/transaction-friction.ts`.
- Representative findings: `warehouse-receipt-collateral-farmer#F-71-01` - pledged grain is counted twice against the draw ceiling and the limit is stale; `#F-71-04` - a pledge is not bound to a debt and release can follow a re-borrow; `#F-71-05` - the receipt has no lifecycle and does not establish stored grain; `#F-71-06` - machinery collateral ids are aliased.
- Fix sketch: Exclude unreleased pledged lots from the base and recompute the limit live; persist the secured loan id and re-check it at release; require a stored-grain lot plus warehouse id and revoke on consumption; canonicalize `machine:<id>`/`structure:<id>`/`lot:<id>`; correct the lock text or implement NAV priority.
- Acceptance: One pledge raises the ceiling by exactly 60% of value once; release is refused until the named loan is zero; a non-grain or unstored lot is refused a receipt; pledging under both machinery ids cannot double headroom.
- Priority: P1 - borrowing-capacity and lien integrity are wrong, but no confirmed cash loss today.

### K4. The macro-coupling energy leg is inert (H1 L1; 2 findings across 1 audit)
- Root cause: `energyMovePct` is hard-coded to 0 in both the readout and the adjusted-price default, so the published diesel/fertilizer/chemical/feed betas always multiply zero. The readout reports the same 0 whether the leg is unwired or genuinely flat.
- Modules/files: `engine/input-market.ts#macroCouplingReadout`/`#macroAdjustedUnitPriceCents`; callers `tools/registry/inputs.ts` (`order_input`), `tools/registry/market-input-quote.ts`, `engine/machinery.ts`.
- Representative findings: `macro-coupling-farmer#MC-1` - energy leg is inert: betas multiply a hard-coded zero; `#MC-4` - readout hides why the energy term is zero.
- Fix sketch: Derive an energy move from a published energy reference and pass it at every call site; return the applied value, or `null` with a reason when unavailable.
- Acceptance: `macroAdjustedUnitPriceCents(1000,'diesel',0,10) > macroAdjustedUnitPriceCents(1000,'diesel',0,0)`; with energy 0 quotes are unchanged; the readout reports `null` today and a number after wiring.
- Priority: P1 - advertised macro coupling is dead for the most energy-exposed input, but no money is minted.

### K5. The forecast pipeline is advisory-only with an unresolved lifecycle (H1 M1 L2; 4 findings across 1 audit)
- Root cause: No sale, fee or standing path consumes a forecast, so accuracy cannot change cash; persisted forecast rows never write their resolution fields; the submission readout reports total submissions as `pending`; forecasts whose target close is missing stay pending forever with no reason.
- Modules/files: `engine/marketing-plan.ts#evaluateMarketingPlan`; `engine/state/sensing-state.ts#ForecastRecordState`; `engine/observe-alerts.ts#resolvedForecastOutcomes`; `tools/registry/info-economy.ts#submit_forecast`/`#get_forecast_calibration`.
- Representative findings: `price-forecast-farmer#PF-1` - forecast accuracy has no settlement effect; `#PF-2` - persisted forecast records never resolve; `#PF-5` - `submit_forecast` reports `pending` as the total count; `#PF-6` - unverifiable forecasts silently stay pending.
- Fix sketch: Let a marketing-plan target or forecast populate a resting order the sale path executes (or apply an accuracy-linked fee/eligibility); resolve matching rows when a close is recorded, writing all four fields together; report `verified.pending`; expose `not_due`/`no_close` skip counts.
- Acceptance: Two runs differing only in forecast accuracy realize different cash; a resolved row carries `intervalHit`; after one verified submission `pending` is 0; a missing close produces a `no_close` count.
- Priority: P1 - the whole lens is advisory, so the advertised edge does not exist.

### K6. Event severity is stored but never priced (M2; 2 findings across 2 audits)
- Root cause: The price-spike overlay and supply shocks both price from a band midpoint while the record's `severity`/`rawSeverity` is never passed into the multiplier, so a severe event prices like a mild one and the reachable spike is pinned at 1.32x under a 1.5 ceiling.
- Modules/files: `engine/market-system.ts` spike overlay; `engine/events-breadth.ts#eventMagnitude`; `engine/events.ts#EVENT_SEVERITY_MAGNITUDE`; `engine/supply-shocks.ts` multiplier/rationing.
- Representative findings: `price-spike-event-farmer#F04-3` - reachable spike magnitude never approaches the 1.5 ceiling and campaign severity is ignored; `supply-shock-pricing-farmer#SS-2` - record `severity` never affects price or rationing.
- Fix sketch: Pass raw severity/band midpoint into the multiplier and take the max over active events; fold shock severity into multiplier and cap, or delete `severityOverride` and document severity as display-only.
- Acceptance: A high-severity spike or shock quotes strictly higher than a low one, both within the ceiling; severity 1 reproduces today's quote exactly.
- Priority: P2 - mispricing without mint.

### K7. APH short-history backfill is dead and inflatable (M2 L1; 3 findings across 2 audits)
- Root cause: The registry calls `aphYieldFromHistory` only with 4+ years, so the documented 1-3-year backfill never runs and real yields are ignored; the helper backfills from an arbitrary replacement or the latest year, which can inflate a short history.
- Modules/files: `tools/registry/insurance.ts` APH derivation; `engine/insurance-engine.ts#aphYieldFromHistory`.
- Representative findings: `revenue-protection-guarantee-farmer#F-70-04` - short APH histories are discarded and the backfill branch never runs; `prevented-planting-indemnity-farmer#F69-03` - 1-3 years of APH history are discarded; `#F69-05` - APH backfill can be inflated by the latest year or a caller replacement.
- Fix sketch: Always call the helper when history exists; backfill with the mean of available years and cap the replacement at that mean.
- Acceptance: History 100/120/140 at 80% yields APH 141.25; a forged `aph` argument changes nothing; a best-latest-year history does not backfill upward.
- Priority: P1 - guarantee and premium are wrong for the first three years of a farm.

### K8. Insurance pricing authorities disagree; one is dead (M2 L1; 3 findings across 2 audits)
- Root cause: Two premium formulas exist (`rmaInsurancePremiumCents` live, `insurancePremium` dead) and the RMA producer premium is billed as if gross, applying the subsidy twice; the late-planting guarantee reduction is published but never applied.
- Modules/files: `tools/registry/insurance.ts` enrollment; `engine/calibrated-finance.ts`; `finance/insurance-night.ts`; `finance/obligations-night.ts`; `engine/insurance.ts#insurancePremium`/`#latePlantingGuaranteeFactor`.
- Representative findings: `revenue-protection-guarantee-farmer#F-70-03` - RMA producer premium is billed as if gross (subsidy applied twice); `prevented-planting-indemnity-farmer#F69-04` - dead duplicate premium authority; `revenue-protection-guarantee-farmer#F-70-09` - late-planting guarantee reduction is dead.
- Fix sketch: Choose one premium basis and derive the producer share once (delete or delegate `insurancePremium`); apply the late-planting factor at policy creation, store and echo it; add an invariant that the day-227 bill equals the enrollment readout.
- Acceptance: For every coverage level the bill equals the enrollment readout; a caller-supplied rate/subsidy cannot change it; a late-planted policy carries a reduced guarantee.
- Priority: P1 - premium and guarantee numbers are wrong at enrollment and billing.

### K9. The macro "commodity move" conflates seasonality with one corn benchmark (M2 L1; 3 findings across 1 audit)
- Root cause: Every input index is compared against the corn close minus the corn base price, but the close is generated around a seasonal factor, so a flat market reports a calendar-driven +4% to -10% move. The coupling anchor (500c profile) also differs from the FSA calibrated reference (442c) with no documented rule for which governs which decision.
- Modules/files: `engine/input-market.ts` reference move/benchmark; `engine/markets.ts#seasonalMarketFactor`; `engine/calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`; `engine/fsa.ts`.
- Representative findings: `macro-coupling-farmer#MC-2` - one corn benchmark drives every input index; `#MC-3` - seasonality is folded into the "commodity move"; `#MC-5` - coupling anchor vs FSA calibrated reference is undocumented.
- Fix sketch: Map each `priceIndexId` to its own reference crop/commodity and measure deviation against the same-day seasonal target (or publish `seasonalFactor` and `marketDeviationPct` separately); document or expose both anchors.
- Acceptance: A soybean-only move changes the feed quote but not fertilizer; with prices at the seasonal target the move is 0 on every day; the readout exposes both anchors while the equilibrium move stays 0.
- Priority: P2 - systematic quote bias, no outright mint.

### K10. Non-crop claim evidence is not bound to the asset and one loss can pay twice (M2 L2; 4 findings across 1 audit)
- Root cause: `deriveNonCropLossCents` prices an incident without checking it concerns the policy's asset (`IncidentState` carries no asset id); the settled marker keys on reference, so claiming a loss first as an incident and then as its linked event pays twice; the exported `asset`-source fallback pays full asset value with no damage record; coinsurance is measured on resale instead of replacement cost.
- Modules/files: `engine/non-crop-insurance.ts#deriveNonCropLossCents`/`#insuredAssetValueCents`/`#nonCropRequiredCents`; `engine/emergency-response.ts#IncidentState`; `tools/registry/insurance.ts#claim_non_crop_loss`.
- Representative findings: `noncrop-insurance-claim-farmer#F68-01` - evidence is not bound to the insured asset; `#F68-02` - duplicate claim via incident and event keys; `#F68-03` - latent mint in the asset-source loss helper; `#F68-04` - coinsurance measured against resale value, not replacement cost.
- Fix sketch: Add an affected-asset id to `IncidentState` and require a match; key the marker on `(policyId, asset, year)` or persist the incident/event pair; remove the asset fallback; use a replacement-cost denominator.
- Acceptance: An incident on another asset is refused with a named code; one loss claimed as incident then event pays once; a future caller cannot mint asset value; under-insurance is penalised on replacement cost.
- Priority: P1 - double payout and unbound evidence; the mint is latent behind a current gate.

### K11. Scheduled records are keyed on array length and day-of-year (M3 L1; 4 findings across 2 audits)
- Root cause: Resting orders and forecast rows mint ids from `array.length + 1`, so any removal (fill, expiry, ring cap) reuses a live id; limit-order expiry stores only a day, so a day-360 order with expiry 5 is due immediately; the forecast horizon alert compares day-of-year without `yearIndex`.
- Modules/files: `tools/registry/markets.ts` limit-order placement; `engine/market-system.ts#settleLimitOrdersNight`; `engine/state/record-state.ts`; `tools/registry/info-economy.ts` forecast ids; `engine/observe-alerts.ts` horizon alert.
- Representative findings: `limit-order-price-provenance-farmer#LO-1` - limit-order due year is not persisted; `#LO-2` - limit-order ids can duplicate after a fill or expiry; `price-forecast-farmer#PF-3` - duplicate forecast ids once the 500-entry ring is full; `#PF-4` - forecast horizon alert compares day-of-year only.
- Fix sketch: Persist `dueYearIndex` from `expiresDay < clock.day` and validate 1..365; mint ids from a monotonic counter or collision-checked helper; compare absolute days.
- Acceptance: A day-360 order with expiry 5 rests until year-1 day 5; place/fill/place yields distinct ids and 501 forecasts yield 501 ids; a day-360 forecast with a 10-day horizon alerts on year-1 day 5.
- Priority: P1 - wrong-order cancellation and silently lost expiry windows are live state bugs.

### K12. Insurance enrollment and appeal gates are blind or bypassable (M2 L1; 3 findings across 1 audit)
- Root cause: Enrollment commits cash obligations with no pre-purchase quote, accepts `insuredAcres: 0` (a no-op policy that still occupies the crop-year slot), and the appeal decision never inspects the denial reason, so a late-notice or adjuster-hold denial is paid in full on procedure alone.
- Modules/files: `tools/registry/insurance.ts#enroll_insurance`; `engine/insurance-engine.ts#insuranceAppealDecision`/`#cropClaimReadiness`/`#rmaClaimTimeliness`.
- Representative findings: `revenue-protection-guarantee-farmer#F-70-05` - no pre-purchase quote; enrollment commits blind; `#F-70-06` - appeal overturns any recorded denial on procedure alone; `#F-70-12` - `enroll_insurance` accepts zero insured acres.
- Fix sketch: Add a read-only quote action reusing the enrollment derivation; require `insuredAcres > 0`; re-run readiness/timeliness at appeal or require an appealable reason (force majeure for late notice).
- Acceptance: The quote matches an identical enrollment and mutates nothing; zero acres is a `VALIDATION_ERROR`; a late-notice denial stays denied without force majeure.
- Priority: P1 - the policy's own timeliness gate is advisory.

### K13. Transient price overlays and announcements mutate the canonical close history (M1 L4; 5 findings across 2 audits)
- Root cause: The spike overlay is applied to `pricesCents` outside the close computation and never cleared on expiry, yet the overlaid value is recorded as the realized close; the report step runs after the evening close and then overwrites the day's recorded close. Forecast calibration is scored against prices that were never closes, and the end notice claims an immediate reversion that did not happen.
- Modules/files: `engine/market-system.ts#priceSpikeLifecycleNotices`/overlay; `engine/markets.ts#stepMarketPrices`/`#recordMarketClose`; `engine/market-rhythm.ts` report application; `engine/marketing-plan.ts#cachedPriceResolver`.
- Representative findings: `price-spike-event-farmer#F04-2` - the spike is an unpersisted overlay that outlives the event; `#F04-5` - the spike overlay leaks into forecast-verification history; `report-day-announcement-farmer#NEW-01` - the report step overwrites the report day's recorded evening close; `#F02-2` - the report is applied at Night after the report day's evening close.
- Fix sketch: Apply overlays inside the close computation or clear them to `basePricesCents` on expiry; record the unshocked close (or tag overlay records and exclude them from calibration); append the report delta separately; fix the notice wording.
- Acceptance: The quote equals the unshocked close on the first tick after expiry; forecast error on a spike or report day uses the printed close; the original close stays auditable; the notice matches the next tick.
- Priority: P1 - corrupts the price history used for calibration and agent decisions.

### K14. Unit mismatch is not fail-closed on the sale money path (M1 L2; 3 findings across 1 audit)
- Root cause: `spotQuoteForLot` settles `quantity x crop quote` after checking only ornamental/flower lots, while `marketPriceForLot` refuses unit mismatches (and returns a bare 0 when it does); the profile never carries the catalog unit, so `marketPriceUnit` reports `bu` for potato (`cwt`) and sugar beet (`t`). Today's correct settlement relies on catalog/unit coincidence.
- Modules/files: `engine/markets.ts#spotQuoteForLot`/`#marketPriceForLot`/`#marketPriceUnit`; `engine/market-sale-paths.ts#bushelOnlyLotBlock`; `tools/registry/markets-tool-sell-spot.ts`; `engine/scenario.ts#createMarketState`.
- Representative findings: `seasonal-price-path-farmer#NEW-01` - settlement quote does not fail closed on a booked-unit mismatch; `#F01-4` - `marketPriceForLot` silently returns 0 on a unit mismatch; `#F01-5` - `marketPriceUnit` ignores catalog cwt/t units for root crops.
- Fix sketch: Call `marketLotUnitMatches`/`marketPriceForLot` inside the money path and return a typed `UNIT_MISMATCH` before any ledger post; convert root-weight lots only through their published factor; store the catalog unit on the profile.
- Acceptance: A potato lot booked in a non-quote unit is refused, never settled per bushel; a corn `bu` lot settles exactly as today; `marketPriceUnit('potato')` is `cwt`.
- Priority: P1 - latent today but a fail-open money path on the main outlet.

### K15. Market, seasonal, report and option constants are uncalibrated literals (M1 L3; 4 findings across 4 audits)
- Root cause: Base/fallback prices, seasonal peak days, amplitudes, pulse widths, volatility, mean reversion, report bands and option volatility are code literals outside `SOURCE_REGISTER`/`CALIBRATION_BANDS`; the report table is declared unsorted, and the fallback price path has no provenance while the catalog path does.
- Modules/files: `engine/markets.ts#DEFAULT_PRICE_PROFILES`/`#seasonalMarketFactor`/volatility constants; `engine/options.ts` volatility defaults; `engine/market-rhythm.ts#MARKET_REPORTS`; `catalog/provisional.ts`, `catalog/source-register.ts`.
- Representative findings: `seasonal-price-path-farmer#F01-1` - seasonal peaks, pulse shape and volatility are uncalibrated code literals; `limit-order-price-provenance-farmer#LO-4` - base-price literals are outside both provenance registers; `options-pricing-farmer#OP-3` - option volatility is a hard-coded default; `report-day-announcement-farmer#RD-04` - report bands and schedule are provisional literals and the table is not day-sorted.
- Fix sketch: Move each constant into catalog economics with source-register and calibration-band rows, keeping documented low-confidence fallbacks; publish per-contract option volatility; sort the report table.
- Acceptance: A catalog override of a peak day moves the quoted peak; `assertProvisionalCoverage` passes with the added rows; `get_options` exposes volatility; the calendar prints reports in day order.
- Priority: P2 - values may be wrong but behaviour is deterministic and labelled provisional.

### K16. Options lack short-margin cure/liquidation and expiry-aware pricing (M1 L1; 2 findings across 1 audit)
- Root cause: The Night margin pass debits cash unconditionally with no deadline, affordability check or forced close, and a short cannot be closed before expiry; the option underlying is always spot, ignoring the futures curve for a deferred expiry.
- Modules/files: `engine/market-system.ts#postOptionMarginCalls`; `engine/options.ts#optionMarginCallCents`; `tools/registry/advanced-systems.ts` settle/price actions; `engine/markets.ts#futuresQuoteCents`.
- Representative findings: `options-pricing-farmer#OP-1` - short-option margin calls have no cure path or liquidation; `#OP-2` - options on a deferred expiry are priced off spot.
- Fix sketch: Record a call with a deadline and enabling tool, refuse/partially cover the debit when cash is short, liquidate at the engine mark after the deadline; price the underlying at expiry through `futuresQuoteCents`, keeping spot as fallback.
- Acceptance: An underfunded short gets a call notice, not a negative balance, and an uncured call closes the position; a deferred option reprices with the curve while a funded short is charged as today.
- Priority: P1 - unbounded loss can drive cash negative into the bankruptcy counters.

### K17. No stop-order surface exists (M1; 1 finding across 1 audit)
- Root cause: The only resting-order tool is the limit-order path and the only settlement branch is `settleLimitOrdersNight`; nothing in `src` implements a stop, although the documented price surfaces name limit and stop fills.
- Modules/files: `tools/registry/markets.ts` limit-order placement; `engine/market-system.ts#settleLimitOrdersNight`.
- Representative findings: `limit-order-price-provenance-farmer#LO-3` - no stop-order surface exists.
- Fix sketch: Add a `stop_order` scheduled kind with the inverse crossing rule settled by the same Night engine, or remove the stop claim from the documentation.
- Acceptance: A stop below the close fills when the close falls through it; limit semantics are unchanged.
- Priority: P2 - missing capability, no wrong money.

### K18. Derived status readouts are stale, missing or misleading (M1 L5; 6 findings across 5 audits)
- Root cause: Observation slices are hand-written beside the engine rather than derived from it: insurance status hard-codes `aphHistory: []`/`aphSource: 'rma_profile'`; market reports omit the seasonal factor and next peak; the report notice names no crops or sale tool; rhythm status is only the raw seam; the collateral breakdown is only a total.
- Modules/files: `tools/registry/observe.ts#get_insurance_status`/`#get_market_prices`; `engine/observe-views.ts` market/report/collateral tails; `tools/registry/market-rhythm.ts`; `engine/lender.ts#EligibleCollateral`.
- Representative findings: `prevented-planting-indemnity-farmer#F69-02` - APH status always shows an empty history and the profile source; `revenue-protection-guarantee-farmer#F-70-07` - insurance status APH readout is stale and contradicts enrollment; `report-day-announcement-farmer#RD-05` - rhythm status is not exposed by `manage_markets`; `seasonal-price-path-farmer#F01-3` - no observation field for the seasonal factor or next peak.
- Fix sketch: Derive each field from the same state/functions the engine uses (policy APH, `seasonalMarketFactor` + `circularDayDistance`, `marketRhythmStatus`, `EligibleCollateral`); add a `status` action; include crop ids and `enablingTool: sell_spot` in the report notice.
- Acceptance: Status APH matches the policy; a report-day notice names crops and `sell_spot`; `manage_markets action=status` returns `enabled`, `nextReport` and the applied list; a run without the seam reports `enabled: false` with no invented report.
- Priority: P2 - agent friction and misleading reads, no direct money bug.

### K19. The supply-shock subsystem is a thin record layer (M2 L4; 6 findings across 1 audit)
- Root cause: Shocks are recorded but do not shape state: no output-commodity category reaches the sale quote, supplier price-shock coverage is fuel-only, input stock is never depleted by orders, the annual roll is keyed to day 1 regardless of run start, the duration draw omits the shock id (same-day shocks share one draw), and `inputMarket.reputation` is dead state.
- Modules/files: `engine/supply-shocks.ts` roll/multiplier/duration; `engine/input-market.ts` stock readers and order path; `engine/state/advanced-systems-state.ts` category union; `catalog/data/supply-shocks/shocks.json`; `catalog/data/products/manifest.json`; `engine/state/types.ts`.
- Representative findings: `supply-shock-pricing-farmer#SS-1` - output-commodity supply shocks do not exist; `#SS-3` - persisted input stock is never depleted by purchases; `#SS-4` - annual shock roll is keyed to day 1 regardless of run start; `#NEW-01` - the duration draw omits the shock id, so same-day shocks share one draw.
- Fix sketch: Add an output category and apply the multiplier in the canonical sale-price reader (or document input-only); make stock per product and write it down after each order; include the definition id in the duration coordinate; document or pass the roll day; delete or document the legacy reputation field.
- Acceptance: A seeded corn shock raises the sale quote while no-shock quotes are identical; two large orders show partial fill then stock-out; two same-day shocks get independent durations within their bands; a day-200 start is documented and reproducible.
- Priority: P2 - the input-cost lens under-delivers but no state is corrupted.

### K20. Insurance Night settlement edge cases (L3; 3 findings across 2 audits)
- Root cause: The Night pass selects items with `dueDay === clock.day` (no overdue catch-up), debits premium unconditionally instead of booking an uncovered obligation, and emits the fraud notice for a legitimate prevented-planting year.
- Modules/files: `engine/insurance-engine.ts#settleDuePreventedPlanting`; `finance/insurance-night.ts` premium post and day-365 pass; `finance/obligations-night.ts#postUncoveredObligation`.
- Representative findings: `prevented-planting-indemnity-farmer#F69-06` - exact-day settlement strands an item if the Night pass is missed; `revenue-protection-guarantee-farmer#F-70-10` - premium billing can drive cash negative; `#F-70-11` - a legitimate prevented-planting year emits `INSURANCE_FRAUD`.
- Fix sketch: Settle items due on or before today; route the unpayable premium share through `postUncoveredObligation`; emit a neutral notice when a prevented-planting payment exists.
- Acceptance: A skipped Night still settles the indemnity next pass; a cash-poor farm carries a payable instead of negative cash; a prevented-planting year is not labelled fraud.
- Priority: P2 - localized, but the fraud notice and negative cash are user-visible.

## Cross-cutting root causes
- Caller-trusted evidence at money gates - K1, K10, K12: claims settle from caller or global inputs rather than recorded, asset-bound losses.
- Guard per entry point instead of in the shared helper - K2, K3, K14: lien and unit checks live in some outlets/paths and not others.
- Two authorities for one number, one dead - K3, K5, K8, K19: premium, draw limit, forecast, severity and stock formulas are duplicated and drift.
- Canonical state written outside its derivation - K11, K13: ids from array length, day-only time keys, overlays recorded as closes.
- Unprovenanced constants drive price - K4, K9, K15: energy move, benchmark reference, seasonal/volatility/report literals.
- Observability re-derived by hand - K18 (and the K5 readout) drifts from the engine it describes.

## Backlog overlap hints
- Insurance guarantee, indemnity and settlement - likely overlaps CORE_BACKLOG modules: insurance-engine, insurance, finance-night, calibrated-finance.
- Premium and APH authorities - likely overlaps CORE_BACKLOG modules: insurance, insurance-engine, calibrated-finance.
- Lien and warehouse collateral - likely overlaps CORE_BACKLOG modules: lender, finance-credit, markets (sale paths), livestock sales.
- Macro/input coupling and supply shocks - likely overlaps CORE_BACKLOG modules: input-market, supply-shocks, markets.
- Market price generation, reports and spikes - likely overlaps CORE_BACKLOG modules: markets, market-system, market-rhythm.
- Forecast lifecycle - likely overlaps CORE_BACKLOG modules: info-economy, marketing-plan, observe.
- Options margin and pricing - likely overlaps CORE_BACKLOG modules: options, market-system, advanced-systems.
- Observability slices - likely overlaps CORE_BACKLOG modules: observe, observe-views, market-rhythm.
- Resting orders - likely overlaps CORE_BACKLOG modules: markets (registry), market-system, record-state.

## Context notes
- Richest audits: revenue-protection-guarantee (12 findings, the chunk's only Critical), warehouse-receipt-collateral (8, H3 M3 L2), supply-shock-pricing (7), prevented-planting-indemnity (6), price-forecast (6).
- All 12 audits state runtime was not re-probed; every finding is source-verified against the current tree. Magnitudes quoted are arithmetic from source, not observed runs.
- Resolved in current source and not re-reported - do not re-plan: price-spike F04-1 (`duration_ticks: 4`) and F04-4 (lifecycle notices on any phase); report-day F02-1 (report updates base prices) and F02-3 (band defaults from `MARKET_REPORTS`, unknown report throws); seasonal F01-2 (`BASE_PRICES_CENTS` derived from profiles); report-day F02-4 is invalidated.
- Duplicate finding ids across audits: `NEW-01` exists in report-day (close overwrite), seasonal (unit mismatch) and supply-shock (duration draw) - unrelated defects; `F69-xx`, `F-70-xx`, `F-71-xx`, `F68-xx` number per audit family. Always qualify by audit name.
- Owner decisions needed: whether supply shocks are input-only by design (SS-1); whether severity is display-only (SS-2/SS-6); whether the RMA premium table is producer share or gross (F-70-03); whether pledged NAV priority is implemented or the claim corrected (F-71-07); whether unharvested acres need an appraisal (F-70-01).
