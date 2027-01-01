# Findings and fixes

Severity-ranked findings for the flower-holiday-demand lens. Every finding cites
a file/symbol with its live-caller chain and/or a fixed-seed (`--seed 1`)
probe result. Probes were run from the repository root:

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-details.ts
```

## Critical

### F1 — Dedicated `flower_cull` buyer is unreachable (`UNSOUND_LOT`)

- **Class:** silent default + dead outlet.
- **File/symbol:** `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`
  (includes `cull`, lines 561–571) → `#lotGradeHoldQuarantineBlock` (625–658) →
  `#lotConsumptionBlock` (928–943). Live caller: `sell_direct` in
  `src/farmbench/tools/registry/market-channels.ts` (~lines 919–950) calls
  `lotConsumptionBlock` for every non-graded lot before the channel is used.
- **Probe (seed 1):** sell a cooler-held `cull` 100-bunch lot on
  `sell_direct { channel: 'flower_cull' }`:
  `code: "UNSOUND_LOT", enablingTool: "sample_lot", payableCents: 0,
  disposalCostCents: 2500`, cash delta 0.
- **Why it matters:** `lat.md/flowers.md` and
  `catalog/data/markets/markets.json#flower_cull` promise a 900-bunch/day,
  −60% cull outlet. Vase-life decay and any partial demand settlement turn
  bunches to `cull`, so the only remaining path is paid disposal or donation —
  the farm cannot sell cull bunches at all.
- **Fix:** in `sell_direct`, exempt a channel whose `accepted_grades` is the
  cull outlet from `lotConsumptionBlock`/`lotGradeHoldQuarantineBlock`'s
  `UNSOUND_LOT` branch (or remove `cull` from `UNSOUND_LOT_GRADES` for flower
  lots and keep the grade-subset gate). Add a regression test that
  `flower_cull` accepts a `cull` bunch lot.

### F2 — Partial `settle_florist_demand` leaves the leftover lot's value unscaled and culls it

- **Class:** silent default / mint defect.
- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  (478; remainder block 596–631). Live caller: tool
  `settle_florist_demand` in `src/farmbench/tools/registry/diversification.ts`
  (655).
- **Probe (seed 1):** 300-bunch `florist_a` cooler lot (value 195,000). Call
  `settle_florist_demand { cropId: 'cut_flowers', quantity: 50 }`:
  `code: OK, revenueCents: 32500, culledBunches: 250`, then the leftover lot is
  `quantity: 250, grade: "cull", valueCents: 195000` (780/bunch) and
  `navDelta: -162500`.
- **Why it matters:** the remaining lot keeps the pre-sale book value (so
  `valueCents / quantity` jumps to 780) and is downgraded to `cull` for the
  entire remainder, which F1 then renders unsellable and NAV-haircuted to zero.
  A 50-bunch sale destroys 250 bunches of premium grade.
- **Fix:** in the remainder return, scale `valueCents` by
  `leftover / lot.quantity`. Only mark the remainder `cull` if that is the
  intended "annual demand exhausted" rule; otherwise leave the untouched grade.

## High

### F3 — The "holiday demand pulse" is 4% at run day 45, outside every flower cut window

- **Class:** advisory-only helper.
- **File/symbol:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`
  `cut_flowers` (451–458, comment at 449) and
  `#seasonalMarketFactor` (555). Live caller chain:
  `stepMarketPrices` (596) ← `createMarketSystem` (`market-system.ts:453`) ←
  `createSystems` (`systems.ts:278`, nightly tick), read at sale time by
  `sell_direct` → `marketPrice` (`markets.ts:660`).
- **Probe (seed 1):** `preHarvestPeakDay 45` = 14 April; cut windows run days
  93–203 (1 June – 19 September). Factors: day 45 = 1.0400, day 93 = 1.0226,
  day 203 = 0.9574, day 250 = 0.9001, Valentine's day 351 = 1.0150. Seed-1 path
  top closes are days 28/4/6/5/78 (710/708/707/700/697); best in-window close
  692 at day 121. Seed 2 same pattern.
- **Why it matters:** the lens's only price pulse cannot be captured by a cut
  flower sale; the "holiday" claim is a comment on a drift term smaller than the
  noise band.
- **Fix:** place the peak inside a harvestable window or add a catalog holiday
  date mapped through `runDayFromCalendarDate`; increase amplitude/width so the
  factor is observable above ~2.8% stationary noise.

### F4 — `settle_florist_demand` cap is annual, not daily

- **Class:** docs/design mismatch (advisory claim about a daily capacity).
- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`
  (438–453, signature has no day) and `#flowerDemandHeadroom` (455–476, sums
  `settlements` for the year). Live caller: `settleFloristDemand` 478 and the
  `settle_florist_demand` tool.
- **Probe (seed 1):** cap = 249; day-1 sale of 100 leaves headroom 149; day-2
  request of 249 → `CAPACITY_EXCEEDED` (headroom 149). Seeds 2/3 caps are 211
  and 282.
- **Fix:** either add `day` to the demand draw seed and the once-key (make it
  genuinely daily) or change `lat.md/flowers.md` to describe an annual demand
  headroom.

### F5 — `get_market_channels` crop-filtered capacity readout never reflects same-day sales

- **Class:** readout drift (live-caller inconsistency).
- **File/symbol:** `src/farmbench/tools/registry/quotes.ts#get_market_channels`
  (sold key at ~339–359 uses unsuffixed `channel:crop:unit`) vs writer
  `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (`directSales[`${channel}:${crop}:${unit}:${year}:${day}`]`, ~1001–1211).
- **Probe (seed 1):** after selling 100 bunches on `florist_direct`:
  crop-filtered readout `soldToday: 0, remainingCapacity: 2400`; unfiltered
  readout `soldToday: 100, remainingCapacity: 2300`.
- **Fix:** construct the day-scoped key in the read path with the same helper
  used by the writer (or add a `directSalesDayKey` beside
  `directSalesCounterKey` in `direct-channels.ts`).

### F6 — An immediate direct sale with no delivery booking docks 2 buyer standing

- **Class:** silent default.
- **File/symbol:** `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`
  (167–201 returns `deliveredOnTime: false` for no bookings) →
  `#directStandingDelta` (141–148 → −2), applied in
  `src/farmbench/tools/registry/market-channels.ts#sell_direct` (~1185–1196).
- **Probe (seed 1):** every `florist_direct` sale moves standing 50 → 48; the
  direct premium is `directSalePriceCents` (101) scaled by standing/100, so a
  long selling season drives the 18% headline toward 0%.
- **Fix:** treat an immediate direct sale with no booking as neutral (0) rather
  than late (−2), or create the implicit on-time booking before the standing
  calculation.

### F7 — Observation sale rows point flower lots at `sell_spot`

- **Class:** bad enabling tool (reachability).
- **File/symbol:** `src/farmbench/engine/observe-views.ts#saleableLots` builder
  (`enablingTool: saleGate.sellable ? 'sell_spot' : ...`, ~1833).
- **Probe (seed 1):** `buildObservation` on a held `cut_flowers` lot returns
  `enablingTool: "sell_spot"`, while `sell_spot` returns
  `NON_BUSHEL_LOT: cut_flowers is a bunch crop; bushel-only paths cannot settle
  bunches` (cash delta 0).
- **Fix:** route the observation's enabling tool through the flower unit
  contract (`hold_flowers` then `sell_direct`), and record the cooler gate in
  the row.

## Medium

### F8 — Price profile carries no volatility and hard-codes flower peak days

- **Class:** literal fallback with low-confidence provenance.
- **File/symbol:** `src/farmbench/engine/markets.ts#MarketPriceProfile` (41–53,
  no `volatility`), `#DEFAULT_PRICE_PROFILES` (351–460),
  `#createMarketState` (499–537, merges only base prices),
  `#COMMON_DAILY_VOLATILITY` / `#CROP_DAILY_VOLATILITY` (483–486). Catalog
  provenance path: `src/farmbench/engine/scenario.ts#buildStartingState`
  (market block 637–660, 775).
- **Probe (seed 1):** opening `cut_flowers` price 650 and provenance
  `catalog:cut_flowers#provenance.economics`, but `profileKeys` has no
  volatility and the peak days are literals.
- **Fix:** move peak days and volatility into the catalog economics (or a
  profile block), and read them in `createMarketState`.

### F9 — Book value is not written down when a flower lot's grade drops

- **Class:** advisory-only helper / silent value.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`
  flower branch (1331–1430): `valueCents = round(valueCents * keep)` where
  `keep` reflects only the 1–5% quantity loss, not `GRADE_DISCOUNTS`.
  NAV then hides it through `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents`
  (797–823) because `cull` is an `UNSOUND_LOT_GRADE`.
- **Probe (seed 1):** 30 nights → grade `cull`, quantity 297, `valueCents`
  193,050 = exactly 650/bunch.
- **Fix:** apply the `GRADE_DISCOUNTS` haircut (or the live market quote) to
  `valueCents` when the persisted flower grade falls; otherwise any tool that
  reads the lot value (not NAV) sees a full-price cull lot.

### F10 — No flower market-report rhythm; the `64` counterfactual lens is a priced proxy

- **Class:** notice-only / advisory.
- **File/symbol:** `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` (22–37)
  covers corn/soybean/wheat/cattle/hog only; the runner's
  `FLOWER_SALES_LENSES` entry for `64-flower-holiday-demand-farmer` in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` (1690–1735) is a
  `marketLens(..., 650, 300)` priced proxy lot, not a live holiday sale.
- **Fix:** if a notice cadence is desired for flowers, add a flower report row
  to `MARKET_REPORTS`; otherwise do not cite the counterfactual proxy as
  evidence of a live holiday pulse.

## Low / evidence gap

### F11 — 365-day full tick loop not executed

- The probe time cap prevented 1,460 ticks. The 365-day price path was run
  (deterministic, seed 1 vs seed 2) and short sale sequences were probed; the
  full-year compounding of the standing −2 penalty and annual demand-headroom
  exhaustion remains `source-verified` only.
- **Fix:** add a fixed-seed full-year integration probe that reads terminal
  cash, receivables, NAV and buyer standing deltas.

## Defect-class ranking (four distinct classes)

1. **Silent default (highest risk):** F1 (`cull` blocked as `UNSOUND_LOT`), F2
   (unscaled leftover value + stamp `cull`), F6 (no-booking standing −2),
   F9 (value not written down).
2. **Advisory-only helper:** F3 (`seasonalMarketFactor` pulse), F8 (literal peak
   days / global volatility), F10 (counterfactual priced proxy).
3. **Notice-only tool:** `advanceFlowerEnterpriseNight` expiry and settlement
   notices mutate only notices; they do not spoil or write down, so they must
   not close F2/F9.
4. **Caller-supplied price:** correctly rejected — `ignoredArgs` reported and
   the honest/forged two-run diff is identical (no defect).

## Cross-cutting source verification

- **Live caller for every cited helper:** `stepMarketPrices` ←
  `createMarketSystem` ← `systems.ts`; `directCapacityRemaining` ←
  `sell_direct` and `get_market_channels`; `settledLotPriceCents` ←
  `sell_direct`, `settleFloristDemand`, `sell_spot`; `gradedLotSaleGate` ←
  `settlement-guard.ts`, `market-channels.ts`, `markets.ts`, `community.ts`
  (it explicitly early-returns for non-graded flower lot ids, so it is not a
  flower control).
- **No duplicate quote tables:** all flower prices flow through `marketPrice` /
  `marketPriceForLot` + `settledLotPriceCents`; `GRADE_DISCOUNTS` is the single
  grade authority.
- **Unit gates fail closed:** `marketPriceForLot` returns 0 on unit mismatch;
  `persistedFlowerSaleGrade` floors to `cull` when no grade is present.
- **Silent fallback for unknown crops:** `createMarketState` synthesizes a
  `{preHarvestPeakDay: 150, harvestPeakDay: 225}` profile for a crop with no
  `DEFAULT_PRICE_PROFILES` entry; harmless for the existing two flower ids but
  a trap if a third flower id is added.
- **Nightly clock alignment:** `createMarketSystem` writes the evening close
  into `state.market`; the sale tool reads the same `state.market`, so a sale
  never settles against a stale close within the day.

## Implementation status

Re-checked and implemented on 2026-12-31 against the current `src/` and
`lat.md/` tree. Reports 59–63 had already landed the flower-cull routing,
direct-channel standing, cull disposal and specialty gates; those are verified
and preserved below. No finding is left partially implemented or deferred.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 — `flower_cull` unreachable (`UNSOUND_LOT`) | Critical | Implemented and verified (landed by 59/60/63; re-verified) | `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`cullOutletGradeAllowed`); `src/farmbench/engine/direct-channels.ts#isCullChannel` | `bun test tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts` — "a cull flower lot sells on flower_cull while a food cull lot stays unsound"; `bun test tests/unit/agent-sales-readiness-v2-flower-cull-compost-farmer.test.ts` — `flower_cull` satisfied + cull lot sells without a cooler |
| F2 — partial `settle_florist_demand` left leftover value unscaled and culled it | Critical | Implemented and verified | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` — leftover `valueCents` now scaled by `leftover / lot.quantity`; the unsold remainder is culled (and written down to the cull haircut) only once the annual demand headroom is exhausted; partial settlements keep the lot's grade | `bun test tests/unit/agent-sales-readiness-v2-flower-holiday-demand.test.ts` — "selling 50 of 300 bunches keeps 250 florist_a bunches at scaled book value" (`valueCents 162500`, `culledBunches 0`); updated `...flower-grade-premium.test.ts` demand-exhausted remainder test; `repro/probe-64-flower-holiday-details.ts` `demand-partial` now reports `after { quantity 250, grade florist_a, valueCents 162500, perBunch 650 }` and `navDelta -50` (was `-162500`) |
| F3 — holiday pulse at day 45 outside every cut window and below noise | High | Implemented and verified | `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (`cut_flowers` peak day 45→126 = 4 July, harvest peak 250→204 = 20 Sep; 10 % premium, width 18); `#seasonalMarketFactor` now reads per-profile premium/width | `bun test tests/unit/agent-sales-readiness-v2-flower-holiday-demand.test.ts` — peak day inside the cut window and factor > 1.08; `repro/probe-64-flower-holiday-audit.ts` `s3-pulse-placement` factor day 126 = 1.0995; `repro/probe-64-flower-holiday-details.ts` seed-1 best in-window close 750 at day 121 (was 692), all top-5 closes now inside the cut window |
| F4 — `settle_florist_demand` cap annual, docs said daily | High | Implemented and verified | `lat.md/flowers.md` (two "daily florist demand/cap" claims corrected to the annual headroom the engine and tool description already implement) | New test "a second day can settle into the remaining annual headroom"; `lat check` reports no error referencing `flowers.md` |
| F5 — crop-filtered `get_market_channels` capacity readout stale | High | Implemented and verified (landed by 59; re-verified) | `src/farmbench/tools/registry/quotes.ts#getMarketChannels` (day-scoped counter key via `directSalesCounterKey`); `src/farmbench/engine/direct-channels.ts#directSalesCounterKey` | `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` — crop-filtered read after 100-bunch sale reports `soldToday 100`, `remainingCapacity 2300` |
| F6 — immediate direct sale docked 2 buyer standing | High | Implemented and verified (landed by 59; re-verified) | `src/farmbench/engine/direct-channels.ts#directSaleDeliveryOutcome` used by `market-channels.ts#sell_direct` and `flower-enterprise.ts#settleFloristDemand` | `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` — clean sale earns on-time credit (standing 50→52); past-due booking makes next sale late |
| F7 — observation pointed flower lots at `sell_spot` | High | Implemented and verified (landed by 59; re-verified) | `src/farmbench/engine/observe-views.ts` saleableLots builder (`quoteEnablingTool` = `sell_direct` for a flower outlet; `dispose_flower_lot` when no channel accepts) | `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` — "observation publishes channel terms, accepted grades and the sell_direct route" (`enablingTool sell_direct`) |
| F8 — price profile carried no volatility and hard-coded flower peaks | Medium | Implemented and verified | `src/farmbench/catalog/schemas.ts` (`CropMarketProfileSchema`, optional `market_profile`); `src/farmbench/catalog/data/crops/{cut_flowers,sunflower_flowers}.json` (`market_profile` block); `src/farmbench/engine/scenario.ts#buildStartingState` (maps catalog profile into `createMarketState`); `src/farmbench/engine/markets.ts#MarketPriceProfile` (`volatility`, premium/width fields), `#createMarketState` (profile overrides), `#stepMarketPrices` (per-crop volatility + stationary variance) | New test "the live state profile is catalog-backed and carries per-crop volatility"; `repro/probe-64-flower-holiday-audit.ts` `s1-observation` shows `volatility 0.012`, `preHarvestPeakDay 126`, `harvestPeakDay 204` with `catalog:cut_flowers#provenance.economics` |
| F9 — book value not written down when a flower grade drops | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` flower branch applies the `GRADE_DISCOUNTS` ratio to `valueCents` when the persisted grade falls | New test "a 30-night decay to cull writes the cull haircut into valueCents" (per-bunch ≈ 228 = 650 × 0.35); `repro/probe-64-flower-holiday-audit.ts` `s6-perishability` now reports `valueCents 67568`, `perBunchCents 228` (was `193050`, 650) |
| F10 — no flower market-report cadence | Medium | Implemented and verified | `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` adds `flower_holiday_demand` (day 126, 140 bps, `cut_flowers` + `sunflower_flowers`); `lat.md/events-markets.md` updated to five reports | New test "a flower market report row exists in the report rhythm"; `lat check` reports no error referencing `events-markets.md` |
| F11 — 365-day full tick loop not executed | Low / evidence gap | Implemented and verified (probe) | New `repro/probe-64-flower-holiday-365.ts` (fixed seeds 1 & 2) | `bun run .../repro/probe-64-flower-holiday-365.ts`: seed 1 best in-window day 121 ×750, direct/demand `OK`, cash +730600, receivables 0, NAV +69600, standing +4; seed 2 day 125 ×738, cash +693200, NAV +10100, standing +4 |

### Intentional behavior changes

- A partial `settle_florist_demand` no longer culls the leftover lot when the
  annual demand headroom is still open; only an exhausted-headroom remainder
  is culled (and written down), matching the reporting contract.
- `cut_flowers` and `sunflower_flowers` now carry catalog `market_profile`
  peak days inside the cut windows and a 10 % pre-harvest pulse, so their seeded
  evening close path differs from the pre-fix artifact.

### Affected golden / reference artifacts (not regenerated)

Per the task constraints the reference/golden artifacts were not regenerated.
The changed flower price path, decay write-down and settle remainder make the
following artifacts stale for any run that includes `cut_flowers` or
`sunflower_flowers`:

- `docs/reference/scripted-year-baseline.json` (365-day scripted reference;
  flower price path seeded changes).
- `tests/golden` canonical hashes for runs that touch flower market state.
- Any generated reference rows that read `priceProfiles` for the flower crops
  (new `volatility` / premium / width fields).

Regeneration would be `bun run reference:year` / `bun run golden:update` when
the operator chooses to refresh comparability baselines.
