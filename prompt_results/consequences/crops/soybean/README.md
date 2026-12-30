# Consequence audit — soybean

Audit of what follows neglected, delayed, mistimed, unharvested or mis-stored `soybean` (`prompts/consequences/crops/03-soybean.md`). Re-derived source-first from the current tree on 2026-12-29. The crop's two roles — a high-value harvested oilseed and a rotation partner leaving a 40 lb/ac nitrogen credit plus a +2% rotation quality credit — are both traced through live callers.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The soybean catalog row, planting/harvest windows, calibrated late-planting tiers, pod-fill water stress, light pollination, shatter curve, drying/storage/spoilage chain, legume N credit, rotation quality credit and specialty identity gates all resolve to live source symbols and persisted effects. Two real gaps break requested chains, plus one disclosure gap:
  1. **High** — `soybean` is absent from `FROST_CROP_HARDINESS_C` (`src/farmbench/engine/weather.ts:56`), so `isFrostTenderCrop('soybean')` is false: `frostPlantingGate` (`water-rights.ts:1322`) and `frostHarvestGate` (`weather.ts:1546`) never gate soybean, and the N1 "plant late then frost at R2 ⇒ persisted frost stand failure/replant cost" chain is unreachable from the public planting tool. (The in-season agronomy kill gate still prices a sub-zero frost through the 0 °C default hardiness.)
  2. **Medium** — an unharvested soybean stand leaves no persisted rollover legacy: `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:713`) publishes only `pumpkin` and `dry_bean`, so `withUnharvestedCarryoverMarker` is a no-op for soybean; no field-history row, no next-year planting-fitness haircut, no `field:unharvested` notice. The stand itself stays on the field and blocks a new planting with `FIELD_OCCUPIED` / `REPLANT_REQUIRED`.
  3. **Low** — `harvestWindowBlock` (`src/farmbench/tools/harvest-gates.ts:48`) blocks only `dry_bean`/`sugar_beet` (or a year-offset window), so a soybean stand can be carried past Nov 15 with no dated harvest deadline in `namedDeadlines`; the earliest warning is the generic `crop:standing_shatter` alert.
- **Economic result: Not re-probed.** No fixed-seed public-dispatcher probe was run (runtime behaviour is not re-probed by default and no operator authorization was supplied). Every economic number in this report is **source-derived arithmetic** (`source-verified`), not a measured run outcome.

Both roles otherwise hold: the 40 lb/ac credit is banked to the soil N pool at harvest exactly once (consecutive soybean never stacks, and replay cannot re-credit because the stand is cleared), the +2% rotation quality credit reaches an eligible successor at planting/quality, and a food-grade/high-oleic lot cannot be relabelled into a premium after a drying or storage failure.

## Run identity (default unless stated)

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for stability) |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` (`scenario.ts:522`): field `F-001` (40 ac, loam, one parcel), no crop stand, no soybean seed in opening inventory, no apiary |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for year-boundary and rotation claims) |
| Seam ruleset | `realism_v1` for pollination and late-autumn moisture seams |

Identity separation: field id `F-001`; stand `cropStand.cropId = 'soybean'`; lot product id `inventory[].productId = 'soybean'` (a programme lot also carries `specialtyIdentity.programmeId` ∈ {`ip_soybean`, `high_oleic_soybean`}). Catalog id `soybean` throughout.

## Evidence classes used

| Class | Count in this pass | Meaning |
|---|---|---|
| `source-verified` | all material claims | Read directly from current `src/` and `lat.md/`; caller chains checked with ripgrep; no runtime execution |
| `committed-artifact` | catalog JSON + `grain-handling.json` soybean row | Committed catalog values (window, GDD, ceiling, price, seeds/ac, holding profile) |
| `runtime-probed` | none | No dispatcher, test, lint, typecheck, `lat check`, or provider executed |
| `historical` | prior entity-readiness findings SB-01..SB-07 | Prior work cited only in [findings-and-fixes.md](findings-and-fixes.md) |

## Catalog identity (source-verified + committed-artifact)

- GDD 10/30/1200, basis `season`, `vernalization_included: false`.
- Plant May 10–Jun 25 (run days 71–117), optimal May 20–Jun 5 (run days 81–97), `minSoilTempC` 10, calibrated optimal `optimalStartDay` 140 / `optimalEndDay` 156 (Jan DOY), late tiers 157–166 at 0.004/day then 167+ at 0.012/day, final planting day 166 (Jun 15) after which coverage is voided (`FINAL_PLANTING_VOID_FACTOR` 0.7).
- Harvest Sep 25–Nov 15 (run days 209–260).
- 70 bu/ac ceiling, 1,150¢/bu spot reference, 140,000 seeds/ac, 0.875 typical final stand.
- N reference 30 lb/ac; `nitrogen_credit_lb_ac` 40.
- Flags: `row_crop`, `stubble_crop`, `pollination_dependent`, `storage_sensitive`; `pollination_effect: "light"`; `water_sensitivity_peak: "pod fill"`.
- `STORAGE_SENSITIVE_CROP_IDS` includes `soybean` (`crops.ts:256`); `SPECIALTY_CROP_IDS` does **not** (`crops.ts:219`) — soybean uses grain rules plus `specialtyIdentityGates` terms.
- Grain handling (`grain-handling.json`): `handling_class: grain`, harvest moisture 13–18%, maturity 25–30%, drydown 1–1.5 %/day, ideal 13%, drying gate 13%, severe gate 18%, shrink 3%/point, short-term holding 72–120 h, safe storage 11–13%, test weight 60 lb/bu.
- Pollination table (`pollination-crops.ts`): `soybean: [0.25 hives/ac, 0.25 sensitivity]` `light`.
- Water stress `WATER_STRESS_KY.soybean = { overall: 0.85, R1_R2: 0.5, R3_R5: 1.1 }` (`yield.ts:199`).
- Flowering heat `FLOWERING_HEAT_RULES.soybean` (32 °C, 3 %/day, 4 hot days, kill 38 °C/4 days, stage `R1_R2`) (`timing-curves.ts:585`).
- Calibrated drydown/shatter: 0.5 bu/ac per point below 11.0% moisture (`calibrated-weather.ts:499`).

## What is implemented (summary)

- **Reachability**: `plant_field` (order 11), `spray_field` (15), `irrigate_field` (15.1), `fertilise_field` (16), `harvest_field` (17), `scout_field` (17.5), `manage_storage` (25), `store_grain` (26), `sell_spot` (22, evening), `sell_direct` (78), `settle_elevator` (54), `sign_specialty_contract` (31.5), `settle_specialty_contract` (33), `get_replant_advice`, `get_field_status`, `get_crop_guide`, `get_apiary_quality` are registered and phase-gated. Out-of-window planting commits with a visible `outside_catalog_window` warning, a calibrated late-tier yield factor and a voided-coverage factor.
- **Stateful damage**: frost (in-season kill gate at 0 °C default), drought (`WATER_STRESS_KY` via ET deficit), heat (flowering), hail, disease (`infectionPressure`), pest pressure and pollination fold into `cumulativeQuality` (geometric daily product) and settle at harvest; combine settings produce cracked grain and dockage; soybean shatter uses the calibrated 0.5 bu/ac-under-11% curve and the generic standing-shatter curve; wet lots carry a wet-holding clock and mycotoxin index.
- **Propagation**: soil N, weed seedbank, pathogen pressure, compaction and bin conditions pass to the following crop and neighbours; the legume N credit is a soil-pool mutation; the +2% rotation credit reaches the successor at planting via `plantingRotationQuality` and in daily quality via `refinedRotationQualityFactor`.
- **Observation**: alerts exist for replant/population, crust, flowering heat, infection, standing shatter, water stress, bloom-spray hive risk, wet-holding limit, silo heating and aeration opportunity, each with a resolved `enablingTool`.
- **Recovery**: replant (`plant_field replant=true` after `get_replant_advice`), corrective spray, `manage_storage action=dry_batch`/`aerate`, disposal (`dispose_expired_finished_good`, refused-lot disposal fallback).
- **Valuation/refusal**: `cropQualityRefusal` + severe-moisture gate (`assertLotSaleable`) gates `sample` at every outlet; `settledLotPriceCents` → `buildSettlementTicket` → ledger; `specialtyIdentityGates` gates programmes; `ipBackedContractFactor` prices an un-contracted IP soybean lot at 0.8.
- **Settlement**: harvest, haul, drying/dryer batches, sale and elevator tickets are once-keyed; harvest `once` is enforced by clearing the stand; NAV follows `computeNav`.

## Coverage caveats

- No runtime probe: every consequential magnitude is source-derived and labelled as estimate/source-derived arithmetic where a magnitude is quoted.
- Window/deadline math was recomputed from current constants (run-day conversions: day 1 = Mar 1); no full simulator pass was run.
- The advisory-only helpers `waterStressFactor` and `lodgingLossFactor` are not live settlement multipliers; the live paths are `etDeficitYieldFactor`/`WATER_STRESS_KY` and `lodgingStressFactor` respectively.
- Field sprout damage (`sproutDamagePctForHarvest`) is modelled only for `winter_wheat`; soybean's post-maturity wet exposure is priced through standing shatter, harvest moisture/rewet and storage mycotoxin, not a field sprout-damage grade. Recorded as an observation-level caveat in [findings-and-fixes.md](findings-and-fixes.md).
- The stale duplicate `gate-08-valued-and-refused.md` was not present in this checkout; the deliverable is `gate-08-valued-and-refused-correctly.md`.

## Report contents

- [verification.md](verification.md) — anchor/table verification and non-re-probe statement
- [causal-chain-matrix.md](causal-chain-matrix.md) — scenario × stage matrix
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes and regressions
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
