# Findings and fixes

Severity: **High** = can lead an agent to a materially wrong sale/value decision or settles inconsistently; **Medium** = reachable but wrong, missing or unobservable; **Low** = provenance/evidence/contract debt.

Every finding names a file/symbol pair with its live-caller chain, or a fixed-seed (`seed: '1'`) dispatcher probe result.

---

## F1 (High) — `get_elevator_matrix` preview is not the settlement it previews

- **Where:** `src/farmbench/tools/registry/logistics.ts` L873–881 (`buildSettlementTicket` inside `getElevatorMatrix`), fed by `logistics.ts#rankHaulDestinations` → `engine/elevator.ts#elevatorBuyerAlternatives`.
- **Observed (seed 1, 1,000 bu corn, 20%, value 500 c/bu):** matrix `settlementCents: 439,000` (gross 469,000, drying −30,000, top dest `coop_contract`) versus actual `settle_elevator` `settlementCents: 337,663` (shrink 67.5 bu, drying 40,000). The matrix omits scale shrink and the high-moisture grade haircut, and passes `gradeDiscountCents: chosen.discountCents` where `discountCents` is the *moisture* discount (`elevator.ts` L539–544, L630–632, deliberately not charged at L658–660).
- **Why it matters:** this is the only pre-sale ticket an agent can read. It overstates net by 101,337 c (23%) and can make a loss-making sale look profitable.
- **Fix:** extract the shrink/drying/grade resolution from `settle_elevator` (`logistics.ts` L1636–1913) into `elevatorTicketPreview(state, lot, dest, catalog)` in `engine/elevator.ts`, and use it in both `getElevatorMatrix` and `settle_elevator`. Delete the `gradeDiscountCents: chosen.discountCents` line.

## F2 (High) — The same wet lot is charged different drying fees by different outlets

- **Where:** `tools/registry/logistics.ts` L1658 (hard-coded `8` c/bu/point) vs `tools/registry/markets-tool-sell-spot.ts` L548–555 (catalog midpoint), `engine/market-system.ts` L1654–1661 (midpoint), `engine/marketing-contracts.ts` L1266–1273 (midpoint). The helper itself is `engine/elevator.ts#elevatorDryingFeeCents`.
- **Observed (seed 1, same 1,000 bu / 20% corn lot):** `settle_elevator` drying `40,000 c`; evening `sell_spot` drying `30,000 c`. For wheat (catalog fee `null`), a 1,000 bu / 15% lot paid `12,000 c` at the elevator versus `8,000 c` at spot (shrink 0 on both).
- **Fix:** add one resolver `elevatorDryingRateCentsPerBuPerPoint(profile)` in `engine/elevator.ts` and call it from every outlet; remove the literal `8` at `logistics.ts` L1658. Add a parity test across outlets.

## F3 (Medium) — Drying estimate hides the dominant cost (fuel)

- **Where:** `tools/registry/storage.ts#estimateStorage` L2209–2214 and returned data L2298–2337; fuel is priced only at execution through `engine/drying.ts#dryerFuelCostCents`.
- **Observed (seed 1):** `manage_storage action=estimate` returned `dryingCostCents: 6,000`, `fuelGallons: 100` and **no fuel-cent field**; the actual `dry_batch` charged `6,000 + 51,165` fuel = 57,165 c (89% fuel).
- **Fix:** add `fuelCostCents: dryerFuelCostCents(estimate.fuelGallons)` and `totalCostCents` to the estimate payload, and publish a `dry_vs_wet` comparison row.

## F4 (Medium) — `sell_spot` does not credit `dryingFeePaidCents`, so drying is billed twice

- **Where:** `tools/registry/markets-tool-sell-spot.ts` (drying fee computed L543–556, passed to `sellSpotLot` L769–785) vs `tools/registry/logistics.ts` L1646–1663 (credits it). Writer is `engine/drying.ts#dryGrainLot` L818–823.
- **Observed (seed 1, dried to 16%):** after paying 6,000 c at `dry_batch`, `settle_elevator` charged a residual `1,616 c`; `sell_spot` charged `5,712 c` with no credit.
- **Fix:** move the already-paid-drying credit into `sellSpotLot` (or a shared pre-sale helper) so every outlet applies it once; cap the credit at the fee actually charged.

## F5 (Medium) — Published moisture-discount helpers never reach a settlement; the buyer-terms seam has no writer

- **Where:** `engine/harvest.ts#moistureDiscountCents` (only caller `#moistureSettlementPreview` L1028; consumed by `observe-views.ts` L1311 and `logistics.ts` L1918); `engine/elevator.ts#elevatorBuyerAlternatives` (`discountCents` reported, not deducted); `tools/registry/logistics.ts#engineBuyerTermsOverrides` L324–345 reads `extendedSystems.marketSalePaths.buyerTermsOverrides`, which nothing writes.
- **Observed (seed 1):** `settle_elevator` returned `moistureDiscountPreviewCents: 46` (standard = gate 15%) while charging 67.5 bu shrink + 40,000 c drying; the observation preview for the same lot computes `41 c` (standard 15.5%); `get_elevator_matrix` returned `discountCents: 0` for every buyer at 20% moisture.
- **Fix:** either charge one moisture-discount authority in `sellSpotLot`/`settle_elevator`, or relabel both helpers `advisoryOnly: true` / `settlementInput: false`, remove them from sale-facing observation, and correct `lat.md/crops.md`. Delete the `buyerTermsOverrides` read or add a writer + invariant.

## F6 (Medium) — Scale shrink is unpriced for five of nine grain/oilseed profiles

- **Where:** `catalog/data/grain-handling.json` (`elevator_shrink_pct_per_moisture_point: null` for winter wheat, oats, barley, sorghum, dry bean); consumed by `tools/registry/logistics.ts` L1664–1681 via `engine/elevator.ts#elevatorScaleShrink`.
- **Observed:** a wet wheat lot above the 13.5% gate pays a drying fee but has `shrinkPct: 0`, so the elevator pays full wet bushels. Barley partly compensates via `engine/crop-quality.ts#barleyMoistureDockCentsPerBu`; wheat/oats/sorghum/dry bean have no equivalent.
- **Fix:** publish a shrink rate per profile, or derive it from dry-matter conservation when null; assert non-null for every grain/oilseed row in catalog validation.

## F7 (Medium) — Zoned harvest pre-applies a hardcoded grade dock that disagrees with the canonical table

- **Where:** `src/farmbench/engine/crop-zones.ts` L1356–1382 (`dockRate` 0.12 for `sample`, 0.06 for `high moisture`) versus `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (`sample` 0.15, `high moisture` 0.12). The sale then applies the canonical grade again through `engine/drying.ts#effectiveGradeForLot` → `engine/market-sale-paths.ts#settledLotPriceCents`.
- **Observed:** a zoned high-moisture lot is minted at a 6% lower book value than a whole-field lot and can still take the 12% grade haircut at sale; the book cap decides which one binds. Zoned `sample` is docked 0.12 at mint versus the canonical 0.15.
- **Fix:** use `GRADE_DISCOUNTS` in `crop-zones.ts` (never a literal ladder), and do not pre-dock value at mint if the sale path owns the grade haircut; pick one settlement point.

## F8 (Medium) - No committed 365-day end-to-end evidence; the reference year harvests zero crop lots

- **Where:** `docs/reference/scripted-year-baseline.json` `attempts` (seeds 1/2/3, `harvestedCropLots: 0`); `src/farmbench/runner/scripted.ts` L571–595 (completion guard tolerates a weather-killed or stalled crop); `scripted.ts` L665–682 and L781–788 (the only moisture settlement evidence is a synthetic injected lot).
- **Observed:** all three full-year attempts complete with no harvested crop lots, so the wet-grain loop (harvest → dry/sell → haul → settle) has no committed season-level proof. The `grade_moisture_settlement` scenario proves cash (`43,691 c`) only from an injected 100 bu lot.
- **Fix:** add a scripted scenario that plants, harvests, hauls and settles a wet lot, and commit its cash/hash; extend `grade_moisture_settlement` to run dry and wet on cloned states and publish both nets.

## F9 (Low) — Published elevator helpers with no caller

- **Where:** `engine/elevator.ts#elevatorSettlementCents` (L296, only definition), `#selectElevatorBuyer` (L696, only internal self-call), `#storageCarryVsSpot` (L1042), `#binMixingDockageCents` (L364), `#ticketGradeDiscountCents` (L1179). All are reachable from public engine facets (`public/engine-markets.ts`).
- **Observed:** grep over `src/` finds no production caller for any of them. `elevatorSettlementCents` is already documented as legacy advisory; the others are not.
- **Fix:** either wire them (e.g. `storageCarryVsSpot` into a `store_or_sell` tool row, `binMixingDockageCents` into the observation dockage preview) or tag `@intentional-unwired` and drop them from the public facets.

## F10 (Low) — `settle_elevator` silently drops `discountCents`/`dryingCents` on the lot path

- **Where:** `tools/registry/logistics.ts` L1412–1432: those keys are read only in the no-lot calculator branch; with a lot they are neither honoured nor echoed, and `ignoredArgs` (L2108–2113) lists only `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`, `inspect`.
- **Observed (seed 1):** supplying `discountCents: 5,555` and `dryingCents: 6,666` with `lotId` returned `OK` with no mention of either; the ignored-argument policy's handler-surface check passes because the handler reads them on the other branch.
- **Fix:** echo them in `ignoredArgs` whenever a lot is supplied (or reject them), and record the branch in `AUDITED_TOOL_ARG_KEYS`.

## F11 (Low) — `get_elevator_matrix` handler branches are unreachable from its provider schema

- **Where:** `tools/registry/logistics.ts` L809–815 reads `bushels` and L889–892 reads `moisturePct`; the fallback schema for `get_elevator_matrix` (`tools/input-schema-fallbacks.json`) declares neither.
- **Observed (seed 1):** calling it with `moisturePct: 35` was rejected by the dispatcher with `VALIDATION_ERROR` ("must NOT have additional properties") while echoing `ignoredArgs: ['moisturePct']`.
- **Fix:** declare both keys in the schema (with bounds) or delete the handler branches.

## F12 (Medium) — `grainGradeAfterDrying`'s US No. 1 branch is unreachable for corn

- **Where:** `engine/crop-quality.ts#grainGradeAfterDrying` L2812–2830 returns US No. 1 only when `safeMoistureMaxPct` is supplied and moisture is inside it; the call sites pass it only for sorghum (`engine/drying.ts` L858–864, `tools/registry/storage.ts` L1320–1326 and L1594–1600, `engine/automation-effects.ts` L697–701 and L753–757).
- **Observed (seed 1):** corn dried to 13% (inside its published 13–15% safe band) still graded **US No. 2** and settled at 451 c/bu, not US No. 1 at 460 c/bu. The helper's own doc says a lot dried inside the safe band reaches US No. 1.
- **Fix:** resolve `safeMoistureMaxPct` from `grainMoistureBandsForCrop(lot.productId).safeMaxPct` inside `grainGradeAfterDrying` (or in one shared wrapper) instead of per call site and per crop; delete the sorghum special case.

## F13 (Low) — The default drying target overshoots the sale gate

- **Where:** `tools/registry/storage.ts#dryBatch` L1221–1223 defaults `targetMoisturePct` to `safe_storage_moisture_pct.min` (13 for corn) rather than the elevator drying gate (15).
- **Observed (seed 1):** drying 20% corn to 15% netted +367,226 c after the sale versus +337,663 c selling wet; drying to 13% netted +338,801 c, only 1,138 c above wet, because the extra fuel (70,119 c vs 51,165 c) and lost bushels (920 vs 941) bought no grade step.
- **Fix:** default to the lot's elevator drying gate when a sale is the intent, or require an explicit target and show the marginal trade-off.

---

## Checked, no defect

- `engine/elevator.ts#elevatorScaleShrink` and `#elevatorDryingFeeCents` reach paid bushels and net cash on the live `settle_elevator` path (`engine/markets.ts#sellSpotLot` L1040–1044).
- `engine/drying.ts#dryGrainLot` really mutates moisture/quantity/grade/value and `tools/registry/storage.ts#dryBatch` persists it and posts once-keyed costs.
- `engine/crop-quality.ts#grainGradeAfterDrying` has live callers (`drying.ts`, `tools/registry/storage.ts`, `engine/automation-effects.ts`).
- The authoritative ticket reconciles to posted cash or fails closed (`logistics.ts` L2007–2026).
- Caller price/basis/premium marks are ignored and echoed; the legacy no-lot calculator is explicitly `PREVIEW_ONLY`.
- `engine/elevator.ts#harvestIntakeCeiling` is consumed by work-order planning (`tools/work-order-planning.ts#harvestCeilingAdvisory` L570–599, called at `tools/registry-work-orders.ts` L2803).
- `engine/market-sale-paths.ts#settledLotPriceCents` applies the live barley/dry-bean moisture docks at every outlet.
- `engine/crop-completion.ts#estimateHarvestMoisture` (the calibrated field model) stamps the lot and is observable; `harvest.ts#drydownMoisture` is the preview-only flat-rate helper.
