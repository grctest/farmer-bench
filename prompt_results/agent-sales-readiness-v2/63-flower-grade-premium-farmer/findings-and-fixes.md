# Findings and fixes - 63 flower-grade-premium farmer

Evidence standard for this file: every finding cites a file/symbol pair with its live-caller chain, or a fixed-seed probe result. Probes were run with the in-repo engine and dispatcher on the opening state (`bun -e`, no test suite); the sale path draws no RNG, so `--seed 1` is the run convention and the demand cap was separately probed at published `weatherSeed` `1` and `2`. No 365-day run was executed: the operator forbids the test suite for compute reasons, and the first whole-field harvest makes a full year impossible anyway (F63-01).

Verdict: **NOT READY - the flower loop does not work end-to-end.** The grade ladder is real and single-sourced, and grade haircuts reach settlement through the lot's booked value, but the observation crashes on whole-field flower lots, the florist standing premium never becomes cash, and the dedicated cull buyer cannot buy culls.

## Severity-ranked findings

### F63-01 - CRITICAL - whole-field flower lot crashes the observation (dead-end/crash)

- Evidence: `observe.ts#buildObservation` (4013) -> `observe-views.ts#buildObservationTail` (4896) -> `observe-views.ts#buildSalesObservationSlices` (1248; quote at 1315) -> `markets.ts#spotQuoteForLot` (843; throws at 858-861) -> `market-sale-paths.ts#bushelOnlyLotBlock` (287). Probe: a `FL-WO-0001` bunch in inventory throws `ToolInputError NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches`; a zoned `L-...` lot throws too once one opening lot is gone.
- Effect: `get_observation` returns a validation error and the per-round prompt build (`providers/prompt.ts#buildDayPrompt` -> `cachedObservation`) throws out of `runProviderDay`; `season/attempt.ts` (591, 794) records the attempt as a non-rankable `harness_error`. No cash, NAV, receivable or standing effect - the run just ends.
- Fix: in `buildSalesObservationSlices`, skip `isFlowerLot(lot)` or quote it through the bunch channel with `allowOrnamental: true` and the florist standing; make `spotQuoteForLot` return a typed `NON_BUSHEL_LOT` record instead of throwing for ornamental lots; never let one lot kind abort the whole observation.

### F63-02 - HIGH - florist standing premium is computed but never payable (advisory-only)

- Evidence: `market-channels.ts#sell_direct` reads standing (961), scales the channel price with `direct-channels.ts#directSalePriceCents` (1192-1196), then passes it as `marketPriceCentsPerUnit` to `market-sale-paths.ts#settledLotPriceCents` (1204-1222), whose cap (681-708) pays `min(bookPerUnit, gradeAdjustedQuote)`. Flower book is `base × (1-d) × f` with `f <= 1` (`crop-completion.ts` 1585-1590; `labor.ts#flowerCutHoursValueFactor` 207-215 clamps to 0.5), while the quote is `base × (1 + premium×standing/100) × (1-d)` with `premium >= 0`. Probes: `price 325` at standing 50 and 100 (book 325); `price 650` at standing 50 and 100 (book 650); `price 709` vs `738` only when the book value is removed.
- Effect: the only positive-premium flower channel pays the harvest book, so on-time delivery and standing (which the tool does persist, 50 -> 52) cannot raise proceeds. `settle_florist_demand` does not read standing at all.
- Fix: pass `bookValueIsCostBasisOnly: isFlowerLot(lot)` from `sell_direct` (or re-book flower lots at the graded market quote at harvest); pass `counterpartyScore: getBuyerStanding(state, 'florist_direct').score` into `settleFloristDemand`'s `settledLotPriceCents` call; publish `standingScaledPremiumPct` in `get_market_channels`.

### F63-03 - HIGH - the dedicated cull buyer cannot buy culls (dead/missing)

- Evidence: `catalog/data/markets/markets.json` `flower_cull` has `accepted_grades: ["cull"]`; `direct-channels.ts#channelAcceptsGrade` (58-68) returns true; `market-channels.ts#sell_direct` then calls `food-safety.ts#lotConsumptionBlock` (895-921), and `food-safety.ts#UNSOUND_LOT_GRADES` (530-539) contains `'cull'`, so `lotGradeHoldQuarantineBlock` (590-625) returns `UNSOUND_LOT` with `enablingTool: sample_lot`. Probe: `flower_cull` -> `UNSOUND_LOT`, cash +0, 100 bunches left. The only cull exit is `florist_direct` -> `flower-enterprise.ts#disposeFlowerLot` (680-745) at 25c/bunch.
- Effect: the cull tier of the ladder has no market outlet; the catalog channel and its unit test (`tests/unit/flowers.test.ts:198`) assert a pure helper that the live path contradicts.
- Fix: remove the generic `'cull'` from `UNSOUND_LOT_GRADES` or exempt ornamental cull lots in `sell_direct` so `flower_cull` can settle; if the block is intentional, add a regrade/sample path that can clear a cull flower lot and name it in the refusal.

### F63-04 - HIGH - demand settlement ignores standing and culls leftovers on a partial sale (dead path/notice-only)

- Evidence: `flower-enterprise.ts#settleFloristDemand` (470-671) prices at `marketPriceForLot` (539-545) with no channel premium and no counterparty score, then marks every unsold bunch of a partially taken lot `cull` (583-613). Probe: 10 of 100 bunches sold -> `revenue 3250`, `culled 90`, leftover 90 at grade `cull`, identical at standing 50 and 100; the culled leftovers then hit F63-03 at the cull buyer.
- Fix: price with the florist standing/premium, and only cull leftovers when the request covers the lot or the grade has actually decayed; otherwise leave them saleable.

### F63-05 - MEDIUM - same grade books at half value on the whole-field path (silent default)

- Evidence: `crop-completion.ts#applyFlowerHarvestCompletion` (1585-1590) multiplies by `flowerCutHoursValueFactor` (`labor.ts` 207-215, min 0.5), while `crop-zone-commit.ts` zoned harvest (1384-1390) uses `valueFactor` default 1. Probe: identical `florist_a` bunch settles at 325c whole-field vs 650c zoned.
- Fix: one shared flower-lot booking helper for both harvest paths.

### F63-06 - MEDIUM - specialty outlet forks the flower grade authority and lets a caller "upgrade" a cull (caller-supplied grade)

- Evidence: `tools/registry/markets-specialty.ts#settle_specialty_contract` reads `lot.grade` (fallback `'grade_1'`) and calls `specialty-contracts.ts#contaminationDowngrade` with caller-supplied `input['contaminated']` (1255-1262). `contaminationDowngrade` appends `_downgraded` (219-224), an unknown table key, so `market-sale-paths.ts#settledLotPriceCents` falls to `DEFAULT_GRADE_DISCOUNT` 0.05 - below `florist_c` 0.22 and `cull` 0.65. The florist programme is catalog-defined for both flower crops (`specialty-contracts.ts` 996-1028).
- Effect: a cull/c-grade bunch declared contaminated prices *better* than its stored grade, and a lot whose grade lives only in the flower-quality snapshot defaults to `grade_1` (0% haircut).
- Fix: use `flower-quality.ts#persistedFlowerSaleGrade` for flower lots, derive `contaminated` from state rather than the caller, and make unknown-grade lookup fail closed to the worst flower rung.

### F63-07 - MEDIUM - flowering-heat grade loss never receives hot days (dead code)

- Evidence: `flower-quality.ts#flowerHarvestGrade` (56-67) reads `floweringHotDays`, but no `harvestQualityOverlay` caller passes it: `crop-completion.ts` (1447-1457), `crop-zone-commit.ts` (1034-1045), `crop-completion-harvest.ts` (886-900), `observe-views.ts` (3059-3073). `floweringHotDays` only reaches the kill gate (`crop-zones.ts` 755 -> `crop-kill-gates.ts` 146-181).
- Fix: pass `stand.floweringHotDays` into both flower harvest overlays, or delete the unused branch and the doc claim.

### F63-08 - MEDIUM - `settle_florist_demand` silently ignores caller `grade` (silent ignore)

- Evidence: `tools/registry/diversification.ts` ignored list (619-625) covers headroom/cap/price keys only; dispatcher probe with `grade: 'florist_a'` returned `ignoredArgs: ["priceCents"]` only.
- Fix: echo `grade`/`gradeId` in `ignoredArgs` or reject them; the engine grade must stay `persistedFlowerSaleGrade`.

### F63-09 - MEDIUM - sale tools' provider schemas omit their own business arguments (tool wiring)

- Evidence: `tools/registry.ts#mutationToolArgKeys` (392-413) keeps only description words, so `sell_direct` advertises no `crop`, `quantity`, `qty` or `lotId`, and `settle_florist_demand` no `cropId`/`quantity`. Text-mode dispatch still accepts them through the broad validation schema; a native function-calling model sees a call it cannot express.
- Fix: add required alternatives in `REQUIRED_TOOL_ARGS` or hand-write the schemas; at minimum name the arguments in the tool descriptions.

### F63-10 - LOW - sales read prefers the snapshot grade over the stamped lot grade (read/settle divergence)

- Evidence: `observe-views-slices.ts` (262-277) publishes `flowerGrade: flower?.grade ?? lot.grade`, while `flower-quality.ts#persistedFlowerSaleGrade` (235-250) prefers the stamped `lot.grade`. A lot stamped `cull` with a stale `florist_a` snapshot reads A but settles cull.
- Fix: use `persistedFlowerSaleGrade(lot)` in the slice.

### F63-11 - LOW - `flowerLotGrade` is a dead helper that emits an unparseable grade (dead code/silent default)

- Evidence: `flower-quality.ts#flowerLotGrade` (225-230) returns `${cropId}:${grade}`; it has zero callers, and `isFlowerGrade` cannot parse its output, so wiring it would silently regrade the lot to `cull`.
- Fix: delete it or return the bare ladder grade.

### F63-12 - LOW - flower haircuts have no machine-readable provenance (provenance)

- Evidence: the four values are engine literals in `grade-discounts.ts` (63-66) with a "provisional" comment only; `catalog/provisional.ts` and `catalog/source-register.ts` have no flower-grade row (only `flowering-heat-threshold-c`), and there is no calibration band. `get_quality_schedule` (`quotes.ts` 368-422) publishes the numbers without their confidence.
- Fix: add a provisional-register row, source binding and calibration band for the flower ladder, and publish the confidence beside the table.

### F63-13 - LOW - a cull lot sent to the florist channel is destroyed in full, not refused (agent trap)

- Evidence: `market-channels.ts#sell_direct` (704-740) -> `disposeRefusedLotForForcedSale` (209-261) uses the whole `lot.quantity`. Probe: a 10-bunch request on a 100-bunch cull lot disposed 100 bunches and charged 2,500c.
- Fix: dispose only the requested quantity, or refuse with an enabling tool pointing at `flower_cull`/paid disposal.

### F63-14 - LOW - florist buyer standing is not observable before the first sale (orientation)

- Evidence: `markets.json` gives `florist_direct` `buyer_contact_id: "elevator-staff"`, but `sell_direct` keys standing on the channel id `florist_direct` (`buyer-standing.ts#standingKeyForBuyer` 62-79), and `get_market_standing` (`market-channels.ts` 439-461) only echoes the persisted map, which has no florist entry until a sale writes one. `get_market_channels` (`quotes.ts` 346) publishes the raw premium only.
- Fix: publish the resolved florist standing (default 50) and its scaled premium in `get_market_channels`, and align the catalog contact identity or add a standing alias.

### F63-15 - LOW - Night expiry notices read the snapshot grade, not the sale grade (clock/read divergence)

- Evidence: `flower-enterprise.ts#advanceFlowerEnterpriseNight` (980-1036) tests `quality.grade === 'cull'` (1005), while settlement uses `persistedFlowerSaleGrade`. A lot stamped cull with a non-cull snapshot gets no `FLOWER_EXPIRED` notice.
- Fix: use `persistedFlowerSaleGrade(lot)`.

## What works (do not regress)

- One canonical haircut table: `grade-discounts.ts#GRADE_DISCOUNTS`, forwarded identically by `market-sale-paths.ts`, `elevator.ts` and the quality-schedule tool; `GRADE_MULTIPLIERS` is derived from it, and an unknown grade takes a haircut (0.95), never a premium.
- Grade truth is stamped from persisted stand quality at both whole-field and zoned harvest and read by `persistedFlowerSaleGrade`; a caller `grade`/`premiumCents` on `sell_direct` is echoed as ignored and the stored grade is used.
- `settledLotPriceCents` never lifts a zero quote with a booked value, and applies reputation once after the grade floor.
- `hold_flowers` is a real cooler-capacity-gated write with caller setpoints echoed as ignored.
- The honey A/B/C/processing ladder is the working nearest analog: `apiary-quality.ts#honeyGrade` stamps a grade, and `buyerChannelGate` -> `registry-livestock-sales.ts` (1229) multiplies the settled honey revenue by the standing multiplier.
