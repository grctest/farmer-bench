# Findings and fixes — sheep

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## S-1 — Medium — no fleece-contamination or unshorn-year grade consequence

**Finding.** `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` grades a clip solely from `herd.healthPct`: `>= 85 → A`, `>= 70 → B`, else `C`. `shearWool` sets `valueCents = round(lb * WOOL_CENTS_PER_LB * gradeMultiplier(grade))`, mints `WOOL-<yearIndex>-<herdId>`, and only refuses a second clip in the same `yearIndex`. There is no persisted dirty-fleece, smoke-taint, chemical-residue, storage-condition or unshorn-duration field, and no caller of such a field exists in `src/farmbench/engine` or `src/farmbench/tools`. Caller chain: `TOOL_REGISTRY` → `shear_wool` → `shearWool` → lot grade → `sellLivestockProduct` → `gradeMultiplier`. Persisted before/after: a flock left unshorn for year N shears in year N+1 with a single grade from current health, regardless of how long the fleece was carried. Ledger/NAV effect: a dirty or long-carried clip can earn the full A price if health is ≥85; no contamination haircut is available. Evidence class: source-verified (absence plus real grade path).

**Fix.** Add a persisted fleece-condition seam (days since shear, wet/muddy/strike exposure, storage moisture/taint) derived from `careStatus`, `daysSinceShear` and weather; have `woolGradeForHerd` take its minimum from both health and fleece condition, and consume the same lot grade at sale.

**Positive regression.** Leave a flock unshorn through a wet year: the year N+1 clip grades B/C and sale cash drops by the published `GRADE_DISCOUNTS` delta.

**Negative regression.** A caller `grade` argument to `shear_wool` or `sell_product` cannot raise the fleece grade; `WOOL-<year>-<herdId>` cannot be minted twice in one year.

## S-2 — Medium — lameness is a derived cull class, not a staged state

**Finding.** There is no clinical lameness severity score on `HerdState`. `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` derives `lame_ewe` from health/condition/disease, `src/farmbench/engine/livestock-processing.ts#calfCullGrade` applies the generic A/B/C cull ladder, and `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` applies a nightly wet-weather health penalty when `footbathOrdinalFor` is older than `FOOTBATH_INTERVAL_DAYS = 21` (`src/farmbench/engine/livestock-husbandry.ts#FOOTBATH_INTERVAL_DAYS`; tool `dip_footbath` in `src/farmbench/tools/registry/animal-care.ts` calls `#recordFootbath`). `performSpeciesChore hoof_check` only adds +2 health and stamps a care task. So "small hoof lesions become flock-wide lameness" is a health/valuation proxy without a staged lesion state or flock-level prevalence. Evidence class: source-verified.

**Fix.** Add a bounded per-herd lameness score driven by hoof-check interval, footbath age, wet weather and density, consumed by `cullClassForHerd`, `meatChickenGrade`-equivalent lamb grading and observation.

**Positive regression.** Skipping hoof checks across a wet season raises a published lameness score, produces a `lame_ewe` cull class and lowers lamb payout.

**Negative regression.** A paid hoof check or footbath reduces the score within the published bound and cannot erase the history; a caller label cannot clear it.

## S-3 — Medium — no sheep/wool fire or mineral/fuel spill path

**Finding.** No symbol in `src/farmbench/engine` or `src/farmbench/tools` models a shed fire, smoke taint of a wool clip, or a mineral/fuel/chemical spill onto pasture or water with containment, cleanup cost and spread. `src/farmbench/engine/grazing.ts#grazePaddock` and `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` must not be read as spill paths. Evidence class: source-verified (absence).

**Fix.** Add a persisted sheep incident seam with shed/pasture damage, contaminated WOOL lot grade, bounded cleanup ledger postings and an observation naming the enabling tool.

**Positive regression.** A shed fire removes real housing capacity, downgrades exposed wool and posts cleanup once.

**Negative regression.** Feed burn or mineral depletion never creates a phantom spill charge.

## S-4 — Medium — copper attribution cap hides per-head detail above 100 ewes

**Finding.** `src/farmbench/engine/livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP = 100` limits stamped individuals per dose; `#applyCopperPoisoning` sets `copperAttributionCapped: true` when `head > 100` and keeps a group-level treatment and health/death effect for the whole flock. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reports `attributionCapped` and `checkLivestockSaleAllowed` handles mixed scopes, so this is a deliberate bounded fallback rather than a bypass — but above the cap an auditor cannot assert per-ewe copper state. Evidence class: source-verified.

**Fix.** Publish the capped/attribution-mixed state explicitly in `get_herd_status` and the sale receipt so an agent knows individual dosing detail is unavailable, and document the 100-head bound.

**Positive regression.** A 120-ewe flock dosed with `mineral-mix` shows `attributionCapped: true`, a group withdrawal block and a bounded health/death effect.

**Negative regression.** The cap never grants a cleaner sale gate or higher copper tolerance for a larger flock.

## S-5 — Low — sheep carcass grade uses a generic ladder, not a sheep-specific one

**Finding.** The prompt anchors `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd`, but that helper is a beef ladder (`prime`/`choice`/`select`/`standard`). `src/farmbench/tools/registry/animal-care.ts#process_livestock` uses `calfCullGrade` for `lamb` and cull products, and `#cullSettlementCents`/`#auctionSale` price from generic grade and weight. A weak ewe is discounted, but there is no published lamb/cull carcass ladder distinct from beef. Evidence class: source-verified.

**Fix.** Add a sheep-specific cull/carcass grade derived from `cullClassForHerd`, `conditionScore` and `healthPct`, and consume it in both `process_livestock` and `send_to_processing`.

**Positive regression.** A `lame_ewe` or thin cull grades below a prime ewe at both outlets.

**Negative regression.** A caller `grade` argument cannot upgrade the carcass lot.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.sheep = 80` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) matches `HERD_CAPACITY_CAPS.sheep = 80` and `HERD_MIN_CAPACITY_CAPS.sheep = 8` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), and `WORKING_DOG_CAP = 4` bounds `MAX_GUARDIAN_HERDS` (`src/farmbench/engine/predation.ts#MAX_GUARDIAN_HERDS`).
- `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` is species- and SKU-derived: sheep fed `sheep-mineral` or a non-copper profile dose clean; `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` reaches a real treatment through `#applyCopperPoisoning` and `#copperWithdrawalUntilDay`.
- `src/farmbench/tools/registry/w3-read-tools.ts` registers `assess_copper_risk` as a read-only dry run; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` raises a pre-feed copper warning that names it.
- `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY = 0.05`, `#PARASITE_DECAY_PER_REST_DAY = 0.95`, `#PADDOCK_REST_DAYS_REQUIRED = 21` and `#RESIDUAL_MIN_CM = 8` are engine-owned; `checkRotation` refuses a non-recovered paddock.
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` enforces one hoof/parasite claim per phase and stamps `foot_trim`/`deworm` care tasks through `src/farmbench/engine/care.ts#recordCareTask`.
- `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` fails closed for a dead, ill, stale-walked or badly sited dog, and `src/farmbench/engine/species-husbandry.ts#withoutGuardianWalkStamp` clears the stamp when a kill empties the dog herd.
- `src/farmbench/engine/animal-enterprises.ts#shearWool` mints `WOOL-<yearIndex>-<herdId>` once per year from `woolGradeForHerd`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` uses the canonical `GRADE_DISCOUNTS` table.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` validates balanced entries, honours `onceKey` and rejects postings to a closed period; `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory, not the death authority.
