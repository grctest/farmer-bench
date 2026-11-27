# The flower-cull-compost farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **unmarketable flowers are a grade-routing and disposal boundary, not a cash mint — cull stems must route to compost or waste duties and never settle through a sale tool**. The persona cuts stems, grades each lot, routes sound bunches to market and cull stems to a compost windrow or waste duty, and checks that no sale tool pays for the cull portion. Livestock nutrition and machinery are out of scope. Every finding is re-derived from current source; nothing was copied from earlier sweeps.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/crops.md#Crops and soil#Yield and harvest` (19–23) and `#Crop quality and rotation memory` (31–35), `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` (31–35), `lat.md/community-welfare.md#Community and welfare#Community standing#Food-bank donation outlet` (13–17), `lat.md/environmental-systems.md#Environmental systems#Waste handling` (19–25) and `#Manure storage and valorization` (39–43), `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` (25–29), plus `lat.md/validity.md`, `lat.md/validity-evidence.md` and `lat.md/agent-readiness.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `GRADE_DISCOUNTS`/`DEFAULT_GRADE_DISCOUNT` (`engine/grade-discounts.ts:19-56,64`), `settledLotPriceCents`/`qualityAdjustedPriceCents`/`gradeMultiplier` (`engine/market-sale-paths.ts:123-208,76-84,234-238`), `buildCompostPile`/`COMPOST_FINISHED_SHARE`/`COMPOST_TURNS_REQUIRED`/`COMPOST_CURE_DAYS` (`engine/manure-storage.ts:685-735,90,88,89`), `WASTE_DUTY_KINDS`/`WasteDutyKind`/`chargeWasteDuty`/`wasteStandingHit`/`expiredProductApplied` (`engine/waste-system.ts:77-89,63-74,157-175,328-333,268-273`), `lotConsumptionBlock`/`UNSOUND_LOT_GRADES`/`traceabilityComplete` (`engine/food-safety.ts:437,408-416,310`), `deriveDonationTransferId`/`resolveDonationLot`/`foodBankIntakeOf` (`engine/community.ts:253,262,240`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-10). No live model provider was invoked.
- Cross-tree keyword sweep: `florist`, `bunch`, `sunflower_flowers`, `ornamental`, `bouquet`, `wreath` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. There is no flower-cull grade, cull product, or flower-compost feedstock record anywhere.

## Verdict

**Not ready (pre-implementation source).** The disposal *machinery* is real for herd/manure and generic waste: compost windrows debitt stored feedstock and bound finished mass (`manure-storage.ts:685-735`), waste duties debit cash (`waste-system.ts:157-175`), and the donation outlet is safety-gated (`community.ts:354`, `food-safety.ts:437`). But a cull flower lot has no grade key (`grade-discounts.ts:19-56`), so it falls to the 5% default and **can settle cash** instead of being rejected; no compost path accepts flower feedstock; no flower-cull duty exists; and the waste-inspection standing hit is only written into a notice string (`automation.ts:318-365`). Critical gaps F-01/F-02; High gaps F-03/F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Lot grade, compost and waste reads exist; flower cull counts and cull grades are not observable. |
| 2. Grade routing | [stage-2-grade-routing.md](stage-2-grade-routing.md) | Grades are stamped by harvest and caller-forge closed; no cull grade is stamped for flowers. |
| 3. No cash for cull | [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md) | Zero-quote protection is real, but an unquoted cull grade defaults to 5% and settles. |
| 4. Compost boundary | [stage-4-compost-boundary.md](stage-4-compost-boundary.md) | Compost mass is bounded, but feedstock comes only from stored manure. |
| 5. Waste duty gate | [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md) | Generic duties debit cash; no flower-cull duty and the standing hit is notice-only. |
| 6. Donation boundary | [stage-6-donation-boundary.md](stage-6-donation-boundary.md) | Soundness gate is live, but a `florist_cull` grade is not in `UNSOUND_LOT_GRADES`. |
| 7. Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Disposal tools route; no flower-cull product, grade or feedstock record exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Ledger postings are real for analogues; no cull/compost flower counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- Harvest stamps grade on the lot at `crop-completion.ts:1991-2005` from `phiViolated`/`crackedDowngrade`/`maltingGrade`/`diseaseGrade`/`sproutGrade`/`quality.grade`/`harvestGrade`. `sellSpotLot` reads `effectiveGradeForLot(lot)` via `spotQuoteForLot` (`markets.ts:598-660`) and `settledLotPriceCents` (`market-sale-paths.ts:123-208`).
- `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) has no flower-cull grade; `DEFAULT_GRADE_DISCOUNT = 0.05` (`:64`) is applied by `gradeDiscountRate` (`market-sale-paths.ts:58-60`). `qualityAdjustedPriceCents` (`:76-84`) and `gradeMultiplier` (`:234-238`) therefore treat a flower cull as merely "slightly suspect", not unsellable.
- `settledLotPriceCents` returns a **zero payable price** when the grade-adjusted market quote is zero or negative (`market-sale-paths.ts:139-147`), and caps booked value at the graded quote (`:184-198`). A zero quote cannot be lifted by a caller mark or booked value.
- Compost: `buildCompostPile` (`manure-storage.ts:685-735`) requires `feedstockKg <= facility.levelKg` (`:699-703`), stamps `feedstockSpeciesId: dominantManureSpecies(state)` (`:719`, helper at `:399`), and bounds finished mass by `COMPOST_FINISHED_SHARE = 0.55` (`:90`, applied `:720-723`) with `COMPOST_TURNS_REQUIRED = 3` (`:88`) and `COMPOST_CURE_DAYS = 60` (`:89`).
- Waste: `WasteDutyKind` (`waste-system.ts:63-74`) has 11 kinds, none flower-cull; `chargeWasteDuty` (`:157-175`) posts `utilities`/`cash`; `wasteStandingHit` (`:328-333`) is computed by `wasteInspectionOutcome` (`:687-725`) but only interpolated into a notice at `automation.ts:318-365` — no standing state write.
- Donation: `lotConsumptionBlock` (`food-safety.ts:437`) checks hold, quarantine, `UNSOUND_LOT_GRADES` (`:408-416`) and traceability; the same gate is used by `community.ts:354` for the food bank. `scoring.ts:408-418` neutralizes donated standing points in NAV.
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all `profitable:false`) and 113 counterfactuals; none has `flower`, `compost` or `waste` in its id. Root `README.md:3` quotes different figures (F-11).
