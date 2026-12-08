# Findings and fixes — ornamental sunflower

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior ornamental-sunflower consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### OS-01 (Medium; frost authority corrected) — Frost hardiness is provisional for `sunflower_flowers` (Medium, calibration gap)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1176` (`sunflower_flowers: 2`), `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1193`).
- **Why it matters:** frost loss to a bloom is priced from an uncalibrated threshold.
- **Exact fix:** source a hardiness value for ornamental sunflower and replace the provisional entry.
- **Positive regression:** -1 °C on bloom → loss > 0 with provisional disclosure.
- **Negative regression:** +5 °C → zero loss.
- **Re-verified:** `sunflower_flowers: 2` is still at water-rights.ts:1176 and listed at :1193 (source-verified).
- **Correction (enhancement pass):** the +2 °C provisional entry is consumed by the planting-time frost gate (`PLANTING_FROST_HARDINESS_C` alias, water-rights.ts:1253) and frost-protection eligibility (:1324), not by bloom-time frost loss. Post-emergence stand kill uses `hardinessThresholdC` (agronomy.ts:410-423), which has no flower entry and defaults to 0 °C (agronomy.ts:1789, 1842-1856). The bloom is thus priced from an unlisted 0 °C default, not from the disclosed 2 °C value. Severity stays Medium.
- **Improved fix:** route the stand-kill path through the published hardiness table (or add an explicit `sunflower_flowers` entry to `hardinessThresholdC`) so the provisional value and the kill threshold are one authority.

### OS-02 — Surplus unsellable after seeded demand cap (Low, economic)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219`, `:297`.
- **Why it matters:** the demand cap is a random draw; excess stems must be culled/disposed at cost.
- **Exact fix:** disclose projected headroom in the cut-window alert; keep the cap authoritative.
- **Positive regression:** over-cap settlement → `CAPACITY_EXCEEDED`, remainder disposed once.
- **Negative regression:** within cap → full settlement.
- **Re-verified:** the seeded per-crop/year cap is still `floristDemandCapBunches`
  (flower-enterprise.ts:219-234) and over-cap requests still fail `CAPACITY_EXCEEDED`
  (flower-enterprise.ts:297-299; line drift from :297) (source-verified).

### OS-03 (Low; fix retargeted) — Pollination gain is real but hive-dependent (Low)
- **Evidence class:** source-verified (factor math); Needs-runtime (end-to-end hive cost)
- **Location:** `src/farmbench/engine/bees.ts:646`.
- **Why it matters:** `fs25_boosted` is a strong sensitivity; an unpaid/failed hive must not yield a premium lot. The bee path applies the factor, but the hive cost-boundedness was not fully traced.
- **Exact fix:** assert hive rental cost is posted for any pollination boost > baseline.
- **Positive regression:** no hive → pollination factor ≤ baseline.
- **Negative regression:** paid hive → boost applied and cost posted once.
- **Re-verified:** `sunflower_flowers` is still `[0.5, POLLINATION_EFFECT_SENSITIVITY['fs25_boosted']]`
  (bees.ts:646, 608). `pollinationFactor` is
  `1 + 0.15 * sensitivity * (2 * coverage * forage - 1)` clamped to
  `[1 - 0.15s, 1 + 0.15s]` (bees.ts:690-715): with no hives the factor is 0.925 (a penalty, so the
  positive regression holds), and with full coverage it is at most 1.075 (source-verified).
- **Correction (enhancement pass):** there is no per-field hive rental to assert. Colonies counted
  by `effectiveHives` are owned hives whose costs are apiary upkeep (feed, treatment, establish);
  contracted colonies settle through the pollination-contract fee (`POLLINATION_BOOKING_FEE_SHARE`
  fallback, apiary-booking-fee.ts). Adding a rental posting at the crop would double-charge the
  apiary. The fix targets the wrong layer.
- **Improved fix:** if a cost assertion is wanted, assert that owned-hive upkeep is the only hive
  cost reaching pollination and that a contracted hive's fee settles exactly once in
  `registry-apiary-contracts` - do not add a crop-side rental charge.

## New findings (enhancement pass)

### NEW-01 - Nutrient export and residue are settled from field-total pounds, not per-acre yield
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `applyFlowerHarvestCompletion` (crop-completion.ts:1499-1517);
  `settleCropNutrientsAtHarvest` (crop-nutrients.ts:331-345); `residueKgHaForHarvest`
  (crop-completion.ts:533-552); `cropNutrientRemovalKgHa` (nutrient-demand.ts:480-519).
- **Why it matters:** `bunches = harvestedYieldPerAcre * field.acres` (:1507), so
  `harvestedPounds = flowerBunchesToPounds(crop.id, bunches)` is a **field total**. It is then
  passed as `harvestedYieldPerAcre` to both `settleCropNutrientsAtHarvest` (:1509-1515) and
  `residueKgHaForHarvest` (:1516). Both helpers convert a per-acre yield to kg/ha, so the N/P/K
  removal and residue returned to the soil are inflated by `field.acres` (10x on a 10-acre field)
  on every cut. The grain path passes the true per-acre yield to the same helper
  (crop-completion-harvest.ts:603-615), proving the intended contract. `NUTRIENT_REMOVALS` for
  `sunflower_flowers` is bunch-denominated (nutrient-demand.ts:392-397), so the inflated pounds
  are converted and over-removed.
- **Exact fix:** divide by acreage before settlement, e.g.
  `const harvestedLbPerAcre = flowerBunchesToPounds(crop.id, harvestedYieldPerAcre)` and pass that
  to both helpers (residue included); keep total pounds only for the lot quantity.
- **Positive regression:** a 10-acre field at 1,000 lb/ac settles the same per-hectare N removal as
  a 1-acre field at 1,000 lb/ac (acreage never enters the kg/ha math; today it settles 10x).
- **Negative regression:** a 1-acre field's settlement is byte-identical before and after the fix,
  and a repeated completion cannot double-remove nutrients.

## Non-findings
- No oilseed alias in host group, bee key or yield mapping; cut counter, cooler gate, persisted-grade settlement, cull refusal and demand cap are implemented.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| OS-01 | Corrected - the +2 °C provisional entry feeds the planting gate and frost-protection eligibility; stand kill uses a separate 0 °C default (water-rights.ts:1253, 1324; agronomy.ts:410, 1789) |
| OS-02 | Confirmed (line drift: `CAPACITY_EXCEEDED` now at flower-enterprise.ts:298) |
| OS-03 | Corrected - pollination factor math confirmed; "hive rental cost" fix retargeted (owned-hive upkeep / contract fee, not a crop-side charge) |
| NEW-01 | New - nutrient/residue settlement uses field-total pounds as per-acre yield (crop-completion.ts:1499-1517) |
