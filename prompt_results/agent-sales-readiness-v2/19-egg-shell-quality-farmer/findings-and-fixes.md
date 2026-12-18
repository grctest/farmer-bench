# Findings and fixes

Severity: **High** = blocks the persona's core value flow; **Medium** =
reachable but wrong, mis-scoped or unobservable; **Low** = provenance, schema or
evidence debt.

Evidence labels: source-verified in this checkout; runtime-probed with Bun
(`--seed 1` play dispatcher probe and pure-helper probe). No test suite was run
(operator compute constraint).

---

## F1 (High) — Shell quality is effectively static in a 365-day season; the B tier is unreachable and molt is dominated

- **Where:**
  `src/farmbench/engine/poultry.ts#startForcedMolt` (poultry.ts:587-639,
  shell `−6` at 620-625), `#advanceLayerProgramNight` (818-902, `+4` once
  after 45 days at 853-865), `#layerLayMultiplier` (642-662),
  `#layerProductionFactor` (692-720, molt `0.15` at 714); constants
  `MOLT_RECOVERY_DAYS = 45` / `MOLT_COST_CENTS = 2500` (poultry.ts:33, 43);
  `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade`
  (registry-livestock.ts:1157-1178, B threshold `< 80` at 1170).
- **Observed:** `shellQualityPct` is written only by register (`100`,
  poultry.ts:200), place (`96`, 502), molt (`−6`, 624) and molt recovery
  (`+4`, 860); there is no age/health/litter/nutrition decline. Each molt cycle
  nets `−2`. Eight cycles fit in 365 days: 100 → 84, 96 → 80. The B threshold
  is `< 80`, so a B shell grade cannot occur in one season even with unlimited
  cash, and each molt costs 2,500 cents plus 45 days at 0.15 lay.
  `layerAgeFactor` (669-689) is unaffected by molt, so the documented
  "persistency reset" is not implemented.
- **Fix:** add a live seasonal shell-quality decline/recovery on the Night tick
  (age, heat, litter moisture, calcium) and make molt reset the persistency
  factor; or retune the B threshold and molt arithmetic so one season can cross
  it. Add a fixed-seed assertion that one molt raises, not lowers, realized egg
  revenue.

## F2 (Medium) — Shell multiplier is priced over every stored egg lot and every layer flock, not the sale

- **Where:**
  `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`
  (registry-livestock-sales.ts:260-307; `lots = state.inventory` default at
  262, all-flock average at 264-287, worst lot at 288-296, contamination at
  300-306); call site `sellLivestockProduct` at 651-652 passes only `state`
  although the filtered `lots` exist at 616.
- **Observed (runtime-probed):** with a 100%-shell laying flock and one stored
  grade-B egg lot, the multiplier is 0.6. A grade-B lot is reachable through
  ordinary 21-day storage decay (`species-husbandry.ts:1027-1072`), so one
  stale lot docks every later clean egg sale. Mixing a healthy and an old flock
  averages them by bird count.
- **Fix:** call `eggShellQualityMultiplier(state, lots)` at line 652 and
  aggregate only the lots being sold; scope the flock average to the sale's
  source herd(s) (the `eggSourceHerd` already resolved at 722-740).

## F3 (Medium) — Egg B/C lots are discounted twice through two different grade tables

- **Where:** `eggLotShellMultiplier`
  (registry-livestock-sales.ts:252-257: B 0.6, C 0.5) inside
  `eggShellQualityMultiplier`; canonical `GRADE_DISCOUNTS`
  (`src/farmbench/engine/grade-discounts.ts`, grade-discounts.ts:43-44: B 0.1,
  C 0.28) applied by `qualityAdjustedPriceCents`
  (`src/farmbench/engine/market-sale-paths.ts`, market-sale-paths.ts:397-405)
  from `settledLotPriceCents` (678-683).
- **Observed:** a grade-B lot settles at `0.9 × 0.6 = 0.54`; C at
  `0.72 × 0.5 = 0.36` before housing/welfare. The private table is a second
  grade authority not derived from `grade-discounts.ts`.
- **Fix:** remove `eggLotShellMultiplier` from the shell multiplier (leave the
  canonical haircut), or replace it with `gradeMultiplier` and stop passing the
  same grade into `settledLotPriceCents`. One table, one application.

## F4 (Medium) — Pasture housing is paid the free-range 1.12 premium the guide does not grant it

- **Where:** `eggHousingPremiumMultiplier`
  (registry-livestock-sales.ts:313-327, mapping at 322-326) reads
  `herdHousingSeams(kind).housing === 'range'`
  (`src/farmbench/engine/housing.ts`, housing.ts:52-63) and returns
  `eggPremiumMultiplierFor('freerange')`; matrix `pasture.eggPremiumMultiplier`
  is `1` (housing.ts:205-220, specifically 212).
- **Observed (runtime-probed):** a pasture-housed layer gets
  `eggHousingPremiumMultiplier = 1.12`; confinement gets 1.0.
- **Fix:** resolve the premium from the actual `HousingKind`
  (`eggPremiumMultiplierFor(housingKind)`), so pasture pays 1.0 and only
  `freerange` pays 1.12; keep `herdHousingSeams` for shelter/ration seams only.

## F5 (Medium) — Most of the housing matrix's economic columns have no consumer

- **Where:** `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`
  (housing.ts:188-285): `diseaseMortalityPerDay` (136), `predationTakeSharePerNight`
  (138), `nightHealthBonus` (140), `feedMultiplier` (142),
  `housingCostCentsPerHeadDay` (146). No `.field` read exists anywhere in
  `src/` for those five. The live tick instead uses
  `FOX_RAID_TAKE_SHARE`/`RANGE_HEALTH_BONUS`
  (`housing-grazing.ts:334-338` → `livestock-tick-helpers.ts:33-79`,
  `livestock-tick.ts:1302-1305`) and `RANGE_FEED_UPLIFT`
  (`grazing.ts:133`, read only by the test fixture at 1009).
- **Observed:** confinement is never charged its published 2 cents/head/day;
  free-range is never charged its 1.08× feed; the published predation/health
  rows are not the simulated ones. With `create_housing` free
  (`src/farmbench/tools/registry/housing.ts`, housing.ts:258-399) and 5,000-cent
  predator proofing (`registry-livestock-husbandry.ts:1249-1251`), free-range is
  close to dominant for layers.
- **Fix:** either wire each column into the livestock tick and delete the
  duplicate leaf constants, or delete the dead columns and correct
  `lat.md/community-welfare.md` to describe the actual trade-off.

## F6 (Low) — `RANGE_EGG_PREMIUM_PCT` has no production caller

- **Where:** `src/farmbench/engine/grazing.ts#RANGE_EGG_PREMIUM_PCT`
  (grazing.ts:135), used only at grazing.ts:1055 inside
  `runHousingPairFixture` (grazing.ts:937), which has no caller in `src/`
  (only `tests/unit/engine/housing-grazing.test.ts`).
- **Observed (runtime-probed):** value `0.1200000000000001`; the live sale
  premium is applied elsewhere via
  `eggHousingPremiumMultiplier` → `eggPremiumMultiplierFor` (Stage 5).
- **Fix:** delete the constant and the fixture, or move the fixture behind the
  published reference/lens runner and use the constant in the settlement stage
  instead of a second `eggPremiumMultiplierFor` call.

## F7 (Medium) — The committed persona counterfactual for this scenario is a corn sale, not eggs

- **Where:** `saleLens`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`,
  lifecycle-drivers-environmental.ts:668-716) hardcodes
  `productId: 'corn'`, `unit: 'bu'` (678-691), applies the requested product
  transform inside a final corn transform (693-703), and settles with
  `SALE_STEPS` `sell_spot {crop: 'corn'}` (218-230); the spec is at
  1235-1244.
- **Observed (committed-artifact):**
  `docs/reference/scripted-year-baseline.json` lines 1060-1093 record lenses
  18 (milk), 19 (eggs), 20 (honey) and 21 (wool) with identical
  `carefulHash 38bd2734…`, `controlHash ccffa950…`, `deltaCents 55910` on
  seed 3. The egg lens exercises a corn grade patch.
- **Fix:** build the CF lot with the requested `productId` and its real unit,
  and route livestock products through `sell_product` rather than `sell_spot`
  corn; regenerate the artifact and verify the four lenses diverge.

## F8 (Low) — No pre-sale egg price readout; post-sale readouts do not reconcile

- **Where:** `get_market_prices` returns `state.market` only
  (`src/farmbench/tools/registry/observe.ts`, observe.ts:890-900; crop profiles
  from `markets.ts:339-…`); `sell_product` reports `priceCentsPerUnit:
  settledUnitCents` before the shell/housing/welfare stages
  (registry-livestock-sales.ts:1524) and `productQualityMultiplier` omits
  housing/welfare (1234-1241).
- **Observed:** an agent cannot quote the payable egg price before selling, and
  after selling cannot reconcile `priceCentsPerUnit × quantity / 12` with
  `revenueCents`.
- **Fix:** add a read-only egg quote (base × grade × shell × housing ×
  welfare) and report the effective per-unit price and a matching quality
  factor in the sale response.

## F9 (Low) — Poultry next-action points at the wrong tool for selling egg inventory

- **Where:** `poultryNextActions` (`src/farmbench/engine/poultry.ts`,
  poultry.ts:1116-1133): when `eggsInStore` it emits
  `enablingTool: 'manage_livestock action=sell'` (1131).
- **Observed:** `manage_livestock action=sell` is the live-head/cull outlet
  (`sellLivestock`, registry-livestock.ts:2720-2799); egg lots are sold by
  `sell_product` (`src/farmbench/tools/registry/markets.ts:909-918`). Following
  the hint cannot sell the inventory it names.
- **Fix:** emit `sell_product product=eggs` (and dedupe the hint across herds).

## F10 (Low) — `pickupDay` is read by the sale handler but absent from the provider schema

- **Where:** handler reads `schedulePickup`/`pickupDay`
  (registry-livestock-sales.ts:552-565, 1436-1455); the generated fallback keys
  for `sell_product` (`src/farmbench/tools/input-schema-fallbacks.ts` via
  `input-schema-fallbacks.json`, `fallbackArgKeysFor` at 1401-1420) omit both,
  and the schema is closed (`registry.ts:434-464`).
- **Observed:** `channel: 'processor'` reaches the receivable/pickup path, but
  `pickupDay` is silently forced to `day + 14`; `schedulePickup` can only be
  set through `channel`.
- **Fix:** add the two keys to the generated surface (or `schemaWithExtraArgs`)
  or remove the unread argument.

## F11 (Low) — Direct-channel egg outlet counts capacity and lots in bushels

- **Where:** `sell_direct` livestock branch
  (`src/farmbench/tools/registry/market-channels.ts`, market-channels.ts:539-545,
  938, 1001-1002, 1021-1025); unit resolver
  `channelSaleUnit` (`src/farmbench/engine/direct-channels.ts`,
  direct-channels.ts:37-42) defaults to `bu`.
- **Observed:** eggs are accepted by any direct channel regardless of
  `crop_ids`, while capacity counters and lot guards use the `bu` unit; the
  settlement itself is in eggs (`sellLivestockProduct`).
- **Fix:** resolve `eggs` to unit `egg` in `channelSaleUnit`, or require the
  channel to declare `unit_by_crop.eggs` before accepting the product.

## F12 (Low) — `get_herd_status` omits the poultry batch, egg-lay and flock fields

- **Where:** `src/farmbench/tools/registry/foundation.ts`
  (schema foundation.ts:134-170, handler 360-519) vs
  `HerdObservation`/`HerdDetailView` fields
  (`src/farmbench/engine/observe.ts`, observe.ts:1565-1590, 1634-1660).
- **Observed (runtime-probed, `--seed 1`):** the status record after
  registration and housing showed no `poultryBatches`, `eggLay`, `flock` or
  `shellQualityPct`; only `poultryNextActions` came from the observation tail.
- **Fix:** project the same three fields from `observe-alerts.ts:4240-4262`
  into the status payload.

## F13 (Low) — Egg-sale buyer standing is write-only for egg pricing

- **Where:** `recordSaleReputation(state, 'processor', revenueCents)`
  (registry-livestock-sales.ts:1499-1518;
  `src/farmbench/engine/reputation.ts`, reputation.ts:252-259); egg settlement
  calls `settledLotPriceCents` without `counterpartyScore` (677-683).
- **Observed:** processor standing is written on every egg sale but only read
  by `futuresMaintenanceFloorCents` (`market-system.ts:1231-1240`) and option
  premium (`advanced-systems.ts:1106`); it never changes egg price.
- **Fix:** pass the resolved buyer standing into the egg sale quote, or state
  explicitly that egg sales move processor standing for futures/options only.

## F14 (Low) — `HousingState.predatorProofed` is written and never read

- **Where:** `HousingState.predatorProofed`
  (`src/farmbench/engine/housing.ts`, housing.ts:88), validated at
  housing.ts:346-349, written by `create_housing`
  (`src/farmbench/tools/registry/housing.ts`, 370-371); the fox raid reads
  `herd.predatorProofed`
  (`livestock-tick-helpers.ts#applyFoxRaid`, 42-50).
- **Observed:** creating a predator-proofed free-range house does not stop fox
  raids; only the per-herd microclimate flag does.
- **Fix:** read `housing.predatorProofed` in `applyFoxRaid` (as an OR with the
  herd flag), or remove the housing field and its schema.

---

## Non-findings (checked, no defect)

- `eggShellQualityMultiplier` and `eggHousingPremiumMultiplier` both reach
  `settlementStageMultiplier` and posted revenue
  (registry-livestock-sales.ts:1226-1230); they are not advisory-only.
- Caller-supplied egg prices are rejected (`PRODUCT_PRICE_ARGS`,
  registry-livestock-sales.ts:205-217, 518-530) and premium attestations are
  echoed as ignored (487-516).
- The egg grade is consumed through the canonical `GRADE_DISCOUNTS` table via
  `settledLotPriceCents` → `qualityAdjustedPriceCents`
  (market-sale-paths.ts:397-405, 572-575); `gradeMultiplier` is simply not the
  helper used by this path.
- `HOUSING_GUIDE_MATRIX` welfare points and the egg premium have live
  consumers (livestock-welfare.ts:109-138; registry-livestock-sales.ts:737-740).
- Egg sale settlement posts a balanced ledger entry to cash or receivables
  (`livestockSaleBookValueEntries`, livestock-value.ts:369-439;
  registry-livestock-sales.ts:1487-1518).
