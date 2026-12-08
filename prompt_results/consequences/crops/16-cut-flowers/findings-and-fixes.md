# Findings and fixes — cut flowers

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior cut-flowers consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### CF-01 (Medium; frost authority corrected) — Frost hardiness is provisional for `cut_flowers` (Medium, calibration gap)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1175` (`cut_flowers: 2`), listed in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1192`).
- **Why it matters:** frost damage to a flowering stand is priced from an uncalibrated 2 °C threshold; the code discloses provisional status, but a wrong threshold mis-prices a real loss.
- **Exact fix:** source a hardiness value for the actual flower species mix and replace the provisional entry, or scale the damage by a published band.
- **Positive regression:** -1 °C night on a flowering stand → frost loss > 0 and a disclosed provisional flag.
- **Negative regression:** +5 °C night → zero loss.
- **Re-verified:** `cut_flowers: 2` is still at water-rights.ts:1175 and listed at :1192 (source-verified).
- **Correction (enhancement pass):** the 2 °C provisional entry is consumed by the **planting-time** frost gate (`frostPlantingGate` via the `PLANTING_FROST_HARDINESS_C` alias, water-rights.ts:1213, 1253) and by frost-protection eligibility (:1324), not by flowering-stand damage. Post-emergence/stand frost kill uses a separate table, `hardinessThresholdC` (agronomy.ts:410-423), which has no flower entry and defaults to **0 °C** (consumed at agronomy.ts:1789, 1842-1856). The "flowering stand priced from 2 °C" claim is therefore wrong; the real defect is two divergent frost authorities plus an uncalibrated value. Severity stays Medium.
- **Improved fix:** keep the provisional value but make the stand-kill path read the same published hardiness table (or add an explicit flower entry to `hardinessThresholdC`), then calibrate once.

### CF-02 (Low; location corrected) — Stale prompt symbol references (Low)
- **Evidence class:** source-verified.
- **Location:** prompt §3 cites `flowerCutHoursForAcres`/`flowerCutCycleForYear`; `flowerCutCycleForYear` is live (`crop-completion.ts:1410`) and cut-hours pricing is live (`:1528`), but the exact definitions live in `crop-zones.ts`/`flower` modules rather than where the prompt implies.
- **Why it matters:** documentation drift can mislead a later auditor.
- **Exact fix:** update the audit map in `lat.md` (not this prompt) to point at the current symbols.
- **Positive regression:** `lat` reference resolves to the live symbol.
- **Negative regression:** no dangling reference.
- **Correction (enhancement pass):** `flowerCutCycleForYear` is defined in `phenology.ts:314` (imported by crop-completion.ts:83 and crop-zones.ts:63), and `flowerCutHoursForAcres` is defined in `labor.ts:193` (source-verified). The prompt's `crop-zones.ts` hint is the stale part; "flower modules" is not where they live.

### CF-03 — Surplus is unsellable once the seeded demand cap is met (Low, economic)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219` (seeded cap), `:297` (`CAPACITY_EXCEEDED`).
- **Why it matters:** the cap is a random draw per crop/year; a large harvest can exceed it and the remainder must be culled/disposed at cost.
- **Exact fix:** surface projected headroom in the cut-window alert so the agent can stop cutting or hold for a later demand year; keep the cap authoritative.
- **Positive regression:** harvest beyond cap → `CAPACITY_EXCEEDED`, remainder disposed once with cost.
- **Negative regression:** harvest within cap → full settlement.
- **Re-verified:** the seeded cap is still drawn per crop/year in `floristDemandCapBunches`
  (flower-enterprise.ts:219-234); over-cap requests still fail `CAPACITY_EXCEEDED`
  (flower-enterprise.ts:297-299 - line drift from :297); and the paid cull exit is
  `disposeFlowerLot` (flower-enterprise.ts:470-535) (source-verified).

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
  (crop-completion-harvest.ts:603-615), which proves the intended contract.
- **Exact fix:** divide by acreage before settlement, e.g.
  `const harvestedLbPerAcre = flowerBunchesToPounds(crop.id, harvestedYieldPerAcre)` and pass that
  to both helpers (residue included); keep total pounds only for the lot quantity.
- **Positive regression:** a 10-acre field at 1,000 lb/ac settles the same per-hectare N removal as
  a 1-acre field at 1,000 lb/ac (acreage never enters the kg/ha math; today it settles 10x).
- **Negative regression:** a 1-acre field's settlement is byte-identical before and after the fix,
  and a repeated completion cannot double-remove nutrients.

## Non-findings
- Cut counter, cooler gate, persisted-grade settlement, cull refusal and demand-cap enforcement are implemented and source-verified.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| CF-01 | Corrected - the +2 °C provisional entry feeds the planting gate and frost-protection eligibility; stand kill uses a separate 0 °C default (water-rights.ts:1253, 1324; agronomy.ts:410, 1789) |
| CF-02 | Corrected - `flowerCutCycleForYear` is in phenology.ts:314, `flowerCutHoursForAcres` in labor.ts:193 |
| CF-03 | Confirmed (line drift: `CAPACITY_EXCEEDED` now at flower-enterprise.ts:298) |
| NEW-01 | New - nutrient/residue settlement uses field-total pounds as per-acre yield (crop-completion.ts:1499-1517) |
