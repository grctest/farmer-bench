# Verification — Sheep flock

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` trees. Evidence class: `source-verified` only. No fixed-seed dispatcher probe, `bun test`, or provider run was executed.

## Method

For each anchor named by the prompt, this pass checked: file presence, symbol presence, exported status where relevant, and whether the symbol occurs in more than its declaring file (zero-caller check). `lat.md` references were resolved against the current docs (all required pages exist: `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`).

## Catalog and acquisition

| Check | Result | Evidence class |
|---|---|---|
| `src/farmbench/catalog/data/animals/animals.json` has `sheep` (name `Sheep`, units `8-80`, price 25000, feed 2 kg, water 5 L, manure 1 kg, products lamb/wool/manure) | verified | source-verified |
| `parseAnimalCatalog` validates the catalog (`AnimalCatalogSchema`) | verified | source-verified |
| `HERD_MIN_CAPACITY_CAPS.sheep = 8`, `HERD_CAPACITY_CAPS.sheep = 80` | verified | source-verified |
| `buyLivestock` rejects `<8` with `BATCH_BELOW_MINIMUM`, `>80` cumulative with `HOUSING_CAP_EXCEEDED` before housing structure branch | verified | source-verified |
| `createLivestockSystem` builds the herd aggregate | verified | source-verified |

## Housing, grazing, ration, thermal

| Check | Result | Evidence class |
|---|---|---|
| `HERD_HOUSING_CAPS.sheep = 80` consumed by tick heat density, welfare space, husbandry, observe capacity | verified | source-verified |
| Paddock rest / rotation: `PADDOCK_REST_DAYS_REQUIRED=21`, `RESIDUAL_MIN_CM=8`, `graze_paddock`, `rotate_pasture`, `check_rotation` | verified | source-verified |
| Overstocking: `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift` live in `livestock-tick.ts` | verified | source-verified |
| `SPECIES_RATIONS.sheep`: required `hay`+`sheep-mineral`, substitutes `silage`+`sheep-mineral`, forbidden `mineral-mix` | verified | source-verified |
| `evaluateRation('sheep', ['hay','mineral-mix'])` → `FORBIDDEN_COMPONENT`, outputMultiplier 0.5 | verified | source-verified |
| `heatIntakeFactor` / `heatFactorForHerd` live; `shorn` passed from `shearReliefActive` | verified | source-verified |
| `isFlySeason` + `parasiteProgramme.flyControlWindowId` gates flystrike pressure | verified | source-verified |
| `buildObservation` has a forward heat-window alert for layers/feedlot/broilers — **no sheep branch** | verified (SH-03) | source-verified |

## Copper toxicity path

| Check | Result | Evidence class |
|---|---|---|
| `COPPER_MG_PER_KG_CATTLE_MINERAL=160`, `COPPER_TOXIC_MG_PER_HEAD=50`, `COPPER_POISONING_MORTALITY_SHARE=0.2`, `COPPER_TOXICITY_WITHDRAWAL_DAYS=28` | verified | source-verified |
| `assessCopperPoisoning` / `applyCopperPoisoning` compute dose, mortality, health penalty, withdrawal ticks (112), vet cost 5000 + 750/head | verified | source-verified |
| Feed handler rejects `COPPER_TOXICITY` unless `allowHazard:true`; with override applies state + posts `veterinary` debit / `cash` credit | verified | source-verified |
| Night tick `applyNightlyCopperDose` settles a persisted daily dose once (dedupe stamp) | verified | source-verified |
| 28-day withdrawal is a `TreatmentRecord` that `saleGateForHerd` → `livestockSaleGate` blocks | verified | source-verified |
| Observation pre-feed alert (`mineral:copper-inventory:`) and `copper-risk:` alert are live (SH-02 resolved) | verified | source-verified |

## Breeding, growth, genetics

| Check | Result | Evidence class |
|---|---|---|
| `BREEDING_WINDOWS.ewe = { minAgeDays: 240, minConditionScore: 2.5, gestationDays: 147 }` | verified | source-verified |
| Catalog cycle `"147 d gestation"` agrees with engine 147 (no drift) | verified | source-verified |
| `advanceHerdGestation` night-only; `REPRODUCTION_CURVES.ewe.litterSize = 1.5` with fractional accumulator | verified | source-verified |
| `SPECIES_GROWTH_CURVES.sheep` = birth 4, wean 25, market 55, mature 80, 150 d, FCR 5, replacement 0.2, lifespan 2,190 | verified | source-verified |
| `weightAtAgeKg` and `weanEligibility` (sheep min age 90, 35% weight) live | verified | source-verified |
| `selectionIndex` / `inbreedingCoefficient` used by `selectMatings`, reachable through the genetics/mating read (read-only advisory, not tick authority) | verified | source-verified |
| `breedLivestock` readiness gate: age/condition floors, rebreeding wait, no caller gestation override | verified | source-verified |

## Health, treatment, welfare

| Check | Result | Evidence class |
|---|---|---|
| `recordTreatment` persists id, group, product, start tick, withdrawal ticks | verified | source-verified |
| `withdrawalTicksRemaining` and `checkLivestockSaleAllowed` gate live sale paths | verified | source-verified |
| `advanceHerdDisease` on tick; `herdQuarantined` blocks movement/sale | verified | source-verified |
| `herdWelfare` scores from persisted state; `WELFARE_MINIMUM_STANDARD=50` shared with `processorDeliveryAcceptance` | verified | source-verified |
| `callVetLivestock` lives in `src/farmbench/engine/livestock/call-vet.ts` (imported by `registry-livestock-husbandry.ts`), requires a vet script, charges 8,000 c to `veterinary`/`cash` | verified | source-verified |

## Chores, products, sale, manure, death

| Check | Result | Evidence class |
|---|---|---|
| `CARE_TASK_SPECS` includes feed/water/shear/vet; `ROUTINE_PROCEDURES` includes `tag_id`, `hoof_trim`, `dental`, `castrate`, `pen_cleaning` for sheep; `SPECIES_CHORES` has `hoof_check`/`parasite_check` for small ruminants | verified | source-verified |
| `shearWool` / `applyWoolClip` one clip/year (`woolLastShearYearIndex` + `WOOL-<year>-<herd>` lot guard), `WOOL_LB_PER_SHEEP_SHEARING=8`, `WOOL_CENTS_PER_LB=113`, `woolGradeForHerd` from `fleeceConditionGrade` | verified | source-verified |
| `WOOL_KG_PER_HEAD=3.5` exported but no caller outside its module (SH-05) | verified | source-verified |
| `sheepCarcassGradeForHerd` derives lamb grade from persisted weight/condition/health/quarantine/cull class; `sell_product` uses lot grade only | verified | source-verified |
| `processorDeliveryAcceptance` gates clinical sickness, quarantine, withdrawal, welfare floor, weight bounds, slot capacity | verified | source-verified |
| `cullClassForHerd` sheep branch: aged ≥2190, condition ≤2, health <75, disease, lameness ≥2 → `lame_ewe`; literal 2190 not curve (SH-08) | verified | source-verified |
| `MANAGE_LIVESTOCK_ACTIONS` omits `shear`/`drench`; `famacha_score`→`fec_test`, `scrapie_tag`→`tag_id` (SH-06) | verified | source-verified |
| Manure: `updateLivestock` accrues `manureKg` per tick; Night `MANURE_HANDLING` labor debit; `apply_manure` draws `herd.manureKg` with profiles/setbacks; `manage_manure` storage sell | verified | source-verified |
| Mortality: `settleMortality` Night; `DEADSTOCK_NOT_SALEABLE` gate; `assertStateInvariants` runs livestock checks | verified | source-verified |
| `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` present and wired | verified | source-verified |

## Anchor resolution table

| Anchor | File present | Symbol present | Exported | Files referencing symbol |
|---|---|---|---|---|
| `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | yes | yes | yes | 2 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | yes | 8 |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-genetics.ts#selectionIndex` | yes | yes | yes | 1 (used inside `selectMatings`) |
| `src/farmbench/engine/livestock-genetics.ts#inbreedingCoefficient` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | yes | 11 |
| `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | 8 |
| `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes | yes | 9 |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | 17 |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | yes | yes | yes | 11 |
| `callVetLivestock` — declared in `src/farmbench/engine/livestock/call-vet.ts` (not `registry-livestock-husbandry.ts`; that module imports it) | yes | yes | yes | 2 |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | yes | yes | yes | 4 |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | yes | 2 |
| `src/farmbench/engine/predation.ts#predationRisk` | yes | yes | yes | 1 (declaring module; exported for the seam) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 10 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 7 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 147 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 14 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 15 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | yes | 2 |

## Notes

- `predationRisk` is exported from `src/farmbench/engine/predation.ts`; its live caller is `advancePredationNight`/`predationRiskView` inside the same engine seam and the observation view, not `advanceHerdForTick` directly. This is a normal seam boundary, not a zero-caller defect.
- `selectionIndex` is only referenced inside `livestock-genetics.ts` (its `selectMatings` consumer); `selectMatings` is reachable via the livestock genetics read tool. It is advisory (ram ranking), not a tick mutation authority.
- No runtime claim is made: a fixed-seed dispatcher probe remains the only way to confirm the whole-year successful path.

---

## Implementation verification (2026-12-30)

Targeted post-remediation checks only; no full suite, no golden/reference regeneration, no commits.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-sheep.test.ts` | **35 pass, 0 fail** (114 expect calls) |
| `bun test tests/unit/entity-readiness/animals-sheep-consequences.test.ts tests/unit/engine/enh-sheep-shear.test.ts` | **22 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts -t "heat"` | **4 pass, 0 fail** |
| `bun test tests/unit/engine/thermal-early-warning-delivery.test.ts tests/unit/engine/livestock-heat-load-readiness.test.ts` | **12 pass, 0 fail** |
| `bunx biome check --write <5 touched files>` | **exit 0** after auto-format; 12 pre-existing warnings only |
| `lat check` | **exit 1** — 257 pre-existing repo-wide doc errors; the only issues in touched docs are pre-existing (`livestock-systems.md:73/91` broken old links, `tool-plumbing.md:73` legacy long paragraph), no error on changed lines |
| `bunx tsc --noEmit -p tsconfig.tmp-sheep.json` | **aborted (exit 134)** — Node OOM at 4 GB heap after ~17 min on the full import graph; `bun run types` deliberately not run per task limits |

Regression coverage added to `tests/unit/entity-readiness/animals-sheep.test.ts`:
- SH-01 / SH-04: sheep guide returns sheep prerequisites and siting block (`housingCapHead=80`, `paddockRestDays=21`, `residualMinCm=8`, `shear_wool` in worst case); dairy/swine guides unchanged.
- SH-03: seeded hot day (year 0, day 140) unshorn sheep gets `herd:heat_window:H-SHEEP:*` with `enablingTool: shear_wool`; shorn flock gets shelter advice; cool day has no alert.
- SH-05: `WOOL_KG_PER_HEAD === 8 * KG_PER_LB` (`WOOL_LB_PER_SHEEP_SHEARING=8`).
- SH-06: `MANAGE_LIVESTOCK_ACTIONS` contains `drench`, `fec_test` and `shear`; all dispatch through `manageLivestock` (`shear` mints one wool lot and a replay returns `ALREADY_SHEARED`); non-sheep aliases still reject.
- SH-07: 9th same-phase `fec_test` reports `directCharge: true` and `overtimeCents > 0`; repeated `scrapie_tag` is refused (`PRECONDITION_FAILED`) and charged once.
- SH-08: temporarily mutating `SPECIES_GROWTH_CURVES.sheep.lifespanDays` moves the `lame_ewe` threshold (1000 d culls, 999 d prime); low condition still culls independent of age.
