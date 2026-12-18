# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Prompt: `prompts/consequences/crops/17-ornamental-sunflower.md`. All deliverables are in
`prompt_results/consequences/crops/17-ornamental-sunflower/` (the exact `17-` path required by
this prompt). Prior reports under `prompt_results/consequences/crops/ornamental-sunflower/` and
`cut-flowers/` are treated as **historical leads only**; every claim below was re-derived from
current source.

## Scope

`sunflower_flowers` is the annual ornamental cut-stem crop, never oilseed `sunflower`. Verified
catalog truth (`src/farmbench/catalog/data/crops/sunflower_flowers.json`, `catalog/crops.ts`,
`catalog/schemas.ts`):

- `CROP_IDS` member and `FLOWER_CROP_IDS` member (`schemas.ts:44-69`); `category: 'flowers'`,
  `stand_life_years: 1`, `flags` include `ornamental`/`pollination_dependent`.
- Per-cut GDD 720 °C·d, base 6.7 °C, upper 38 °C (JSON `:15-21`); planting days 121–166
  (May 1 – Jun 15), optimal 130–150 (May 10–30), 18,000 seeds/ac.
- Three cut windows Jul 5–25, Aug 5–25, Sep 5–25 (JSON `:6-14`);
  `expected_cuts_per_year: 3`, `maturity_stage: flowering`.
- `fs25_boosted` pollination; `water_sensitivity_peak: flowering`; 95 lb N/ac reference;
  `yield_ceiling` 5,400 bunch/ac; base price 900¢/bunch.
- Grade ladder `florist_a/b/c/cull` (`flower-contract.ts:33-39`), sale unit `bunch`
  (`:25`), 8 stems/bunch and 1.2 lb/bunch (`:46-62`), cooler `flower_cooler`
  (`infrastructure-assets.ts:370-380`: 2,400-bunch capacity, 3.5 °C / 92.5 % RH, 400,000¢
  capital, 500,000¢ resale basis).

Covered entities: the crop row; the stand cut-cycle (`createFlowerCuttingState`,
`flowerCutting.cutsThisYear`, `flowerCutCycleForYear`, `flowerStandHarvestReady`); bunch lots
(`flowerHarvestGrade`, `flowerLotGrade`, `storageQuality.flowerQuality`, `advanceFlowerQuality`);
and the rotation/florist outlet (`ROTATION_PATHOGEN_HOST_GROUPS.sclerotinia`,
`floristDemandCapBunches`, `settleFloristDemand`, `disposeFlowerLot`).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days used for year-boundary claims |
| Realism variant | `realism_v1` where zone/weather/pollination seams matter |
| Repeat seeds | `2` and `3` designated for confirmation; not executed |
| Runtime probing | **Not re-probed.** No fixed-seed dispatcher probe was authorized. No tests, lint, typecheck, `lat check`, full checks, providers or live models were run. |

## Evidence classes

- **source-verified** — read directly in current `src/farmbench/**` (the bulk of this audit).
- **committed-artifact** — catalog JSON, `lat.md/` design docs, root `README.md`/`CHANGELOG.md`.
- **runtime-probed** — none in this audit.
- **historical** — prior `prompt_results/` reports; leads only, never treated as truth.

A helper, constant, notice or catalog row without a live caller is **not** counted as an
implemented consequence; where that is the case it is called out explicitly (e.g.
`frostHardinessIsProvisional`, `flowerDemandRolloverSnapshot`, `flowerLotMassPathRefusal`).

## Overall verdict

**Partially functional.**

### Technical support — **Partially functional**

Implemented and reachable end-to-end (source-verified): closed flower identity and bunch units;
per-cut GDD with three calendar cut windows; one shared `flowerStandHarvestReady` gate for
whole-field and zoned booking, re-checked at whole-field completion; whole-field cut settlement
that refuses an unserviceable cooler with `COOLING_REQUIRED` and queues the order with the stand
intact; hand-cut crew/PPE labour posting; state-derived florist grade with the canonical haircuts
(`GRADE_DISCOUNTS`: 0/0.08/0.22/0.65); nightly vase-life decay; `hold_flowers` cooler holding with
`COOLER_FULL`/`COOLING_REQUIRED`; a seeded annual florist demand cap (120–480 bunches) with a
once-per-crop/year/day settlement key; a cull-only channel and paid `disposeFlowerLot`;
`sclerotinia` host-group rotation pressure at planting; a live 2 °C provisional frost hardiness
entry; and bunch-only refusal at bushel paths.

Fourteen source-verified gaps prevent a "fully functional" verdict (full detail in
`findings-and-fixes.md`): the dominant high-severity seam is that a flower lot minted by a cut is
never linked to the cooler and decays at the cooler setpoints even when unheld, so
`COOLER_FULL` never gates a sale and `hold_flowers` has no quality benefit (F1); the zoned cut
bypasses the whole-field cooling gate entirely (F2); the cooler is double-counted in NAV (F8);
florist settlement has no cooling gate (F3); the `hold_flowers` recovery hint resolves to a tool
that refuses ornamentals (F4/F14); flowering heat and sclerotinia timing never reach the florist
grade (F5/F6); a culled settlement remainder keeps its premium book value (F7); and the
unharvested-carry marker, hive/window alerts, year-boundary assertion and irrigation peak weight
have seams or no live writer/caller (F9–F13).

### Economic result — **Partially functional; no outcome was executed**

Catalog-derived (not realized): one acre can yield up to 5,400 bunches across three cuts at a
900¢/bunch reference (4,860,000¢ gross). `applyFlowerHarvestCompletion` prices each lot at
`900 × qualityFactor × flowerCutHoursValueFactor`; the booked-hours factor is 0.75 at 1 ac
(8 h), 0.6 at 2 ac (16 h) and 0.5 at ≥3 ac (24 h cap; `labor.ts:201-215`). Real input costs in
current source: seed at 18,000/ac; hive acquisition 25,000¢ and live pollination-contract fee
6,500–9,000¢/colony (midpoint 7,750¢; the catalog's 5,000¢ row is legacy/superseded);
hand-cut crew 3 hands, 8 h/ac, 32,000¢/ac (`scheduler/capacity.ts:190-196`); cooler 400,000¢
capital and 1,710¢/day operating at its published setpoints; 25¢/bunch disposal. The seeded
annual florist demand cap is only 120–480 bunches/crop/year, so `settle_florist_demand` absorbs
roughly 2–9 % of a one-acre three-cut output; the rest must use `florist_direct` (2,400
bunches/day, 18 % premium), `flower_cull` (−60 %, cull only) or paid disposal. These are catalog
inputs, not realized revenue.

## Coverage caveats

- Runtime was not re-probed; every dynamic claim is source-derived or committed-artifact.
- Seeds 2 and 3 and the 730-day run were not executed; year-boundary statements are code-derived
  from `flowerCutCycleForYear`, `flowerDemandRolloverSnapshot` and `advanceCropStandTick`.
- The three-cut season was not executed. `stageForStandGdd` holds a flower stand at `flowering`
  from 50 % of 720 °C·d (360 °C·d), so whether all three windows can be reached is a weather
  outcome, not asserted here.
- All non-test Markdown directly under `lat.md/` was scanned; flower, tool, market, finance,
  scoring and state docs were read in full; root `README.md` and `CHANGELOG.md` were read.
- No live mildew/residue-contamination seam for cut stems was found; the generic greenhouse
  disease factor has no flower-specific caller. Reported as a coverage gap, not invented.
- Prior-report numbers corrected against current source: demand cap is 120–480 (not 38–39),
  pollination fee midpoint is 7,750¢ (not 5,000¢), and `flowerDemandRolloverSnapshot` has no
  live caller. All prior findings were re-verified and remain open (see `findings-and-fixes.md`).
