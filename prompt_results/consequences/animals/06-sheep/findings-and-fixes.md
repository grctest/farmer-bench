# Findings and fixes — sheep

Severity: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic, hidden state or helper-only seam; Low = localized schema/document/helper drift.

## S-3 — Medium — no sheep/wool fire or mineral/fuel spill path (STILL OPEN)

**Finding.** No symbol in `src/farmbench/engine` or `src/farmbench/tools` models a shed fire, smoke taint of a wool clip, or a mineral/fuel/chemical spill onto pasture or water with containment, cleanup cost and spread. Nearby generic seams — mixing-pad spill records, the waste-system spill penalty path, the dairy spill/fire seam — have no writer tied to the sheep flock, its pasture or its wool lots. `src/farmbench/engine/grazing.ts#grazePaddock` and `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` must not be read as spill paths. Evidence class: source-verified (absence).

**Fix.** Add a persisted sheep incident seam with shed/pasture damage, contaminated WOOL lot grade, bounded cleanup ledger postings and an observation naming the enabling tool.

**Positive regression.** A shed fire removes real housing capacity, downgrades exposed wool and posts cleanup once.

**Negative regression.** Feed burn or mineral depletion never creates a phantom spill charge.

## S-4 — Medium — copper attribution cap hides per-head detail above 100 ewes (STILL OPEN, bounded by design)

**Finding.** `src/farmbench/engine/livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP = 100` limits stamped individuals per dose; `#applyCopperPoisoning` sets `copperAttributionCapped: true` when `head > 100` and keeps a group-level treatment and health/death effect for the whole flock. `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` reports `attributionCapped` and mixed-scope handling, so this is a deliberate bounded fallback rather than a bypass — but above the cap an auditor cannot assert per-ewe copper state. Evidence class: source-verified.

**Fix.** Publish the capped/attribution-mixed state explicitly in `get_herd_status` and the sale receipt so an agent knows individual dosing detail is unavailable, and document the 100-head bound in the operator guide.

**Positive regression.** A 120-ewe flock dosed with `mineral-mix` shows `attributionCapped: true`, a group withdrawal block and a bounded health/death effect.

**Negative regression.** The cap never grants a cleaner sale gate or higher copper tolerance for a larger flock.

## S-6 — Low — `applyPenRemediation` has no tool caller (NEW)

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#applyPenRemediation` (bounded paid pen remediation: stamps `clean`, restores bedding to 95, leaves mortality/disease history intact, caller posts `PEN_REMEDIATION_FEE_CENTS = 3_500`) is defined but imported by no tool, Night caller or observation path — a source-wide search finds the symbol only in its defining file. The live paid pen-recovery path is the `manage_predation` barn-hygiene round via `src/farmbench/engine/predation.ts#checkBarnHygiene`, which also restores bedding to 95. This is helper drift, not a missing consequence. Evidence class: source-verified (absence of caller plus live equivalent).

**Fix.** Wire `applyPenRemediation` into a paid tool action (or remove it and point the prompt anchor at `checkBarnHygiene`).

**Positive regression.** A paid pen-remediation call stamps `clean`, restores bedding to 95 and posts exactly 3,500 cents once.

**Negative regression.** Repeated remediation calls in one phase cannot double-heal or double-charge; disease and mortality history stay intact.

## Resolved since prior audit

- **S-1 (Medium) — RESOLVED.** Fleece contamination now has a live grading seam. `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade` computes `min(health band, fleece band)` where the fleece band comes from days since shear (`daysSinceShearFor`: fresh relief reads A, a year reads B, older/never reads C/B) dropped one band by weather moisture-taint, and `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` delegates to it — so the clip pays `min(health, fleece)` and a dirty or long-carried clip cannot earn the full A price. `shearWool` still mints `WOOL-<yearIndex>-<herdId>` once per year, and no sale-side re-grade is needed because the lot carries the fleece-aware grade.
- **S-2 (Medium) — RESOLVED.** Lameness is now a staged, persisted-input score. `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` returns a bounded 0–3 score (ruminant-only) from stale footbath in the wet, over-cap crowding and poor health/disease, consumed by the nightly `herdDiscipline` path with `LAMENESS_HEALTH_PENALTY`, and the cull pathway prices it: `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade` adds a demerit for the `lame_ewe` cull class via `sheepCarcassGradeForHerd`. Skipping hoof checks across a wet season now produces a published score, a lame cull class and lower lamb payout.
- **S-5 (Low) — RESOLVED.** Sheep now have a dedicated carcass ladder. `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade` / `#sheepCarcassGradeForHerd` (A/B/C/`processing`, demerits for condition, health, underweight and `lame_ewe`) are consumed by `process_livestock`, `send_to_processing` (`src/farmbench/tools/registry/markets.ts`) and `src/farmbench/tools/livestock/registry-livestock-depth.ts`, replacing the generic calf ladder for lamb/cull outlets.

## Verified as current (not findings)

- `HERD_HOUSING_CAPS.sheep = 80` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`) matches buy-side caps and `HERD_MIN_CAPACITY_CAPS.sheep = 8`; `WORKING_DOG_CAP = 4` bounds `MAX_GUARDIAN_HERDS`.
- `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` is species- and SKU-derived: sheep fed `sheep-mineral` or a non-copper profile dose clean; `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` reaches a real treatment and withdrawal window; `MAX_COPPER_DOSE_STAMPS = 16` caps retained stamps.
- `assess_copper_risk` (`src/farmbench/tools/registry/w3-read-tools.ts`) is a read-only dry run; `domainObservationAlerts` raises a pre-feed copper warning.
- `PARASITE_GAIN_PER_GRAZE_DAY`, `PARASITE_DECAY_PER_REST_DAY = 0.95`, `PADDOCK_REST_DAYS_REQUIRED = 21`, `RESIDUAL_MIN_CM = 8` are engine-owned; `checkRotation` refuses a non-recovered paddock.
- `performSpeciesChore` enforces one hoof/parasite claim per phase and stamps `foot_trim`/`deworm` care tasks via `recordCareTask`.
- `guardianWalkReduction` fails closed for a dead, ill, stale-walked or badly sited dog; `withoutGuardianWalkStamp` clears the stamp when a kill empties the dog herd.
- `shearWool` mints one wool lot per year from the fleece-aware grade; `gradeMultiplier` uses the canonical `GRADE_DISCOUNTS` table.
- `postLedgerEntry` validates balanced entries, honours `onceKey` and rejects postings to a closed period; `survivorsAfterDays` is advisory, not the death authority.
