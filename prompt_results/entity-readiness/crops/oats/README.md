# oats — FarmBench individual-entity readiness audit

Entity: `oats` ("Oats"), the single spring small-grain field crop.
Prompt: `prompts/plan-prompt/crops-05-oats.md`.
Audit mode: **source-verified** (current source + current design docs only). No test
command, no fixed-seed dispatcher probe, and no live model-provider call was run.

## Persona record

| Item | Value |
|---|---|
| Seed | `1` (fixed, recorded; not assumed profitable) |
| Ruleset | `realism_v1` (the only ruleset; `resolveRunConfig` forces it) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days (4 phases × 365 ticks) |
| Runtime probe | Skipped by operator constraint — runtime behaviour **not re-probed** |
| Evidence classes used | source-verified, historical (prior report only), not re-probed |

Reference empty set: seed `1` profitability / generic reference profitability is **not**
treated as proof that `oats` works. Economic viability is reported separately from
technical support and is **not verifiable** from source alone.

## Overall verdict

- **Overall: Partially functional**
- **Technical support:** the `oats` life cycle is substantially implemented in current
  source: catalog identity and 2.5 bu/ac seed at 32 lb/bu, 1,100 GDD at a 4.4 °C base,
  90 bu/ac ceiling, 400¢/bu spot reference, crop-specific grain-handling profile
  (32 lb/bu, 16% severe gate, 12–13% safe band), mulch/straw/stubble flags, small-grain
  Ky and 60 lb/ac N guidance, Night storage rot, and one graded-lot sale authority are
  all live. Material gaps remain in channel coverage and food-grade paperwork gates.
- **Economic viability:** **not verifiable**. No fixed-seed oats economics lane exists and
  no runtime probe was permitted; source truth cannot establish profitability.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog and discovery | [stage-01-identity.md](stage-01-identity.md) | fully functional |
| 2 | Site and soil: best/worst ground | [stage-02-site-soil.md](stage-02-site-soil.md) | fully functional |
| 3 | Nutrition: good and bad | [stage-03-nutrition.md](stage-03-nutrition.md) | fully functional |
| 4 | Weather and climate | [stage-04-weather.md](stage-04-weather.md) | fully functional |
| 5 | Management practices | [stage-05-practices.md](stage-05-practices.md) | fully functional |
| 6 | Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | fully functional |
| 7 | Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | fully functional |
| 8 | Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | partially functional |
| 9 | Harvest execution and grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | fully functional |
| 10 | Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) | partially functional |
| 11 | Storage and spoilage-to-price | [stage-11-storage.md](stage-11-storage.md) | fully functional |
| 12 | Unsellable and failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | fully functional |
| 13 | Profit, invariants, repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/crops/oats.json`: GDD `4.4/29/1100`, `vernalization_included:false`,
  planting Mar 20–Apr 25 (optimum Apr 1–15), harvest Jul 5–25, 90 bu/ac ceiling,
  400¢/bu, N reference 60 lb/ac, 2.5 bu/ac seed, 0.85 final stand, 340 L/ha,
  flags `stubble_crop`/`storage_sensitive`/`straw_yielding`.
- `src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS.oats = 32`.
- `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP.oats = 'oats'`,
  `seedCountMetadataFor('oats') = 15,500 seeds/lb` ⇒ 2.5 × 32 × 15,500 = 1,240,000
  planted seeds/ac, final stand 1,054,000/ac (band 0.5–1.8 M).
- `src/farmbench/catalog/data/grain-handling.json`: oats profile — harvest 14–18%,
  ideal 12.5–13%, severe 16%, safe storage 12–13%, test weight 32 lb/bu,
  short-term holding 120–168 h, mould/high-airflow note.
- `src/farmbench/engine/timing-curves.ts`: oats `PLANTING_SLOPES` optimum day 100 at
  a 4 °C soil gate, `spring_grain` calibrated window 91–115, day-120 final planting,
  `FINAL_PLANTING_VOID_FACTOR = 0.7`, `CONTRACT_FALLBACK_FACTOR = 0.8`,
  `MULCH_BONUS_CROPS` includes oats.
- `src/farmbench/engine/crop-completion-harvest.ts`: straw byproduct lot
  `L-<order.id>-STRAW` (`straw-bedding`, kg) minted for `straw_yielding` crops.
