# Stage 2 — Stone scoring

**Question:** trace `stoneBruiseDockagePct`; is a stony field's dockage computed
and stored on the lot?

**Docs:** [[enterprise-economics#Enterprise economics#Varieties and soil grading]],
[[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]],
[[crop-operations#Crop operations#Harvest losses and field history]].

## What the source shows

`src/farmbench/engine/soil-grading.ts#stoneBruiseDockagePct` (lines 324–327)
returns `round(load * 0.04 * 10000) / 10000` for `load` clamped to 0..3, i.e.
0/4/8/12%. `#stoneDockageSensitivityForCrop` (lines 312–321) scales it 1.5× for
root crops (potato, sugar beet, dry bean), 0.5× small grains, 0.6× pumpkin and
0.7× oilseeds. It has three live call sites:

- `src/farmbench/engine/soil-grading.ts#stoneQualityFactor` (lines 250–256),
  folded into `#soilGradingQualityFactor` (line 545);
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
  (lines 911–916), which passes the result **both** to the harvested quantity
  (`(1 - stoneDockage)` at line 1427) **and** to `gradingFactor` → `settledValueFactor`
  (lines 918–952, 1367–1379);
- `src/farmbench/engine/soil-grading.ts#stoneBruiseRiskPct` (lines 371–382),
  an observation-only read used by `observe-views.ts`.

`harvestToInventory` (`src/farmbench/engine/harvest.ts`, lines 808–966) is the
lot-mint choke point. It accepts `bruisePct` and `stoneStatePct` (line 117) and
stamps `bruisePct` on the lot (line 949), but **no caller ever passes
`stoneStatePct`, `diggerTypeId` or `handHarvestHandling`** (grep across `src`;
the only occurrences are the type and read inside `harvest.ts`/`crop-quality.ts`).
The documented "stony ground bruises lifted roots" branch (lines 865–876) is
therefore dead.

## What the probes show

Seed 1, opening F-001 (loam, class B, 40 ac, stone 2):

| stone load | `stoneBruiseDockagePct` | `stoneDamageProbability` | potato `stoneQualityFactor` |
|---|---|---|---|
| 0 | 0 | 0 | 1.00 |
| 1 | 0.04 | 0.10 | 0.94 |
| 2 | 0.08 | 0.20 | 0.88 |
| 3 | 0.12 | 0.30 | 0.82 |

A seed-1 whole-field potato harvest through
`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`:

| field condition | lot quantity | lot value (c) |
|---|---|---|
| stone 0 | 11,584 | 10,923,712 |
| stone 2 | 10,194 | 8,461,020 |

`10,194 / 11,584 = 0.88` and `8,461,020 / 10,923,712 = 0.7745 = 0.88²`. The same
dockage is charged once on the quantity and once on the per-unit value.

## What is broken

1. **Double application (F3).** One bruise share is multiplied into both
   quantity and value, so a root crop at stone load 3 realizes
   `0.82 × 0.82 = 0.6724` (a 32.8% loss) from a dock the docs describe as
   0.04/load (12% base, 18% at root sensitivity).
2. **Dead input path (F6).** `stoneStatePct`/`diggerTypeId`/`handHarvestHandling`
   are documented on `HarvestLotInput` but never supplied, so the lot's stamped
   bruise never reflects the field's stone state directly; it only reflects
   rock ingestion (`bruisePct` at `crop-completion-harvest.ts` lines 1265–1274).
3. **Not applied on the default harvest path.** `settleZonedHarvest`
   (`src/farmbench/engine/crop-zone-commit.ts`, lines 307–685) never calls
   `stoneBruiseDockagePct` or `soilGradingQualityFactor`. A seed-1 zoned potato
   harvest at stone 0 and stone 3 both minted 5,618 units worth 5,191,032c.
   Every opening field has zones (`src/farmbench/engine/scenario.ts`, lines
   729–750), so this is the default path (see Stage 6).

## Verdict

**PARTIAL on the whole-field seam, BROKEN on the default zoned path.** The
helper is real and stored on the lot when that seam runs, but it is
double-charged and absent from the path a normal run uses.

## Fix

- Pick one channel for the bruise dock: either `(1 - stoneDockage)` on quantity
  or `stoneQualityFactor` on value. If both are wanted, partition the published
  fraction (for example 2% quantity loss + 2% quality loss per load) and
  document each in `lat.md/enterprise-economics.md`.
- Pass `stoneStatePct = (field.stoneLoad ?? 0) * 4` and the resolved
  `diggerTypeId`/`handHarvestHandling` from `applyHarvestCompletion` into
  `harvestToInventory` and `harvestQualityOverlay`.
- Fold `soilGradingQualityFactor` and the stone dock into `settleZonedHarvest`
  (see Stage 6).
