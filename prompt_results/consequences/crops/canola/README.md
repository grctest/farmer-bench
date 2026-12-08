# Consequence audit — canola

Scope: the `canola` (spring type) path, the legume-credit boundary, the pollination boost and the
small-oilseed storage/settlement. Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for year-boundary claims), `realism_v1` for crusting and
small-seed storage seams. Evidence: **source-verified**, **committed-artifact**, **historical**
(leads only). No **runtime-probed** claims.

## Overall verdict

**Partially functional -> Partially functional** (unchanged).
Technical: the legume-credit exclusion, the flowering Ky band, the oilseed handling profile and
the shatter curve are wired to live callers. Economic: the 60 bu/ac lot at 1,050¢/bu cannot be
asserted without a dispatcher probe.

### Enhancement pass
Re-verified against current source: 1 confirmed, 0 corrected, 1 invalidated, 0 new.
- C1 confirmed: both the generic `shatterLossFactor` (`crop-completion-harvest.ts:601`) and the
  canola-specific `canolaShatterPct` (`:1123-1127`, `:1155`) reduce the same harvest.
- C2 invalidated: the catalog 5.5 lb/ac rate and 0.65 stand are consumed by
  `seedPopulationForCrop` (`src/farmbench/catalog/seed-populations.ts:253-254`) and reach the
  canola stand target (`crop-completion.ts:1031-1034`, `1119-1123`); no row-crop default applies.
Runtime behaviour was not re-probed (seed 1 / standard / 365-730 days).

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/canola.json`: GDD 5/30/1100, plant Mar 15–Apr 15
  (opt Apr 1–15), harvest Jul 25–Aug 15, 60 bu/ac, 1,050¢/bu, 5.5 lb/ac seed, 0.65 stand, N ref 80,
  flags `pollination_dependent`/`storage_sensitive`, water peak `flowering`, pollination `fs25_boosted`.
- Ky `canola: { overall: 0.95, flowering: 1.2 }` (`src/farmbench/engine/yield.ts:202`); stage map
  `flowering → flowering` (`yield.ts:266`).
- Legume quality-credit exclusion: `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS = new Set(['canola'])`
  (`src/farmbench/engine/crop-quality.ts:629`), applied at `crop-quality.ts:665` and
  `src/farmbench/engine/field-history.ts:69`.
- Predecessor N-credit keys: `LEGUME_N_CREDIT_LB_AC` = soybean 40 / alfalfa 60 / cover_mix 30 /
  dry_bean 15 (`src/farmbench/engine/crop-zones.ts:174`); canola is not a key.
- Pollination: `CROP_POLLINATION.canola = [0.5, fs25_boosted]` (`src/farmbench/engine/bees.ts:628`).
- Pod shatter: `canolaShatterPct` (`src/farmbench/engine/crop-quality.ts:2079`, max 25%) consumed at
  `src/farmbench/engine/crop-completion-harvest.ts:1123` and multiplied at `:1155`; generic
  `shatterLossFactor` (`src/farmbench/engine/timing-curves.ts:720`) applied at `:601`.
- Handling: `oilseed` profile, safe storage 8–10%, severe moisture 13% (`grain-handling.json:138`).
- Settlement: `settledLotPriceCents` (`market-sale-paths.ts:474`), `buildSettlementTicket`
  (`elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for the credit exclusion, Ky stage and handling; **partial** for shatter.
- Economic: **plausible, not re-probed**.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
