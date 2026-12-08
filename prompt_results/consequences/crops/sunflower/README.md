# Consequence audit — sunflower

Scope: the `sunflower` crop path, its shared Sclerotinia path with `dry_bean`, the hive/pollination
seam and the pound-based settlement. Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for year-boundary claims), `realism_v1` for pollination and
head-rot weather seams. Evidence: **source-verified**, **committed-artifact**, **historical** (leads
only). No **runtime-probed** claims.

## Overall verdict

**Partially functional.** Technical: the pound-denominated oilseed handling, Sclerotinia timing gate
and pollination hive requirement are wired to live callers. Economic: the pound settlement arithmetic
is unit-consistent, but the realised price cannot be asserted without a dispatcher probe.
(`original verdict -> enhanced verdict`: Partially functional -> Partially functional.)

Enhancement pass: 3 confirmed / 0 corrected / 0 invalidated / 1 new. The new Critical is that the
default zoned harvest path bypasses sunflower settlement (no Sclerotinia grade, drydown moisture,
DON, pollination/pest value factor) and stamps a synthetic test weight on a pound lot. No runtime
was re-probed.

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/sunflower.json`: GDD 6.7/38/1200, plant May 1–Jun 15
  (opt May 10–30), harvest Oct 1–Nov 10, 2,200 lb/ac, 25¢/lb, 22,000 seeds/ac, 0.9 stand, N ref 50,
  flags `row_crop`/`stubble_crop`/`pollination_dependent`/`storage_sensitive`, water peak `seed fill`,
  pollination `fs25_boosted`.
- Ky: `sunflower: { overall: 0.85, flowering: 1.15 }` (`src/farmbench/engine/yield.ts:203`), stage map
  `flowering → flowering` (`yield.ts:266`).
- Pollination: `CROP_POLLINATION.sunflower = [0.5, fs25_boosted]` (`src/farmbench/engine/bees.ts:629`);
  `requiredHivesPerAcre`/`pollinationSensitivity` (`bees.ts:650`, `:655`). `pollinationSensitivityForEffect`
  is advisory only (`bees.ts:616`).
- Sclerotinia: `sclerotiniaTimingGrade` (`src/farmbench/engine/crop-quality.ts:2050`) consumed at
  harvest (`src/farmbench/engine/crop-completion-harvest.ts:1064`); `sclerotiniaDiseasePressure`
  (`src/farmbench/engine/pests.ts:569`).
- Grain handling: `oilseed` profile, test weight 28–32 lb/bu (`src/farmbench/catalog/data/grain-handling.json:226`).
- Pound-aware Night shrink: `grainNightShrinkLoss` converts lb↔bu for oilseed weight lots
  (`src/farmbench/engine/drying.ts:392`).
- Settlement: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`),
  `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for handling, pollination requirement, Sclerotinia timing, settlement gate.
- Economic: **plausible, not re-probed**; pound arithmetic is unit-consistent but unexecuted.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
