# Consequence audit — beef cow and calf

Audit the consequences of neglected, delayed, overcrowded, diseased or unsaleable beef cow-calf pairs. Start with a feed, water, shelter or health omission and follow the chain through weight loss, dystocia and colostrum failure, mastitis/lameness/parasites, cow-to-calf and herd-wide spread, cull downgrade, butcher refusal, disposal and year-boundary carry-over.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Treat `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. Do not use `plans/`, `deferred/` or old audit text as current truth. `lat.md/livestock.md` and `lat.md/livestock-systems.md` are the relevant design readings.
2. Work source-first. Read the current animal catalog and livestock implementation before `prompt_results/`. Prior reports are historical leads only and cannot prove reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence. In particular `survivorsAfterDays` is advisory and must never be credited with an actual death or sale.
4. Record seed, ruleset, opening scenario, observability/detail level, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for carry-over and `realism_v1` only where its extra seams matter. Note that in `individual` detail, mammals such as beef cow always get a full table.
5. Runtime is **not re-probed** unless a minimal fixed-seed public-dispatcher probe is explicitly authorized. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Every finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and positive/negative regressions.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

Catalog id is `beef_cow_calf`; the calf/cull products come from `animals.json` and `CULL_PRODUCT_BY_SPECIES`. Opening herds are built from `LIVESTOCK`; only a layer herd `H-001` is seeded, so a beef herd must be bought through `buy_livestock` and its generated `herd.id` recorded from state.

| Entity / current id | Required coverage | Upkeep, prevention and checks | Failure, spread and recovery focus |
|---|---|---|---|
| Beef cow-calf pair `beef_cow_calf` | Buy `beef_cow_calf` (6-40 head); `pasture + hay barn`; 12 kg feed/50 L water per head; 283 d gestation; products `beef-calf`, `cull-cow`, `manure` | Feed/water reserve and frozen-water thaw, pasture rotation and residual, hay/silage quality, shelter and dry bedding, mineral balance, `inspect`/vet/pregnancy checks, vaccination and FEC programme | Starvation/dehydration, poor pasture or hay, no shelter, dirty quarters, missed checks, dystocia and colostrum failure, mastitis/lameness/parasites, cow-to-calf and herd-wide disease, overstocking, weight loss, cull/downgrade, butcher refusal, disposal, carry-over |

Do not mark the row complete until immediate damage, delayed degradation, propagation, year-boundary persistence, observation, paid recovery, valuation/refusal and settlement each have an explicit verdict.

## 3. Design reading and exact source anchors

- Catalog and opening state: `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/catalog/animals.ts#loadAnimalCatalog`, `#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#AnimalCatalogSchema`; `src/farmbench/engine/scenario.ts#LIVESTOCK`, `#STRUCTURES`, `#buildStartingState`; `src/farmbench/engine/state/herd-state.ts#HerdState`.
- Live daily path and mortality: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#applyMortalityWriteDown`; `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (advisory only).
- Feed, water, pasture and overstocking: `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `#hungerTierForShare`, `#thirstTierForShare`, `#waterFreezeFraction`, `#conditionDrift`, `#reserveAlerts`; `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#SPECIES_RATIONS`, `#assessBunkSpace`; `src/farmbench/engine/grazing.ts#checkRotation`, `#restPaddockGrowth`, `#PARASITE_DECAY_PER_REST_DAY`; `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#overstockingConditionPenalty`, `#overstockingMortalityUplift`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`.
- Care, hygiene and husbandry: `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#penCleaningDueDays`, `#PEN_CLEANING_INTERVAL_DAYS`, `#daysSinceBedding`; `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`, `#assessTreatmentPrecision`, `#RESTRICTED_PRODUCTS`, `#arrivalStandstill`; `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `#COLOSTRUM_WINDOW_DAYS`, `#colostrumMortalityInputs`, `#resetColostrumForYear`; `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#applyRoutineProcedure`.
- Health, disease and spread: `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `#advanceHerdDisease`, `#vaccinateHerd`, `#herdQuarantined`; `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `#feedHazardHealthFactor`; `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`, `#scheduleHealthProgramme`, `#runHealthDiagnostic`, `#dueHealthTasks`, `#healthProgrammeCoverage`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`, `#cullClassForHerd`, `#saleGateForHerd`; `src/farmbench/engine/livestock-genetics.ts#DEFAULT_MAX_INBREEDING_PCT`.
- Welfare, value and refusal: `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#welfareBand`, `#welfarePremiumMultiplier`, `#WELFARE_MINIMUM_STANDARD`, `#procedureSaleMultiplier`, `#farmMeetsWelfareStandard`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `#cullValueCents`, `#gestationLossProbability`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#UNREPORTED_MOVEMENT_EVASION_FINE_CENTS`; `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade`, `#calfCullGrade`, `#calfPreSaleQuote`, `#cullSettlementCents`, `#auctionSale`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (thin-cull pricing authority); `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`, `#cullQuoteForHerd`, `#MANAGE_LIVESTOCK_ACTIONS` (`remove_manure`, `clean_incident` paid recovery actions).
- Disposal, movement, observation, settlement: `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#staleDisposalClock`, `#advanceDisposalCompounding`, `#DISPOSAL_COMPOUND_PATHOGEN`, `#DISPOSAL_COMPOUND_CAP_CENTS`, `#disposalCompoundingPreview`; `src/farmbench/engine/run-config.ts#enableDisposalCompounding` (opt-in flag: no nightly compounding charge unless set); `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`, `#uncollectedCarcassCount`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#migrateHerdHealthStamps`, `#MATERIAL_VECTOR_MARKER_FRESH_DAYS`, `#HealthEpisodeState`, `#IGNORED_MOVEMENT_CLEAR_FLAGS`; `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick` (manure/incident tick consumer); `src/farmbench/engine/livestock-disease.ts#neighbourIntroductionMultiplier` (neighbor-herd introduction hazard); `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`, `#uncollectedCarcassCount`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#IGNORED_MOVEMENT_CLEAR_FLAGS`; `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `#depopulationPlan`; `src/farmbench/engine/observe.ts#buildObservation`, `#HerdObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

1. **Baseline** — record herd id, head, value, health, condition, weight, lactation/pregnancy stage, feed/water reserves, bedding and pen cleaning stamps, pasture residual/rest, programme coverage, withdrawal/quarantine state and opening NAV.
2. **Trigger** — name the reachable omission or misuse: skip feed/water chores, leave pasture overgrazed or overstocked, skip shelter/bedding, skip vet/pregnancy/lameness/FEC checks, assist a difficult calving late, or mix a new animal into the herd.
3. **Immediate effect** — identify the first persisted mutation in reserve share, thirst/hunger tier, condition, health, care ledger stamp, dystocia/colostrum seam, disease severity or liability.
4. **Delayed degradation** — derive multi-day condition drift, weight loss, mastitis/lameness/parasite penalty, missed colostrum window, gestation loss and compounding disposal charge under clamps and integer settlement.
5. **Spread** — trace the real coupling from one sick cow to her calf and pen-mates via `advanceHerdDisease`/`advanceAnimalsSeir`, shared water/mineral point, bedding, pasteurella-style pen pressure, shared crew, hay lot and neighboring herd; one neglected animal must be able to make others sick.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: health, condition, treatment/withdrawal records, disease severity, quarantine, disposal clock, genetics/calving records and cull history.
7. **Observation** — identify the first status/alert from `careStatus`, `reserveAlerts`, `dueHealthTasks`, `herdHealthAlerts`, `poultryAlerts` where applicable and `buildObservation` that discloses cause, severity, affected ids, deadline and enabling tool before irreversible loss.
8. **Recovery** — identify the reachable paid action: feed/water haul and thaw, rest paddock, clean bedding, vet call, assisted calving, colostrum, targeted drench, treatment with withdrawal, or disposal; prove once-only effects and residual damage.
9. **Value and refusal** — trace `cullValueCents`, `cullClassForHerd`, `beefCarcassGrade`, `calfCullGrade`, `procedureSaleMultiplier` and `livestockSaleGate` to a buyer who refuses or discounts a sick, thin or withdrawn cow or calf; check `QUARANTINE_BLOCK` and `WITHDRAWAL_BLOCKED` at every outlet.
10. **Settlement** — reconcile head removal, inventory lot provenance, cash, receivables, veterinary liability, disposal fine and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try a caller-supplied health/condition/grade label, alternate buyer, auction, donation, custom slaughter, insurance, salvage, calf relabel as a healthy weaner, forced sale or ownership transfer; every outlet must consume the same gate.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for beef cow-calf |
|---|---|
| 1. Triggerable and reachable | Public `buy_livestock`, `manage_livestock`, care, grazing, health-programme and Night paths reach every omission, overload, contamination, weather-exposure and disease case. |
| 2. Immediate and stateful | First material effect changes persisted reserve, condition, health, care stamp, colostrum, disease, quarantine or liability state. |
| 3. Progressive and bounded | Condition drift, weight loss, parasite/mastitis/lameness penalties and disposal charge grow under explicit clamps with integer head and cash. |
| 4. Propagating | One sick cow reaches her calf, pen-mates, the shared water/mineral point, bedding, crew, hay lot and neighboring herd through actual callers. |
| 5. Persistent | Health, condition, withdrawal, quarantine, disease severity, disposal clock, calving/genetics records and cull history survive tick, phase and year boundaries. |
| 6. Observable and actionable | `get_herd_status`, `get_herd_health_status`, reserve alerts and care alerts disclose cause, severity, ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Feed/water, rest, bedding, vet, colostrum, targeted drench, treatment and disposal are reachable, bounded and charged once; recovery does not erase history or restore full value free. |
| 8. Valued and refused correctly | Live sale, auction, calf/cull quote, donation and collateral consume the same health, condition, withdrawal, quarantine and safety truth; a butcher can refuse a sick or withdrawn cow. |
| 9. Settled and durable | Head removal, lot provenance, cash, receivables, vet liability, disposal fine and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Feed and water reserves by id order; prove `hungerTierForShare`, `thirstTierForShare`, `waterFreezeFraction` and `reserveAlerts` read persisted reserve truth, not caller labels.
- Rotate and rest pasture under `checkRotation` and `PARASITE_DECAY_PER_REST_DAY`; keep stocking under `HERD_HOUSING_CAPS` and verify `overstockingConditionPenalty`/`overstockingMortalityUplift` price the overwrite.
- Clean bedding and quarters through care-ledger stamps; verify `penCleaningDueDays`, `daysSinceBedding` and the hygiene/disease-introduction coupling.
- Schedule vaccination, pregnancy check, lameness score and FEC through `HEALTH_TASKS`; prove `healthProgrammeCoverage` feeds `healthCoverageRiskFactor` and that a cold-chain failure leaves no effective dose.
- Audit dystocia assistance, colostrum, mineral balance, routine procedures, vet-script gating and disposal clocks as paid, skill-gated alternatives to emergency loss.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Starvation / breakdown of care | Omit feed and water chores across multiple ticks; verify severe hunger/thirst tiers, `conditionDrift` and health loss persist and are observable before death. |
| Misuse | Overstock the pasture, force grazing below residual, skip rest, over-dose copper/mineral or use a restricted product without a vet script; trace condition, health, resistance and withdrawal effects. |
| Wrong configuration | Buy cows above `HERD_HOUSING_CAPS`, omit the registration seam, scope a treatment to the wrong animal ids, or set a caller health/condition label; verify rejection or priced consequence. |
| Contamination | Feed moldy or contaminated hay/silage, taint the mineral point or water source; trace `feedHazardHealthFactor` into health and the sale gate rather than a caller clearing it. |
| Fire | Trace any barn/hay fire event to real cow, calf, feed and structure state; if no fire consequence exists for animals, record the gap explicitly. |
| Spill | Trace manure/feed/water spill containment, cleanup cost and soil/water spread through `penManureZoneSpread` and `consumeHerdIncidentTick`; verify `remove_manure`/`clean_incident` are paid, once-only recovery, not free resets. Do not infer a spill from manure accrual alone. |
| Structural | Break a fence gate, water line or barn stall; verify `FENCE_DOWN`/`HOUSING_FULL` gating, exposure and repair cost. |
| Safety | Test operator skill, dystocia assistance without qualification, treatment precision, vet-script absence and injury availability; verify incident/liability and availability consequences. |

### Delayed degradation and spread

Prove or refute: a small feed shortfall compounds into weight loss, low condition and a downgraded cull; wet cold bedding penalizes ruminants after `BEDDING_DRY_DAYS`; a missed colostrum window raises calf mortality and cannot be repaid later; one cow's mastitis or lameness lowers her own grade and spreads infection to her calf and pen-mates; overstocking charges both welfare and mortality; an undisposed carcass compounds nightly toward `DISPOSAL_COMPOUND_CAP_CENTS` with an outbreak pathogen only when the `enableDisposalCompounding` opt-in is set — verify `disposalCompoundingPreview` discloses the charge and no silent charge posts when off. Worst case: a neglected cow dies, her calf is orphaned, the herd is quarantined and every buyer refuses the lot.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, condition, weight, disease severity, quarantine, withdrawal stamps, colostrum failure, calving/genetics records, cull history, disposal clock, parasite resistance or care-ledger ages. Verify `resetColostrumForYear` only clears the intended neonatal seam and does not heal an adult cow.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for low reserve, frozen water, overdue bedding/pen cleaning, overstocking, due health task, dystocia risk, SCC/mastitis, lameness, quarantine and disposal clock; record `enablingTool` and whether it resolves.
- Compare feed/water haul, paddock rest, bedding clean, vet call, assisted calving, colostrum, targeted drench, antibiotic treatment with withdrawal and render/compost/bury disposal. Reconcile cash, owner hours, downtime, condition gain and residual damage.
- Trace live sale and `calfCullGrade`/`calfPreSaleQuote`/`cullSettlementCents`/auction from the same health, condition, procedure and withdrawal truth. A butcher must refuse or discount a sick, thin or withdrawn animal; verify `LIVESTOCK_SALE_GATE_CODES`.
- Attempt to erase damage by caller relabel, ownership transfer, lot split, donation, custom slaughter, insurance, salvage, forced sale or a second cull claim. None may mint premium value or clear a withdrawal.
- Verify duplicate care claims, treatment records, disposal postings and sale hooks cannot double-charge, double-heal or double-remove a head.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Omit feed and water across several ticks | Severe hunger/thirst, condition loss and health damage progress and stay observable; no free reset. |
| N2 | Overstock and overgraze the cow herd | Density penalty, welfare discount and mortality uplift reach real state; cap cannot be raised by a tool argument. |
| N3 | Miss dystocia assistance and colostrum window | Calf mortality risk and persisted failure; later double colostrum cannot repay the window. |
| N4 | Introduce one sick cow into a clean herd | Cow-to-calf and pen-wide spread via `advanceAnimalsSeir`/`advanceHerdDisease`; quarantine blocks movement. |
| N5 | Treat with a restricted product or stale withheld cow, then sell | Safety/withdrawal gate blocks sale with enabling action; caller `withdrawalCleared` flags are ignored. |
| N6 | Carry disease, disposal clock and cull history across year rollover | No silent healing or duplicate disposal fine; next-year value still discounted. |
| N7 | Cull, dispose, then resell or pledge the cow/carcass lot | Buyer/collateral uses persisted grade and history without NAV compounding. |
| N8 | Move a treated/withdrawn cow across herds or ownership | `migrateHerdHealthStamps` preserves withdrawal/disease truth; vector markers expire after `MATERIAL_VECTOR_MARKER_FRESH_DAYS`; the sale gate still refuses. |
| P1 | Feed, water, rest pasture and keep bedding current | Healthy gain and full welfare premium with a real paid care cost. |
| P2 | Pay for vet, assisted calving, colostrum and a targeted drench | Bounded paid recovery restores health once and preserves procedure/withdrawal history. |
| P3 | Vaccinate and run scheduled diagnostics before exposure | Coverage reduces disease hazard and refusal risk without minting value. |

Every finding must add its own positive/negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the `beef_cow_calf` enterprise plus shared systems strictly as coupling paths; do not turn this into a general crop, finance or weather audit.
- Do not invent ids, diseases, care chores, cleanup actions, fire/spill paths or buyer gates. Generated `herd.id` values must come from persisted state.
- Distinguish catalog `beef_cow_calf` identity, generated herd id, individual animal ids, calf/cull product ids and buyer/processor ids.
- Do not count a helper, notice, projection or capability as live without a caller. `survivorsAfterDays`, `projectHerdStructure` and `advanceReproduction` are advisory, not settlement authorities.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, the shared README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/01-beef-cow-calf/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass through another buyer, relabeling, donation, processing or forced sale.
