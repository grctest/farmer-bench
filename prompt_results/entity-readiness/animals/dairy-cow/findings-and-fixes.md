# Findings and fixes - dairy cow

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** unless noted. No runtime probe was run.

## D-F1 (DC-01) - Dry-off has three authorities: 200, 245 and 305 days (High)

- Evidence: `src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue` and `src/farmbench/engine/dairy-operations.ts#shouldDryOff` use 245 (`305 - 60`). `#dryOffEconomics` is eligible from day 200. `#dairyReplacementValuation` and `#cullClassForHerd` treat day 305 as the dry/lactation horizon, and `woodLactationYieldLbPerDay`/`lactationCurveFraction` run to 305. `livestock-breeding.ts#advanceHerdGestation` pins a dry unbred cow back to 245 every Night.
- Impact: an agent can dry off 60-105 days early or keep milking a dry cow; the dry period is not 60 days when the calving interval exceeds 305 days (a 60-day voluntary wait plus 283-day gestation puts calving near day 343, i.e. a ~98-day dry period).
- Fix: export one `DAIRY_DRY_OFF_LACTATION_DAY` from `calibrated-livestock.ts`; make `shouldDryOff`, `dryOffEconomics`, replacement valuation, cull classification and the curve horizon read it (or better, derive dry-off from `calvingDueDay - 60`). Remove the day-305 comment in `livestock-tick.ts`.
- Regression: positive - a cow at the shared threshold reports dry-off due from the tool, the tick and the cull readout; negative - a cow one day short is milked and not culled as dry.

## D-F2 (DC-02) - SCC limit split: 400k live gate vs 750k calibrated reject (High)

- Evidence: `src/farmbench/engine/dairy-operations.ts#milkAndBlock` is called with `sccLimit: 400` from `registry-livestock.ts` (collect) and `registry-livestock-sales.ts` (sale); `MILK_SCC_THRESHOLDS.limit = 400`. The settlement authority `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` rejects only at `sccRejectCellsPerMl 750_000` and prices the 350-500k band. `herdWelfare` and `livestock-detail-tick` also read the 400 table.
- Impact: milk at 400-750k SCC is dumped although the calibrated table would settle it (possibly at zero adjustment); the advertised 750k rejection is shadowed at collection, and the welfare "high SCC" line disagrees with settlement.
- Fix: keep one exported SCC band table in `dairy-operations.ts` derived from `CALIBRATED_DAIRY`; call `milkAndBlock` with `sccLimit: CALIBRATED_DAIRY.sccRejectCellsPerMl` (or remove the duplicate limit and let `milkOutletBlock` decide); have welfare and the detail tick read the same table.
- Regression: positive - a 400k SCC lot prices identically in the dairy readout, welfare and settlement; negative - 100k SCC earns the +40¢/cwt premium and 750k is rejected at both collect and sale.

## D-F3 - Milk base price 42¢/lb is ~2.2x the calibrated Class III (High)

- Evidence: `catalog/data/products/livestock.json` `milk` is `42¢/lb` with note "$19/cwt anchor ~42c/lb"; 42¢/lb = $42/cwt, while `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt` is 1750-1950 ($17.50-19.50/cwt, ~18.5¢/lb midpoint). Settlement takes the catalog quote as the base and multiplies by the component/SCC multiplier; the Class III value is only used to normalize adjustments (`MILK_CLASS_III_BASE_CENTS_PER_CWT`).
- Impact: milk revenue per cow-day is roughly double the calibrated intent, which can make an otherwise marginal dairy look profitable and distorts cull-vs-milk decisions. The note's arithmetic is also wrong.
- Fix: price milk from the Class III base (or change the catalog to ~19¢/lb) and correct the note; assert the catalog quote is within the calibrated band in a catalog test.
- Regression: positive - a reference-component lot settles at the Class III midpoint; negative - a caller price key cannot move the base.

## D-F4 - Treatment withdrawal defaults mix ticks with days/hours (Medium)

- Evidence: `src/farmbench/engine/livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` declares `defaultWithdrawalTicks`: mastitis-antibiotic 96, oral antibiotic 48, LA injectable 72, wormer 48. At four ticks/day these are 24, 12, 18 and 12 days. `CALIBRATED_LIVESTOCK.ANTIBIOTIC_WITHDRAWAL_DAYS` (injectable 18-28 d, medicated feed 5-7 d, milk discard 72-96 h) is re-exported by `livestock-reportable.ts` but never used to derive them. `manage_dairy action=treat_mastitis` books 16 ticks (96 h) for the same mastitis-antibiotic product.
- Impact: the same treatment blocks milk for 4 days through one tool and 24 days through another; medicated-feed withdrawal is ~2x the calibrated band. An agent cannot know which clock is authoritative.
- Fix: derive label ticks from `ANTIBIOTIC_WITHDRAWAL_DAYS` per product/route with separate meat and milk clocks; make both mastitis paths share one record builder.
- Regression: positive - the two mastitis entry points yield the same `withdrawalTicksRemaining`; negative - a caller-supplied shorter `withdrawalTicks` is refused.

## D-F5 - `herdWelfare` ignores tank and dairy bedding state (Medium)

- Evidence: `src/farmbench/engine/livestock-welfare.ts#herdWelfare` scores dairy SCC and mastitis but never reads `tankTempC`, cooler state or bulk-tank occupancy; the bedding score applies only to `layer`/`broiler` (`isLitter`), although `dairy-operations.ts#mastitisRiskFromBedding` reads dairy bedding staleness.
- Impact: a warm tank or stale dairy bedding can crater milk and raise mastitis while the welfare premium and processor-acceptance floor barely move.
- Fix: add dairy tank-temperature and bedding components to the welfare index, sourced from the same persisted fields the mastitis helpers read.
- Regression: positive - a 9 °C tank lowers the welfare score; negative - fresh bedding at 3 °C leaves it unchanged.

## D-F6 - Live heat-intake path passes temperature only (Medium)

- Evidence: `src/farmbench/engine/livestock-tick.ts` calls `heatIntakeFactor(runWx.tMaxC)` for the layer baseline; no live caller supplies `relativeHumidityPct`, `airflowHours`, `densityRatio` or `waterAvailable`, although `livestock-ration.ts#heatIntakeFactor` supports all four.
- Impact: cooling, ventilation and water interventions cannot change the intake response in the live tick, contradicting the advertised "consumes persisted temperature, cooling and water".
- Fix: thread the persisted humidity, housing airflow, density ratio and water availability into the live call.
- Regression: positive - a hot humid day with water available yields more intake than the same day without water; negative - a cool day returns 1.

## D-F7 - Warm-tank dump share applied twice to the same milk (Medium)

- Evidence: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` multiplies accrued milk by `(1 - tankDumpShareValue)` every tick; `registry-livestock-sales.ts#sellLivestockProduct` multiplies revenue by `(1 - dumpShare)` again at sale (`tankDumpShareApplied`).
- Impact: milk produced and sold while the tank sits in the 4-9 °C band is discounted twice; the two discounts have no shared once marker.
- Fix: apply the dump share in one place (preferably at sale, since production already records the persisted tank temperature) or record the applied share on the lot and skip it at sale.
- Regression: positive - a 6.5 °C tank yields the same total discount as one application; negative - a 3 °C tank pays full price.

## D-F8 - Dairy has no calibrated lifecycle baseline (Medium)

- Evidence: `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` has no `dairy_cow` entry and `#ENGINE_SPECIES_TO_CALIBRATED` does not map it, so `calibratedFeedConversionRatio('dairy_cow')` is `undefined`; the growth curve's 6.5 FCR is the only fallback, and `feedForGainKg`, `survivorsAfterDays`, `manureForDays` cannot be called for dairy.
- Impact: dairy misses the calibrated mortality/FCR/manure baseline used by every other species; projections and the growth path can disagree if the fallback changes.
- Fix: add a dairy baseline (FCR 6.5, the published mortality, 25 kg/day manure) and the species mapping.
- Regression: positive - `calibratedFeedConversionRatio('dairy_cow')` equals `SPECIES_GROWTH_CURVES.dairy_cow.feedConversionRatio`; negative - an unknown species still returns `undefined`.

## D-F9 - Catalog 25 units/day vs live Wood yield (Medium)

- Evidence: `animals.json` `daily_product_units_per_head 25` for dairy is not used by `#productUnitsPerHead` (the dairy branch computes the Wood curve: 92.5 lb/day at peak). The catalog value is what a reader sees when inspecting the species.
- Impact: the catalog understates dairy output ~3.7x at peak, so agents reasoning from the catalog mis-plan tank space, feed and revenue.
- Fix: make the catalog value the off-peak reference or remove it for dairy, and publish the curve-derived expectation in the guide (it already publishes the peak band).
- Regression: positive - the guide's expected daily units agree with the curve at the peak band; negative - a non-dairy species still uses its catalog units.

## D-F10 - Wood 305-day total below the published RHA band (Low)

- Evidence: integrating `woodLactationYieldLbPerDay` at the 92.5 lb peak gives ~23,453 lb over 305 days (computed arithmetic); `CALIBRATED_DAIRY.rollingHerdAverageLbPerYear` is 24,500-26,500.
- Impact: per-cow output is 4-11% below the RHA target; RHA is a herd rolling average, so it is not a strict contradiction, but the curve is calibrated short.
- Fix: rescale the Wood `a` parameter or the peak target so the 305-day integral lands in the RHA band, and add a test pinning the integral.
- Regression: positive - the integral is inside the band; negative - day-0 and day-305 yield remain 0.

## D-F11 - Full-dump ledger memo nets to zero and moves no cash (Low)

- Evidence: `livestock-tick.ts` posts debit `losses` / credit `livestock_sales` for `dumpedMilkLossCents`.
- Impact: income and expense rise by the same amount, so profit and NAV are unchanged by the posting; only the destroyed product units carry the loss. The memo can mislead a reader into thinking a valued loss was booked.
- Fix: either post the loss against the inventory/product value actually removed (debit losses / credit inventory) or drop the memo and disclose the destroyed units in the notice.
- Regression: positive - a full dump reduces NAV by the destroyed milk value once; negative - a 3 °C tank posts nothing.

## D-F12 - Stale day-305 dry-off comment (Low)

- Evidence: `src/farmbench/engine/livestock-tick.ts` comment "at day 305 the cow dries off" while the code calls `dairyDryOffDue` (245).
- Fix: update the comment to the shared constant.
- Regression: documentation-only.

## D-F13 - Purchased dairy cattle carry no age or maturity (High)

- Evidence: the `dairy_cow` catalog row has no `purchase_age_days` and no `adult` flag, so `buyLivestock` computes `ageDays = undefined` and never writes `daysSinceBirth` (`registry-livestock-sales.ts` lines 1972-1983, 2236). The tick then falls back to the growth curve's **wean** weight (180 kg, `CALIBRATED_START_WEIGHT_KG`), and `livestock-detail-tick` seeds individuals at a default 30 days. The breed handler defaults an undefined age to the window minimum (`registry-livestock-husbandry.ts` line 326, `herd.daysSinceBirth ?? readinessWindow.minAgeDays`) and skips the rebreeding gate when `daysSinceBirth` is undefined (lines 274-294), and the dairy cull branch reads age 0, so the 2,190-day aged cull and the 450-day breeding minimum never actually bind a purchased cow. Weaning eligibility also reads the herd's (dam) `daysSinceBirth`, not the calf's.
- Impact: a 200,000¢ "Dairy cow" arrives as a 180 kg juvenile, can be bred on day 0 despite `BREEDING_WINDOWS.cow.minAgeDays = 450`, and is culled at juvenile weight; the 40 -> 680 kg growth curve is only nominally exercised.
- Fix: give the dairy animal catalog a purchase age (or an `adult` flag) so `daysSinceBirth` is persisted at purchase, keep the breed gate unconditional on a persisted age, and track calf age separately at weaning.
- Regression: positive - a purchased cow starts at the adult weight/age band and cannot be bred before 450 days; negative - a bred purchase with `daysBred` still seeds a due date.

## Resolved / historical (do not re-report)

- `recordWelfareReputation` has a live caller in the processing sale path (prompt notes; not re-probed).
- `heat-stress conception authority` is resolved via `thiConceptionPenalty` inside `gestationLossProbability` (prompt notes; not re-probed).
- `WELFARE_MINIMUM_STANDARD` is exported and applied in `livestock-health.ts` gates.
- `headWeightedTankTempC` is consumed by `bulkTankObservation`, which observation and sale read.
