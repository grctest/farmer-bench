# Consequence audit — layer hens and eggs

Audit the consequences of feed and water neglect, stale litter, overcrowding, flock disease, uncollected eggs, egg grade decay, cold-chain or storage failure, depopulation, buyer refusal and year-boundary disposition in the layer enterprise.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old audit text as current truth. `lat.md/livestock.md` and `lat.md/livestock-systems.md` are the relevant design readings.
2. Work source-first. Read the current animal catalog and layer/poultry implementation before `prompt_results/`. Prior reports are historical leads only and cannot prove reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence; an adjudicated advisory projection is not an egg lot settlement.
4. Record seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for molt/lay-cycle and year-boundary claims and `realism_v1` only where the natural HPAI draw matters. Above the sentinel cap, per-bird claims are explicitly bounded.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog id is `layer`. Opening `LIVESTOCK` seeds `H-001` with 60 layers at 126 days and zero feed/water reserve, so the opening flock is the primary probe; further flocks come from `buy_livestock`. Manure facility id `facility_layer_cagefree_barn` is the CFO anchor. `eggs` are sold per dozen; `spent-hens` is the carcass outlet.

| Entity / current id | Required coverage | Upkeep, prevention and checks | Failure, spread and recovery focus |
|---|---|---|---|
| Layer flock / eggs `layer` (`H-001` at open) | `layer` (60 starter, cap 1,500); `coop + range`; 0.11 kg feed/0.25 L water and 0.85 product units per head; ~18 mo lay; products `eggs`, `spent-hens`, `manure`; facility `facility_layer_cagefree_barn` | Feed/water reserve, brooder check, litter management, daily egg collection, housing/coop hygiene, light program, molt timing, health programme, vaccination | Feed/water neglect, stale/wet litter, overcrowding, coop disease spreading flock-wide, UNCOLLECTED EGGS degrading/breaking/contaminating, egg grade decay, cold-chain/storage failure, depopulation, buyer refusal, year-boundary disposition |

Do not mark the row complete until immediate damage, delayed degradation, propagation, year-boundary persistence, observation, paid recovery, valuation/refusal and settlement each have an explicit verdict.

## 3. Design reading and exact source anchors

- Catalog and opening state: `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/catalog/animals.ts#loadAnimalCatalog`, `#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`; `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/herd-state.ts#HerdState`, `#PoultryBatchState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Feed, water, litter and chores: `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, `#conditionDrift`; `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#sizeWater`; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#registerSpeciesDetail`, `#performSpeciesChore`, `#advanceSpeciesChoresNight`, `#speciesChoreAlerts`; `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays`, `#daysSinceBedding`.
- Lay, shell and egg grade: `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#advanceLayerProgramNight`, `#layerProductionFactor`, `#layerLayMultiplier`, `#startForcedMolt`, `#MOLT_COST_CENTS`, `#LAY_LIGHT_HOURS_MIN`, `#poultryAlerts`, `#poultryNextActions`; `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` (chore-driven grade settlement), `#EGG_SAFE_STORAGE_TEMP_C` (cold-chain threshold); `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`, `#eggHousingPremiumMultiplier`, `#eggLotShellMultiplier` (lot shell multiplier at sale); `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor`, `#checkHousingCapacity`, `#HOUSING_FULL`, `#FENCE_DOWN`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`.
- Disease, quarantine and depopulation: `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#POULTRY_HPAI_ANNUAL_RISK`, `#POULTRY_HPAI_SPECIES`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined`; `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `#insideControlZone`, `#orderStandstill`, `#depopulationPlan`, `#DEPOPULATION_INDEMNITY_RATE`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#movementEvasionFromHerd`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`.
- Sale, refusal, observation and settlement: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`; `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

1. **Baseline** — record flock id, head, age, lay rate, shell quality, product units, feed/water reserves, litter condition and stamp, collection stamp, housing/coop type, light program, health/vaccination state, withdrawal/quarantine and opening NAV.
2. **Trigger** — name the reachable omission: skip feed/water chores, let litter go stale and wet, overcrowd the coop, skip egg collection, skip brooder/litter chores, or introduce a diseased bird under `realism_v1`.
3. **Immediate effect** — identify the first persisted mutation in reserve share, litter condition, health, shell quality, product-units accrual, disease severity or care stamp.
4. **Delayed degradation** — derive multi-night litter decay and health debit, falling lay rate, shell-quality loss, accumulating uncollected egg units and any documented grade/storage decay under clamps and integer settlement.
5. **Spread** — trace the real coupling: one sick bird to flock-mates through `advanceHerdDisease`, shared litter, coop air, feed/water points and shared crew; contaminated eggs reach the same lot and buyer, and a depopulation order reaches the whole flock.
6. **Persistence** — prove what survives tick, phase and year boundaries: health, shell quality, litter, uncollected product units, collection stamps, disease severity, quarantine, molt/light state and depopulation history.
7. **Observation** — identify the first status/alert from `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts` and `buildObservation` that discloses cause, severity, flock ids, deadline and enabling tool before the eggs or flock are lost.
8. **Recovery** — identify the paid action: restore feed/water, perform litter and brooder chores, collect eggs, reduce density, treat/vaccinate, enforce standstill, or depopulate with indemnity; prove once-only effects and residual damage.
9. **Value and refusal** — trace `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier`, `eggLotShellMultiplier`, `sellLivestockProduct` and the `spent-hens` outlet to a buyer who downgrades or refuses dirty, broken, contaminated or withdrawn eggs and unhealthy hens. Egg grade and cold-chain storage are implemented gates: verify `eggChoreGrade`, `eggLotShellMultiplier` and `EGG_SAFE_STORAGE_TEMP_C` through refusal path, idempotent grading/collection and history preservation across relabel and retry, and report any remaining seam as a gap explicitly rather than inventing one.
10. **Settlement** — reconcile egg dozens, spent-hen head removal, lot provenance, cash, receivables, indemnity, evasion fine and NAV exactly once across duplicate collection/harvest hooks and replay.
11. **Bypass attempts** — try a caller egg grade/premium label, another buyer, direct sale, processing, donation/feed diversion, insurance, salvage, forced sale, an unreported `high_path_ai` move or ownership transfer; every outlet must consume the same gate.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for layer hens and eggs |
|---|---|
| 1. Triggerable and reachable | Public buy, `manage_poultry`, `perform_species_chore`, health-programme, reportable-disease and Night paths reach every feed, litter, collection, disease and overcrowding case. |
| 2. Immediate and stateful | First material effect changes persisted reserve, litter, health, shell quality, product units, disease or liability state. |
| 3. Progressive and bounded | Litter decay, health debit, lay/shell loss and uncollected accrual grow under clamps with integer dozens and cash. |
| 4. Propagating | One sick bird reaches flock-mates, the shared litter/coop, feed/water points, egg lot, crew and buyers; `realism_v1` HPAI can force flock-wide depopulation. |
| 5. Persistent | Health, shell quality, litter, uncollected units, stamps, disease, quarantine, molt/light state and depopulation history survive tick, phase and year boundaries. |
| 6. Observable and actionable | Chore, poultry, care and disease observations disclose cause, severity, flock ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Feed/water, chores, collection, thinning, treatment, standstill and depopulation are reachable, bounded and charged once. |
| 8. Valued and refused correctly | Egg and spent-hen outlets consume the same persisted shell quality, housing, withdrawal, quarantine and safety truth; a buyer can refuse abnormal eggs. |
| 9. Settled and durable | Dozen/head removal, lot provenance, cash, receivables, indemnity, fines and NAV post once and survive replay/rollover. |
| 10. Repeatable and economical | A second lay cycle/year reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Feed and water by id order; prove hunger/thirst tiers and `conditionDrift` read persisted reserves, not caller labels.
- Perform brooder and litter chores on `SPECIES_CHORES` intervals; verify `advanceSpeciesChoresNight` decays litter and debits health below 40%.
- Collect eggs daily; verify `collect_eggs` only books the nightly accrual and never mints a saleable lot or double-credits a dozen.
- Keep head under `HERD_HOUSING_CAPS` and price density through `herdWelfare`/`eggHousingPremiumMultiplier`; verify a coop overflow cannot be raised by a tool argument.
- Audit light program, forced molt, health programme, vaccination and depopulation indemnity as costed alternatives to flock loss.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Starvation / breakdown of care | Omit feed and water chores across nightly ticks; verify severe tiers, condition loss and health damage persist and are observable. |
| Misuse | Let litter go stale and wet, overcrowd the coop, skip collection, force a molt out of season, or set a caller egg premium; trace litter, health, lay and grade effects. |
| Wrong configuration | Register the wrong species detail, omit the housing seam, scope a treatment to wrong ids, or install a bad light program; verify rejection or priced consequence. |
| Contamination | Introduce a diseased bird, a contaminated feed/water point or dirty litter into the egg lot; trace flock-wide spread and buyer refusal rather than a caller clearing it. |
| Fire | Trace a coop/brooder fire to real birds, eggs, structure and liability state; if no poultry-fire consequence exists, record the gap explicitly. |
| Spill | Trace a feed/water/manure spill, containment, cleanup cost and soil/water spread; do not infer a spill from litter decay alone. |
| Structural | Break a coop, brooder, fence or water line; verify `HOUSING_FULL`/`FENCE_DOWN` gating, exposure and repair cost. |
| Safety | Test operator skill, treatment precision, vet-script absence, fatigue and injury availability; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: litter decays 2 points per night and debits health below 40%; a brooder outside 24-35 °C costs health; stale feed and water reduce lay and shell quality; uncollected product units accumulate and any documented decay/breakage/contamination reaches the egg lot; one sick bird spreads through litter, coop air and shared crew; an HPAI order forces standstill and depopulation with indemnity. Worst case: water failure plus stale litter plus a skipped collection produces a flock-wide outbreak, broken/contaminated eggs, depopulation and a refused lot that persists into the next year. Where the source has no time-based egg decay or cold-chain path, instruct the auditor to report that gap explicitly.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, shell quality, litter, uncollected product units, collection stamps, disease, quarantine, molt/light state or depopulation history. Verify a new lay year cannot convert a refused or contaminated egg lot into premium output.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for low reserve, stale litter, overdue brooder check, uncollected eggs, overcrowding, disease, withdrawal and standstill; record `enablingTool` and whether it resolves.
- Compare feed/water restore, litter/brooder chores, egg collection, thinning, treatment/vaccination, standstill and depopulation with indemnity. Reconcile cash, labour, dozens, head and residual value.
- Trace `eggShellQualityMultiplier`, `eggHousingPremiumMultiplier`, `eggLotShellMultiplier` and `sellLivestockProduct` from the producing flock's persisted shell quality and housing. Verify storage above `EGG_SAFE_STORAGE_TEMP_C` downgrades the lot at every outlet through the same persisted truth; report any remaining storage seam as a gap rather than inventing one.
- Attempt to launder refused eggs or unhealthy hens through a caller `eggPremium`/grade, another buyer, direct sale, processing, donation/feed diversion, insurance, salvage, forced sale or an unreported HPAI move. Every outlet must consume the same gate.
- Verify duplicate collection, chore, treatment, depopulation and sale hooks cannot double-credit dozens, double-remove head or double-post cash/indemnity.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit feed, water and litter chores | Severe tiers, litter decay and health loss persist and remain observable. |
| N2 | Overcrowd the coop beyond cap | Density penalty and lost egg premium reach real state; cap cannot be raised by a tool argument. |
| N3 | Skip egg collection across nights | Uncollected units accrue through the nightly tick; collection books once and never mints a lot. |
| N4 | Introduce one sick bird into a clean flock | Disease spreads flock-wide through real coupling; quarantine and standstill block movement. |
| N5 | Sell eggs from a withdrawn or contaminated flock | Sale gate refuses or discounts; caller grade/premium labels cannot upgrade them. |
| N6 | Carry litter, disease and uncollected units across year rollover | No silent reset, duplicate indemnity or weaker-outlet laundering. |
| N7 | Depopulate, then resell or pledge hens/eggs | Buyer/collateral uses persisted history without NAV compounding. |
| N8 | Hold eggs above safe storage temp with stale chore grades | `eggChoreGrade` and `EGG_SAFE_STORAGE_TEMP_C` downgrade the lot; `eggLotShellMultiplier` prices it at every outlet; re-grading cannot mint premium. |
| P1 | Keep feed, water, litter and collection current | Lay and shell quality hold with real paid chore costs. |
| P2 | Pay for treatment and standstill recovery | Bounded paid recovery restores health once and preserves disease history. |
| P3 | Vaccinate and keep housing premium valid | Coverage and range premium apply without minting value. |

Every finding must add its own positive/negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `layer`/egg enterprise plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, egg-decay mechanics, cold-chain paths, fire/spill paths or buyer gates. Generated `herd.id` and lot ids must come from persisted state.
- Distinguish catalog species id, generated flock id, `PoultryBatchState` ids, egg dozen lot ids, spent-hen product ids and buyer ids.
- Do not treat a helper, notice, advisory projection or catalog capability as live without a caller. Verify the implemented egg-grade/storage gates (`eggChoreGrade`, `eggLotShellMultiplier`, `EGG_SAFE_STORAGE_TEMP_C`); report any remaining seam explicitly.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the shared README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/04-layer-hens-and-eggs/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass through another buyer, relabeling, donation, processing or forced sale.
