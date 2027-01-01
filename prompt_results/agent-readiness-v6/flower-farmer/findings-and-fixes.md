# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/92-flower-farmer.md`.

Audit context: seed `--seed 1` (recorded, not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` with two 20-acre zones, 365-day horizon. Evidence class `source-verified` only; runtime behaviour was not re-probed.

Resolved items from the prompt (AUD-01 flower enterprise end-state, AUD-02's heat-rule half, FF-03 cull outlet, FF-04 cooler gate, AUD-03 `buyerStandingBlock`, HI-04 transplant crops) were re-checked at their current symbols and are not re-reported.

## Summary

| Id | Severity | Finding | Fixed by |
|---|---|---|---|
| FF-06 | Critical | Flower cooler capacity deadlocks the whole-lot holding gate at the opening field scale | `holdFlowers` / `flowerCoolerCapacityGate` partial-lot holding + multi-cooler build |
| FF-07 | Medium | Persisted `floweringHotDays` is never reset (cool-day zero dropped, non-final cut leaves it) | clear the telemetry key explicitly; reset on non-final flower cut |
| FF-08 | Medium | `harvestQualityOverlay` never passes `floweringHotDays` into `evaluateFlowerQuality` | pass the persisted counter into the flower grade |
| FF-09 | Medium | Flower alerts and `COOLER_FULL` point the agent at `sell_product`, which cannot sell raw crop lots | point at `sell_direct` / `settle_florist_demand` |
| FF-10 | Medium | `get_crop_guide` publishes the forage `per_cut` bulletin for flowers and hides the cut plan; no flower lever in `get_profit_levers` | flower bulletin + cut windows + coolers in the crop guide |
| FF-05 | Medium | No flower-specific NAV line; flower value rides shared inventory and growing-crop buckets (still open) | separate `flower` NAV bucket |
| FF-11 | Low | `detailedNavSync` is an exported zero-caller helper cited as the NAV anchor | wire a caller or drop the citation |

---

## FF-06 (Critical) — Cooler capacity deadlocks the flower loop at opening scale

**Where:** `src/farmbench/tools/registry/storage.ts#holdFlowers` (whole-lot capacity check at line ~1916), `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (lines 563–596, `!Number.isSafeInteger(requestedBunches) || requestedBunches > remainingBunches`), `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (2,400 `capacityBunches`), `src/farmbench/tools/registry/structures.ts#build_structure` (`flower_cooler` `DUPLICATE_STRUCTURE` guard on the fixed id), `src/farmbench/tools/registry-work-order-planting.ts` / `registry-work-order-harvest.ts` (zone-only fan-out), `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` (two 20-acre zones).

**Finding (source-verified):**
- The single buildable cooler holds `capacityBunches: 2400` and `build_structure` refuses a second cooler (`state.structures.some(item => item.id === 'flower_cooler') → DUPLICATE_STRUCTURE`). There is no cooler upgrade tool.
- The opening field `F-001` is 40 acres split into two 20-acre realism zones; planting and harvest are zoned (`planPlantFanout` / `planHarvestFanout`) so the smallest plantable/harvestable unit is **20 acres** (whole-field `acres` is refused unless it matches the zone acreage).
- Per-cut yield potential is `yield_ceiling (12,000 bunch/ac) / expected_cuts_per_year (4) = 3,000 bunch/ac` before soil/population/fitness multipliers (`crop-completion.ts#applyCropWorkOrderCompletion`). One 20-acre zone therefore yields on the order of **30,000–59,000 bunches per cut** at realistic cumulative quality.
- `applyFlowerHarvestCompletion` checks only the cooler's *existence* (`flowerCoolingGate`) before minting the bunch lot; it does not check capacity. `hold_flowers` then calls `flowerCoolerCapacityGate(state, lot.quantity)` with the whole lot quantity and refuses `COOLER_FULL` when it does not fit.
- Every flower sale outlet requires the lot to sit in a serviceable cooler: `sell_direct` (`flowerLotCoolingGate`), `settle_florist_demand` (`isHeldInCooler`), and the `flower_cull` disposition path. An unheld, uncooled lot has no sell or dispose path.

**Consequence:** After any realistic cut the agent is left with a multi-tens-of-thousands-bunch lot that no public tool can hold, sell, or dispose of. The only workaround is to shave the raw lot through `process_harvest_lot` at the grading bench's 300 kg/day (≈ 826 cut_flowers bunches/day), which would take ~36–70 days with no cold chain — beyond the 20-day cut windows and vase life. The core loop therefore cannot complete at the opening scenario's scale.

**Fix:**
- Allow `hold_flowers` to accept a partial bunch quantity (`quantity` int ≤ lot.quantity) and split the held portion into its own lot, or
- let `build_structure` add additional coolers (unique ids) / a cooler expansion, and/or
- size the cooler against the zone-scale harvest (e.g. ~60,000 bunches) and enforce the capacity gate at *harvest completion* so the order stays queued with an actionable `enablingTool` rather than minting a dead lot.

**Regression scenarios:**
- Positive: on seed 1, `standard` opening, plant a zone to `cut_flowers`, harvest a cut, then `manage_storage action=hold_flowers` must either accept a partial quantity (leaving the rest as unheld raw stock) or refuse *before* the bunch lot is minted with an actionable enabling tool, allowing the rest of the loop to proceed.
- Negative: a cooler-full refusal must never leave a minted florist-grade bunch lot that is reachable by no sale, cull, or disposal tool; assert every flower inventory lot has at least one reachable outlet given current cooler state.

---

## FF-07 (Medium) — Persisted `floweringHotDays` never resets

**Where:** `src/farmbench/engine/agronomy.ts` line 2006 (`...(floweringHotDays > 0 ? { floweringHotDays } : {})`), `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (lines 1949–1960, only merged keys are written), `src/farmbench/engine/crop-zones.ts` lines 887–888 (zone path, same pattern), `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` non-final cut stand reset (~lines 1626–1650, does not clear the counter).

**Finding (source-verified):**
- `evaluateCropKillGates` explicitly implements a *consecutive* hot-day counter: `floweringHotDays = tMaxC > threshold ? floweringHotDays + 1 : 0` (`crop-kill-gates.ts` lines 158–168).
- That zero is never persisted. The telemetry patch omits the key when the count is 0, and `withStandTelemetry` only merges defined keys, so the previous non-zero value survives. The counter is effectively monotonic once it first reaches 1, across cool days and across non-final flower cuts.
- Because `floweringHeatYieldFactor` multiplies loss by `hotDays` and the heat-kill gate tests `floweringHotDays >= killMinimumHotDays`, a stand that once saw an isolated hot bloom day is permanently more heat-sensitive (easier kill and a larger yield/grade haircut later).

**Fix:**
- Always write the key: `floweringHotDays: Math.max(0, floweringHotDays)` in the telemetry and let `withStandTelemetry` set it (including 0); and
- clear `floweringHotDays` in the non-final flower-cut stand reset in `applyFlowerHarvestCompletion` (and in `crop-zone-commit.ts` for the zoned reset).

**Regression scenarios:**
- Positive: simulate a high-Tmax flowering night followed by several cool nights; assert `stand.floweringHotDays` returns to 0 and the heat factor returns to 1.
- Negative: a stand that records one hot flowering night must not carry that streak into a later cut or a later bloom cycle.

---

## FF-08 (Medium) — Flower grade ignores persisted flowering hot days

**Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` lines 970–981 (call to `evaluateFlowerQuality` omits `floweringHotDays`), `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (lines 55–78 accept and price `floweringHotDays`), `lat.md/flowers.md` ("`flowerHarvestGrade` scores ... the `FLOWERING_HEAT_RULES` band for persisted flowering hot days").

**Finding (source-verified):**
- `flowerHarvestGrade` implements a scored heat term (`heatLossPct`) from `FLOWERING_HEAT_RULES`, but the sole production caller `harvestQualityOverlay` does not pass `input.stand.floweringHotDays`. The parameter is always `undefined`, so the heat grading band is dead.
- Flowering heat still reaches `cumulativeQuality` indirectly through the daily `physicalQuality` product (`agronomy.ts`, `floweringHeatFactor`), so the documented extra grade-tier heat band (and the 88/72/50 ladder shift it promises) is the part that never fires.

**Fix:** pass `floweringHotDays: input.stand.floweringHotDays ?? 0` into `evaluateFlowerQuality` in `harvestQualityOverlay`, or amend `lat.md/flowers.md` if the double-count is deliberately removed.

**Regression scenarios:**
- Positive: a `cut_flowers` stand with `floweringHotDays = 2` grades at most `florist_b` even when `cumulativeQuality` is 1 and all other penalties are zero.
- Negative: a stand with `floweringHotDays = 0` keeps its grade for the same `cumulativeQuality`.

---

## FF-09 (Medium) — Flower alerts and `COOLER_FULL` name the wrong tool (`sell_product`)

**Where:** `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` (lines 3035–3039: `enablingTool: 'sell_product'` and message "sell with sell_product"; lines 3055–3060: "sell through the flower channel with sell_product"), `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (`enablingTool: 'sell_product'`, line 586), `src/farmbench/tools/registry/markets.ts#sell_product` (lines 1436–1445 redirect raw crop lots with `VALIDATION_ERROR`).

**Finding (source-verified):** `sell_product` identifies any crop id or harvested lot as a raw crop and returns `VALIDATION_ERROR` with a `cropSaleRedirectFor` payload; it never settles a raw `cut_flowers` bunch lot. The observation alerts and the `COOLER_FULL` refusal therefore point the agent at a tool that cannot perform the sale.

**Fix:** use `sell_direct` (with `channel: florist_direct` / `flower_cull`) or `settle_florist_demand` in those `enablingTool` values and messages; for `COOLER_FULL` the actionable path is also `sell_direct` (to free capacity).

**Regression scenarios:**
- Positive: `flowerCoolerAlerts` for a full cooler returns an `enablingTool` that resolves to a registry tool which can settle a held flower lot.
- Negative: `enablingTool` must not be a tool whose handler rejects the same lot type.

---

## FF-10 (Medium) — Discovery gaps for the flower crop plan

**Where:** `src/farmbench/tools/registry/observability.ts#get_crop_guide` lines 2150–2151 (`catalogCrop?.gdd.basis === 'per_cut'` selects the forage ladder `planted/establishment/vegetative/bud/bloom/dormancy`), lines 1942–1945 (`harvestMonths` only, no `cutting` block), `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (no flower/cooler lever).

**Finding (source-verified):**
- `cut_flowers` and `sunflower_flowers` have `gdd.basis: 'per_cut'`, so `get_crop_guide` advertises the perennial-forage stage names (`establishment`, `bud`, `bloom`, `dormancy`), none of which exist in the crop-stage machine. The real gate requires `stage === 'flowering'` inside a catalog window.
- The guide emits `catalogDetail.harvestMonths` (`[6,7,8,9]`), but not `cutting.windows` (`Jun 1–20`, `Jul 1–20`, `Aug 1–20`, `Sep 1–20`) or `expected_cuts_per_year (4)`. After planting, `observe-views` exposes `flowerCutting.cutsThisYear/expectedCutsPerYear/gddToNextCut` but still not the windows. The agent cannot plan cuts before seed purchase.
- `get_profit_levers` has no flower lever, so the discovery path (`get_profit_levers`) never surfaces the cooler build, the bunch unit, or the `florist_direct` channel.

**Fix:** branch `get_crop_guide` on `isFlowerCropId` to publish the canonical `planned`-to-`flowering` ladder, `cutting.windows`, `expected_cuts_per_year`, and the bunch unit; add a flower lever entry naming `build_structure (flower_cooler)` → `harvest_field` → `manage_storage action=hold_flowers` → `sell_direct`.

**Regression scenarios:**
- Positive: `get_crop_guide crop=cut_flowers` returns the `flowering` stage, four cut windows, the bunch unit and `expected_cuts_per_year = 4`; `get_profit_levers` returns a flower lever.
- Negative: non-flower `per_cut` crops (alfalfa) keep their existing forage bulletin.

---

## FF-05 (Medium, still open) — No flower-specific NAV line

**Where:** `src/farmbench/engine/scoring.ts#computeNav` / `navCore` — no `flower` bucket (confirmed: zero `flower` references in `scoring.ts` or `state/nav.ts`); flower bunch lots ride the shared inventory bucket, flower stands ride `growingCropValueCents` (the shared growing-crop bucket), and cooler structures ride the shared structure bucket.

**Finding (source-verified, re-audited):** The still-open item from the prompt is confirmed at its current symbol owner. There is no flower-specific NAV line, so a flower farm's NAV composition cannot be separated in the `get_nav_breakdown` output.

**Fix:** add a `flower` NAV bucket in `scoring.ts#navCore` reading flower inventory lots + flower growing stands + flower cooler structures, and add the matching label in `state/nav.ts#navBasisLabels`.

**Regression scenarios:**
- Positive: after a flower cut, `get_nav_breakdown` reports a `flower` line whose value equals the flower bunch inventory plus growing flower stands plus cooler, and the total still reconciles to `computeNav`.
- Negative: a non-flower farm reports `flower: 0` and its NAV bucket total is unchanged.

---

## FF-11 (Low) — `detailedNavSync` is a zero-caller export

**Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync` (lines 93–97; the only occurrence in `src/` is its declaration).

**Finding (source-verified):** The prompt cites this helper as the NAV durability anchor, but nothing in `src/` calls it. `get_nav_breakdown` uses `computeNav`/`computeDetailedNav` directly (`tools/registry/observability.ts`).

**Fix:** wire `detailedNavSync` into the NAV readout path or remove the citation/export.

**Regression scenarios:**
- Positive: the nav breakdown tool's output is produced through the one NAV helper the prompt cites (or the citation is corrected).
- Negative: an unused export should not be relied on as live evidence of NAV durability.

---

## Notes

- Prior report contents in this folder were replaced; every finding was re-derived from the current tree.
- Resolved items (AUD-01, AUD-02 heat half, FF-03, FF-04, AUD-03, HI-04) were confirmed resolved and are not listed as open.
- No runtime probe was executed, so no finding rests on runtime behaviour.


---

## Implementation status (2026-12-31)

All seven open findings are implemented and verified against the current tree. Regression tests live in `tests/unit/v6-flower-farmer.test.ts` (11 tests, all passing).

| Finding | Severity | Status | Files / symbols changed | Evidence | Intentional behavior change |
|---|---|---|---|---|---|
| FF-06 | Critical | **Implemented and verified** | `src/farmbench/tools/registry/storage.ts#holdFlowers` (partial `quantity`/`qty`, `uniqueFlowerHeldLotId`, cooler selection with free capacity); `src/farmbench/tools/registry/structures.ts#build_structure` (unique `flower_cooler`, `flower_cooler_2`, ... ids); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (`enablingTool: 'sell_direct'`) | `hold_flowers cools a partial quantity and leaves the rest as raw stock`; `build_structure allows a second flower cooler with a unique id`; `a cooler-full refusal names a tool that can free capacity` | `hold_flowers` now accepts an optional `quantity`, splitting a held slice into a `-H<n>` lot; multiple coolers are buildable; `COOLER_FULL` names `sell_direct` |
| FF-07 | Medium | **Implemented and verified** | `src/farmbench/engine/agronomy.ts` (telemetry always writes `floweringHotDays`); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (writes `kill.floweringHotDays` even at 0); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (non-final reset sets 0); `src/farmbench/engine/crop-zones.ts#harvestZone` (zone non-final reset sets 0) | `a cool flowering night clears the persisted hot-day counter`; `a non-final flower cut resets the hot-day counter for the next bloom` | Persisted counter is always present (0 included) and cleared between bloom cycles |
| FF-08 | Medium | **Implemented and verified** | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` passes `input.stand.floweringHotDays ?? 0`; added `floweringHotDays` to the overlay stand `Pick` so the documented heat band is reachable | `hot flowering days downgrade the flower harvest grade` | Harvest grade now consumes the persisted hot-day count through `FLOWERING_HEAT_RULES` |
| FF-09 | Medium | **Implemented and verified** | `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` (`enablingTool: 'sell_direct'`, message names `sell_direct`); `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (`enablingTool: 'sell_direct'`) | `a full cooler alert names sell_direct`; `a cooler-full refusal names a tool that can free capacity` | Alerts and `COOLER_FULL` now point at the tool that can actually settle a held bunch lot |
| FF-10 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts#get_crop_guide` (flower `bulletin` branch `planted/vegetative/flowering`, `flowerCutting` with `cutWindows`, `expectedCutsPerYear`, `saleUnit`, `saleChannels`, steps); `src/farmbench/engine/profit-opportunities.ts` (`flower_bunches` lever in `PROFIT_OPPORTUNITIES`, availability and relevance coverage) | `get_crop_guide publishes the flowering ladder, cut windows and cuts`; `get_profit_levers exposes the flower lever` | Flowers publish their real stage ladder and cut plan before seed purchase; a `flower_bunches` profit lever is discoverable |
| FF-05 | Medium | **Implemented and verified** | `src/farmbench/engine/scoring.ts` (`NavBreakdown.flower`, `NAV_BUCKET_BASES.flower`, `NAV_BUCKET_PRODUCERS.flower`, `collectRawSums` flower inventory/growing/structure slices, `assembleNav` carve-out); fixed `assembleNav` double-subtraction of flower inventory/structures; `src/farmbench/tools/registry/observability.ts#navComponents`; `src/farmbench/runner/results.ts#NavBreakdownSchema` | `flower NAV line is carved out without changing the total`; `get_nav_breakdown uses the detailedNavSync readout path` | Flower bunch inventory, growing stands and coolers move to a dedicated `flower` NAV line while total NAV is unchanged |
| FF-11 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts#getNavBreakdown` calls `detailedNavSync(state, state)` | `get_nav_breakdown uses the detailedNavSync readout path` | `detailedNavSync` is the live NAV readout path instead of a zero-caller export |

### Additional correctness fix discovered in scope
- `src/farmbench/engine/scoring.ts#assembleNav` subtracted `flowerInventory`/`flowerStructures` a second time even though `collectRawSums` already excluded them, lowering total NAV by the flower value. Removed the duplicate subtraction so the split is total-neutral (regression covered by the FF-05 test plus the updated `tests/flower-cooler.test.ts#FC3-NAV-DOUBLE-COUNT` stale expectation).

### Verification commands
- `bun test tests/unit/v6-flower-farmer.test.ts` — 11 pass / 0 fail.
- `bun test tests/flower-cooler.test.ts` — 10 pass / 1 fail: `a refused flower lot is disposed without a cooler` expects whole-lot removal when selling 2 of 10 cull bunches; `market-channels.ts` was changed at 04:50 by a different task and is outside FF-05..FF-11.
- `bunx biome check <15 touched files>` — 0 errors, 37 pre-existing warnings.
