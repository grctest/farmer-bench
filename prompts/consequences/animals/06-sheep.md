# Consequence audit — sheep

Audit the consequences of neglected, delayed, misconfigured, contaminated, overstocked or unsafely managed sheep. Start with current source and catalog truth, not historical findings or plan-prompt prose. Follow each omission from grazing and mineral failure through parasites, foot disease, fleece contamination, predation, flock-wide disease and year-boundary memory to cull, wool and carcass refusal.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `livestock.md`, `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current animal catalog, schemas and livestock engine before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for multi-year flock memory and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

The catalog entity is `sheep` with housing `pasture`, feed `sheep-mineral`, products `lamb`, `wool`, `manure`, and 8-80 head. Herd ids are persisted `HerdState.id` values; wool lots use `WOOL-<yearIndex>-<herdId>`. Do not invent extra species ids.

| Asset / current id | Required coverage | Upkeep, nutrition and husbandry | Failure, spread and recovery focus |
|---|---|---|---|
| Ewe flock `sheep` (cap 80) | Buy/feed/water/herd status; `HerdState`, `careStatus` | Grazing rotation, `sheep-mineral`, hoof_check, parasite_check, daysSinceShear | Grazing/feed neglect, copper toxicity from cattle `mineral-mix`, parasites, foot lameness, overcrowding, mortality debt |
| Lamb crop / cull product `lamb` | Cohort detail, growth, sale/auction paths | Dam nutrition and lactation, lambing records | Weak lambs, disease spread flock-wide, lame/cull ewe, downgraded carcass, processor refusal |
| Wool clip `WOOL-<yearIndex>-<herdId>` | `shearWool`, `woolGradeForHerd`, wool lot sale | Annual shear, fleece health, dry storage | Shearing neglect, contaminated/dirty fleece, grade C clip, buyer refusal, carried-over unshorn year |
| Pasture `PaddockState` and `grazePaddock` | Grazing, rest, rotation, forage debit | Residual height, rest days, parasite decay | Overgrazing, parasite build-up, drought forage loss, spread to neighboring paddocks and herds |
| Mineral channel `sheep-mineral` vs `mineral-mix` | `applyMineralTick`, `assess_copper_risk` | Sheep-only mineral, copper dose stamps, withdrawal | Cattle mineral-mix copper toxicity, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, sale block, herd-wide dosing history |

Do not mark any row complete until every applicable failure has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/animals/animals.json` (id `sheep`, feeds `sheep-mineral`, products `lamb`/`wool`/`manure`); `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `#loadAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#AnimalDefinitionSchema`.
- Herd state and caps: `src/farmbench/engine/state/herd-state.ts#HerdState`, `#SpeciesDetailState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` (sheep `80`), `#WORKING_DOG_CAP`.
- Live health settlement: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (advisory only); `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `#daysSinceShear`, `#recordCareTask`.
- Grazing and parasites: `src/farmbench/engine/grazing.ts#grazePaddock`, `#restPaddockGrowth`, `#checkRotation`, `#PARASITE_GAIN_PER_GRAZE_DAY`, `#PARASITE_DECAY_PER_REST_DAY`, `#OVERGRAZE_CEILING_FACTOR`, `#RESIDUAL_MIN_CM`, `#RUMINANT_COLD_UPLIFT`, `#DROUGHT_FORAGE_FACTOR`.
- Species chores: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (`hoof_check`, `parasite_check`), `#performSpeciesChore`, `#speciesChoreAlerts`, `#advanceSpeciesChoresNight`; `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` (graded lameness authority), `#ammoniaPpmForHerd` (pen ammonia readout), `#applyPenRemediation` (paid pen recovery); public tool `perform_species_chore` in `src/farmbench/tools/registry/species-husbandry.ts`.
- Minerals and copper: `src/farmbench/engine/livestock-nutrition.ts#COPPER_DISEASE_ID`, `#COPPER_OUTCOME_TAG`, `#COPPER_MG_PER_KG_CATTLE_MINERAL`, `#COPPER_TOXIC_MG_PER_HEAD`, `#COPPER_POISONING_MORTALITY_SHARE`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `#COPPER_DOSING_PER_HEAD_CAP` (per-head dosing cap), `#applyMineralTick`, `#supplementMinerals`, `#deriveMineralDeficiencies`, `#MAX_COPPER_DOSE_STAMPS`; dry-run `assess_copper_risk` in `src/farmbench/tools/registry/w3-read-tools.ts`.
- Disease and quarantine: `src/farmbench/engine/livestock-disease.ts#pathogensForHerd`, `#advanceHerdDisease`, `#herdQuarantined`, `#vaccinateHerd`, `#VACCINATION_MIN_INTERVAL_DAYS`; follow-up tools in `src/farmbench/tools/livestock/registry-livestock-followups.ts`.
- Predation: `src/farmbench/engine/predation.ts#predationRisk`, `#predationRiskView`, `#assignGuardian`, `#assignedGuardianReduction`, `#advancePredationNight`, `#uncollectedCarcassCount`, `#PREDATOR_CONTROLS`, `#MAX_GUARDIAN_HERDS`; public tool `manage_predation` in `src/farmbench/tools/registry/predation.ts`.
- Wool clip: `src/farmbench/engine/animal-enterprises.ts#shearWool`, `#woolGradeForHerd`, `#WOOL_KG_PER_HEAD`, `#WOOL_CENTS_PER_LB`; `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade` (fleece-condition grading authority); `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`, `#GRADE_MULTIPLIERS`, `#settledLotPriceCents`.
- Sale and processing refusal: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#cullSettlementCents`, `#sheepCarcassGrade`, `#sheepCarcassGradeForHerd`, `#auctionSale`.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record herd ids, head, health, care ages, grazing/rest state, mineral stamps, wool shear year, diagnostics, quarantine/withdrawal, predation controls, guardian assignments and opening NAV.
2. **Trigger** — name the public omission, delay, overload, wrong feed/mineral, contamination, weather exposure or failure and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted health, welfare, feed, mineral, parasite, wool, mortality-debt, notice or liability mutation.
4. **Delayed degradation** — derive compounding parasite gain, foot lameness, copper dose accumulation, health and survival decline, fleece degradation and debt accrual under explicit clamps and integer settlement.
5. **Spread** — trace the real coupling to the lamb crop, neighboring paddocks and herds, guardian dogs, water/fence, shared labor, buyers, processors and liabilities.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including unshorn years, copper stamps, withdrawal, disease and debt.
7. **Observation** — identify the first status/alert disclosing cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action (graze/rest, hoof/parasite check, sheep-mineral, vet/treat, requeen-equivalent cull, shear, disposal) with bounded gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace cull/wool/carcass grades through `sheepCarcassGradeForHerd`, `woolGradeForHerd`, `fleeceConditionGrade`, `livestockSaleGate` and `processorDeliveryAcceptance`; show sick, Copper-withdrawn or out-of-condition stock refused or downgraded. Fleece pricing is graded, not fleece-blind: verify `fleeceConditionGrade` through refusal/discount path, idempotent shearing/grading and clip-history preservation across relabel and retry.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling, lot split, donation, feed diversion, custom slaughter, insurance, salvage, forced auction and ownership transfer as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for sheep |
|---|---|
| 1. Triggerable and reachable | Public buy/feed/mineral/graze/chore/shear/sale/Night paths reach every neglect, copper, parasite, foot, predation, disease and overstocking case; configuration-only helpers do not count. |
| 2. Immediate and stateful | First material effect changes persisted `HerdState`, care age, mineral dose stamp, parasite score, wool stamp, mortality debt, notice or liability. |
| 3. Progressive and bounded | Parasite gain, copper dose, lameness, health/survival decline and debt worsen under explicit clamps; no instant arbitrary reset or unbounded integer. |
| 4. Propagating | Real paths reach the lamb crop, neighboring paddocks/herds, guardian dogs, fence/water, shared crew, buyers and processors. |
| 5. Persistent | Health, care ages, copper stamps, withdrawal, quarantine, shear year, wool grade history and mortality debt survive their documented ticks/phases/years. |
| 6. Observable and actionable | `get_herd_status`, `careStatus`, `speciesChoreAlerts`, `predationRiskView` and sale-gate codes disclose cause, severity, ids, deadline and enabling tool in time to act. |
| 7. Recoverable at real cost | Grazing rest, hoof/parasite checks, sheep-mineral, vet, cull and shear are reachable, bounded and charged once; recovery does not erase history or restore full value free. |
| 8. Valued and refused correctly | Lamb, cull ewe, wool and carcass outlets consume the same health, grade, copper-withdrawal, quarantine and safety truth; no premium relabel or weaker outlet bypass. |
| 9. Settled and durable | Feed/mineral/vet, wool and cull sales, disposal, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season/flock cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Graze and rest paddocks against `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM` and `PARASITE_DECAY_PER_REST_DAY`; prove forage debit and overgrazing warnings have live callers.
- Run `hoof_check` and `parasite_check` on their `SPECIES_CHORES` intervals; prove the health delta and one-claim-per-tick guard in `performSpeciesChore`.
- Supply `sheep-mineral` only; use `assess_copper_risk` before any `mineral-mix` exposure and verify the copper dose stamps and withdrawal window.
- Shear annually via `shearWool`; prove `woolLastShearYearIndex`, `WOOL-<year>-<herdId>` lot grade, `fleeceConditionGrade` and storage conditions are read at sale — a dirty clip grades down and cannot be relabeled premium.
- Audit vet/inspection care ages, vaccination, quarantine, predator controls and guardian assignment as alternatives to emergency culling.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail fence, water or handling facility used by the flock; verify grazing/sale gating and that no phantom pasture capacity appears. |
| Misuse | Overstock beyond `HERD_HOUSING_CAPS.sheep`, graze wet/cold pasture, skip rest, or dose cattle `mineral-mix` to sheep; trace health, parasite and copper consequences. |
| Wrong configuration | Assign `hoof_check`/`parasite_check` to a different species, omit the shear stamp, or set a caller-supplied wool grade; verify rejection or priced consequence. |
| Contamination | Introduce copper-mineral feed, muddy/dirty fleece, smoke or chemical residue; trace persistence and refusal rather than caller relabeling. |
| Fire | Trace fire/heat events to flock, pasture, wool store and worker state; if no sheep- or wool-fire consequence exists, record the gap explicitly. |
| Spill | Trace mineral/fuel/chemical spill onto pasture or water, containment, cleanup cost and spread; do not infer a spill from feed burn alone. |
| Structural | Break fence/gate/water point; verify flock access loss, predation exposure and repair cost. |
| Safety | Test owner fatigue, working-dog handling, predatory encounter and lameless handling; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: skipped rest raises `PARASITE_GAIN_PER_GRAZE_DAY` pressure and lowers health; small hoof lesions become flock-wide lameness; a copper dose accumulates across `MAX_COPPER_DOSE_STAMPS` and blocks sale for `COPPER_TOXICITY_WITHDRAWAL_DAYS`; an unshorn year carries a dirty lower-grade clip; predation on one paddock draws guardians off another herd; disease spreads pen-to-pen and flock-wide; overloaded pasture depletes forage and spills into neighboring paddocks and water.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, care ages, copper stamps, withdrawal, quarantine, parasite score, shear year, wool lot grade, mortality debt or predation history. A ewe culled or replaced must not launder the prior flock's disease or copper record.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for due grazing, parasite/hoof chores, copper risk, poor condition, predation alert, quarantine and overdue shear. Record `enablingTool` and whether it resolves.
- Compare graze/rest, hoof/parasite check, sheep-mineral switch, vet treatment, cull/depopulate, shear and disposal. Reconcile cash, labor, feed, vet and health gain.
- Trace wool `WOOL-<year>-<herdId>` and lamb/cull lots through `woolGradeForHerd`, `fleeceConditionGrade`, `sheepCarcassGradeForHerd`, `livestockSaleGate` and `processorDeliveryAcceptance`. Test sick, copper-withdrawn, quarantined, muddy-wool and out-of-condition stock; every buyer must refuse or downgrade the same truth.
- Attempt to erase disease/copper/lameness by caller relabel, lot split, donation/feed diversion, custom slaughter, insurance, salvage, auction or ownership transfer. Every outlet must consume the same persisted gate or a documented lawful fallback.
- Verify duplicate chore claims, shear calls, sale completions and replay cannot double-post care cost, wool lots, mortality debt or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip grazing rest and parasite_check across a season | Parasites/health progress, remain observable, no free reset. |
| N2 | Feed cattle `mineral-mix` to sheep | Copper toxicity, dose stamps and `COPPER_TOXICITY_WITHDRAWAL_DAYS` sale block reach real state and buyers. |
| N3 | Neglect hoof checks until ewes are lame | Flock-wide lameness, cull/downgrade and processor refusal are explicit. |
| N4 | Leave the flock unshorn through a year boundary | Lower-grade/dirty clip and carry-over persist; no silent fresh-wool mint. |
| N5 | Remove guardians during predation pressure | Predation losses rise and spread to other herds; saleable lamb count falls. |
| N6 | Overstock and spread disease pen-to-pen across rollover | No silent healing; quarantine and debt survive and affect next-season sales. |
| N7 | Treat, relabel and immediately resell a sick/copper-withdrawn ewe | Sale gate and grade use persisted history without NAV compounding or bypass. |
| N8 | Shear a dirty/contaminated fleece, then resell the clip as premium | `fleeceConditionGrade` holds the downgrade at every outlet; re-shearing cannot mint a premium clip. |
| P1 | Graze/rest on schedule with hoof/parasite checks and sheep-mineral | Better health, lower mortality, real paid chore/feed cost. |
| P2 | Treat/cull early and shear on time | Bounded paid recovery preserves grade truth and avoids wider spread. |
| P3 | Restore guardians and predator controls before lambing | Reduced predation loss and a valid next-season flock without phantom output. |

Every finding must include its own positive/negative pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the sheep flock, its lamb/wool outputs and strictly coupled paddocks, minerals, guardians, buyers and processors; do not turn this into a general crop, finance or weather audit.
- Do not invent species ids, wool lots, copper thresholds, cleanup actions, fire/spill paths or buyer gates. Dynamic herd ids and `WOOL-<year>-<herdId>` lot ids must come from persisted state.
- Distinguish catalog `sheep` identity from a persisted `HerdState.id`, `sheep-mineral` from cattle `mineral-mix`, and an advisory projection from an actual mortality or sale.
- Do not count helpers, notices or capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/06-sheep/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
