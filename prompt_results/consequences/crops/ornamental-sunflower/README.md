# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Prompt: `prompts/consequences/crops/17-ornamental-sunflower.md`. Deliverables live in the
repository's existing target folder `prompt_results/consequences/crops/ornamental-sunflower/`
(the prompt numbers the folder `17-ornamental-sunflower`; this repo keeps the unnumbered name).
The prior audit in this folder is **historical only** and was re-verified against current source.

## Scope

`sunflower_flowers` is the annual ornamental cut-flower crop, never the oilseed `sunflower`:
catalog `FLOWER_CROP_IDS` member, `stand_life_years: 1`, `fs25_boosted` pollination,
18,000 seeds/ac, 720 °C·d per cut at base 6.7 °C / upper 38 °C, planting May 1 – Jun 15,
three cut windows (Jul 5–25, Aug 5–25, Sep 5–25), 95 lb N/ac reference, bunch sale unit,
8 stems/bunch and 1.2 lb/bunch, `florist_a/b/c/cull` grades, `flower_cooler` cold holding,
and the florist / `sclerotinia` rotation outlet.

Covered entities: the crop row, the stand cut-cycle (`createFlowerCuttingState`,
`cutsThisYear`, `flowerCutCycleForYear`, `expectedCutsPerYear: 3`), bunch lots
(`flowerHarvestGrade`, `flowerLotGrade`, `storageQuality.flowerQuality`), and the
rotation/florist outlet (`ROTATION_PATHOGEN_HOST_GROUPS`, `floristDemandCapBunches`,
`settleFloristDemand`).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary claims |
| Realism variant | `realism_v1` where zone/weather/pollination seams matter |
| Runtime probing | **Not re-probed** — no probe is authorized; no tests, lint, typecheck, `lat check`, full check or provider was run |

## Evidence classes

- **source-verified** — read in current `src/farmbench/**` source (the bulk of this audit).
- **committed-artifact** — catalog JSON, `lat.md` design docs, tests and README/CHANGELOG.
- **runtime-probed** — none. No runtime behavior was re-probed in this audit.
- **historical** — prior `prompt_results/` reports; used only as leads and never as truth.

## Overall verdict

**Partially functional.**

### Technical support

**Partially functional.** Implemented and reachable end-to-end: catalog identity and
bunch units (`FLOWER_SALE_UNIT`, `FLOWER_STEMS_PER_BUNCH`, `FLOWER_NET_WEIGHT_LB_PER_BUNCH`),
per-cut GDD with three catalog windows, the shared `flowerHarvestReady` gate for whole-field
and zoned cuts, whole-field cut settlement with a `COOLING_REQUIRED` queue, state-derived
florist grading and the canonical grade haircut, nightly vase-life decay, cooler holding with
`COOLER_FULL`/`COOLING_REQUIRED` refusal codes, a seeded annual florist demand cap with a
once-per-crop/year/day settlement key, the cull-only channel plus paid `disposeFlowerLot`,
`sclerotinia` host-group rotation for the flower row, a live 2 °C frost-hardiness entry
(provisional; its disclosure list is only consumed by perennial blocks), bunch-only mass-path refusal, harvest summaries, and cooler operating
cost at Night.

Material gaps, all source-verified (see `findings-and-fixes.md`): an unheld flower lot decays
at the cooler setpoints stamped at harvest and can be sold without ever occupying cooler
capacity, so `COOLER_FULL` never gates a sale and `hold_flowers` has no quality benefit; the
zoned cut bypasses the whole-field cooling gate and stamps no cooler setpoints; the dedicated
florist settlement has no cooling gate; the `hold_flowers` enabling-tool alias resolves to
`hold_produce`, which rejects ornamental lots; persisted flowering heat never reaches the
florist grade; the `sclerotinia` harvest-timing grade is not consumed for flower crops; a
culled settlement remainder keeps its premium book value in NAV; and the flower cooler is
valued twice in NAV (structure basis plus registered infrastructure asset).

### Economic result

**Partially functional; no realized outcome was executed.** Catalog-derived at the published
ceiling and a full-quality `florist_a` cut, one acre can yield up to 5,400 bunches across
three cuts at a 900¢/bunch reference (4,860,000¢ gross). The realized per-bunch price is
lower: `applyFlowerHarvestCompletion` prices each lot at `900 × qualityFactor ×
flowerCutHoursValueFactor`, and the booked-hours factor for 1 ac (8 h) is 0.75, 2 ac 0.6 and
≥3 ac 0.5 (`flowerCutHoursForAcres` 8 h/ac against `MAX_DAILY_WORKED_HOURS` 24). Real cash
costs are seeds, hive/pollination (25,000¢ hive value, 5,000¢/colony pollination fee),
irrigation/N, hand-cut labour (3 crew, 8 h/ac, 32,000¢/ac requirement plus accrued wages),
the `flower_cooler` (400,000¢ capital, ~1,710¢/day operating at its published setpoints, 60,000¢ repair basis) and 25¢/bunch
disposal. The seeded annual florist demand cap is only 120–480 bunches per crop per year,
so `settle_florist_demand` can absorb at most ~2–9 % of one acre's three-cut output; the
remaining supply must use the `florist_direct` direct channel (2,400 bunches/day, 18 %
premium), the `flower_cull` channel (−60 %, cull only) or paid disposal. These are catalog
inputs, not realized revenue; no budget was executed.

## Coverage caveats

- Runtime was not re-probed. Every dynamic claim below is source-derived or committed-artifact.
- Seeds 2 and 3 and the 730-day run were not executed; year-boundary statements are code-derived.
- The three-cut season was not executed. The cut gate requires `stage === 'flowering'`, which
  for flower stands holds at ≥ 50 % of the 720 °C·d target (`stageForStandGdd`), so the
  effective first-cut threshold is 360 °C·d; whether all three windows can be reached in a
  given year is a weather outcome, not asserted here.
- All top-level `lat.md` docs were scanned; flower-specific sections were read in full. The
  very large UI/livestock docs (`web-client.md`, `operator-dashboard.md`, `livestock-systems.md`)
  were read through their flower sections only.
- The prior reports in this folder claimed, among other things, a 38–39 bunch demand cap and a
  live `flowerDemandRolloverSnapshot` caller. Current source gives 120–480 bunches
  (`FLORIST_DEMAND_MIN_BUNCHES`/`MAX`) and shows the snapshot helper has no caller. Prior
  reports are historical.
