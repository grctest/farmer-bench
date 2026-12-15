# Consequence audit — swine

Audit the consequences of neglected, delayed, misconfigured, contaminated, overstocked or unsafely managed swine (`swine`, with aliases `swine_finish`, `pig`, `hog`). Start with current source and catalog truth, not historical findings or plan-prompt prose. Follow each omission from pen density, water and ration failure through pen-to-pen disease, manure and mortality to condemned or downgraded pigs, processing refusal and persistent herd state.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `livestock.md`, `livestock-systems.md`, `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current animal catalog, schemas and livestock engine before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for persistent herd/carcass state and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

The catalog entity is `swine` (aliases `swine_finish`, `pig`, `hog`) with confinement housing, feeds `cattle-grain`/`soy-meal`/`fodder-roots`/`mineral-mix`, products `pork`, `piglet`, `manure`, purchase age 180 days and cap 100 head (0-8 sows). Herd ids are persisted `HerdState.id` values. Treat aliases as label variants only; do not invent new ids.

| Asset / current id | Required coverage | Upkeep, nutrition and husbandry | Failure, spread and recovery focus |
|---|---|---|---|
| Finisher herd `swine` / `swine_finish` / `pig` / `hog` (cap 100) | Buy/feed/water/herd status; `HerdState`, `careStatus` | Pen density, `BUNK_CM_PER_HEAD`, `evaluateRation`, `herdRationStatus`, water | Overcrowding, water/feed failure, ration gaps, heat stress, mortality debt |
| Sow and piglet cohort (`piglet`, 0-8 sows) | `advanceHerdGestation`, `assessColdWetNewborn`, `assessCreepZone` | Gestation 114 d, farrowing care, creep heat, colostrum | Sow neglect, piglet chilling/crushing, litter loss, disease spread pen-to-pen |
| Manure facility `facility_swine_finisher_small` / `_commercial` / `facility_swine_nursery_standard` | `penManureKgPerDay`, `penManureZoneSpread`, CFO compliance | Manure capture, storage, MMP/filing deadlines | Waste overflow, nutrient/water spread, odor, compliance fines |
| Cull and product lots `pork`, `piglet` | `cullSettlementCents`, `livestockSaleGate`, `processorDeliveryAcceptance` | Weight bounds, withdrawal, quarantine, traceability | Condemned/downgraded pigs, processing refusal, deadstock block |
| Pens and shared water/fence | `penManureZoneSpread`, `sizeWater`, `advanceHerdDisease` | Pen cleaning, water capacity, biosecurity | Pen-to-pen disease, shared-worker spread, structural failure |

Do not mark any row complete until every applicable failure has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/animals/animals.json` (id `swine`, feeds, products, manure facilities); `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ClosedAnimalIdSchema`, `#AnimalDefinitionSchema`, `#ManureFacilityDefinitionSchema`.
- Herd state and caps: `src/farmbench/engine/state/herd-state.ts#HerdState`, `#SpeciesDetailState`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` (swine `100`).
- Live health settlement: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`; `src/farmbench/engine/care.ts#careStatus`, `#daysSinceFed`, `#daysSinceWater`, `#PEN_CLEANING_INTERVAL_DAYS`, `#penCleaningDueDays`, `#herdIsNeglected`.
- Ration and water: `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#herdRationStatus`, `#BUNK_CM_PER_HEAD`, `#assessBunkSpace`, `#sizeWater`, `#rationSwitchPenalty`, `#FEED_HAZARD_CODES`, `#assessFeedHazard`, `#heatIntakeFactor`, `#heatFactorForHerd`, `#assessColdWetNewborn`, `#assessCreepZone`, `#cullPriceCurve`.
- Breeding and piglets: `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `#BREEDING_WINDOWS`, `#cullValueCents`, `#DEFAULT_CULL_WEIGHT_KG`; `src/farmbench/engine/livestock-growth.ts#advanceReproduction` (advisory only).
- Disease and biosecurity: `src/farmbench/engine/livestock-disease.ts#pathogensForHerd`, `#advanceHerdDisease`, `#herdQuarantined`, `#vaccinateHerd`; `src/farmbench/tools/livestock/registry-livestock-followups.ts`.
- Manure and spread: `src/farmbench/engine/grazing.ts#penManureKgPerDay`, `#penManureZoneSpread`, `#MANURE_CAPTURE_SHARE`, `#DAILY_MANURE_KG_PER_HEAD`; `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`, `#recordViolation`, `#INSPECTION_FINE_CENTS`; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread`.
- Sale and processing refusal: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`; `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorCapacityGate`, `#swineCarcassGrade`, `#swineCarcassGradeForHerd`, `#cullSettlementCents`, `#auctionSale`, `#DELIVERY_WELFARE_FLOOR`, `#PROCESSOR_CAPACITY_OVERFLOW`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`.
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record herd ids, head/sow count, pen density, health, care ages, ration/ration-switch stamp, water delivery, manure storage, quarantine/withdrawal, mortality debt and opening NAV.
2. **Trigger** — name the public omission, delay, overload, wrong ration, contamination, weather exposure or failure and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted health, welfare, ration, water, manure, disease, mortality-debt, notice or liability mutation.
4. **Delayed degradation** — derive compounding density stress, feed/water debt, nutrient gap, disease spread, manure accumulation and health/survival decline under explicit clamps and integer settlement.
5. **Spread** — trace the real coupling to neighboring pens and herds, shared water/fence/workers, manure zones and fields, neighbors, buyers and processors.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including disease, quarantine, withdrawal, manure debt and carcass grade history.
7. **Observation** — identify the first status/alert disclosing cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action (thin pen, feed/water repair, ration correction, vet/treat, cleanup, cull/depopulate) with bounded gain and residual damage; prove retries cannot double-charge or double-heal.
9. **Value and refusal** — trace pork/piglet/cull lots through `swineCarcassGradeForHerd`, `livestockSaleGate` and `processorDeliveryAcceptance`; show sick, withdrawn, overdense or out-of-condition pigs condemned, downgraded or refused. The dedicated pork carcass grade is implemented: verify `swineCarcassGrade`/`swineCarcassGradeForHerd` at every outlet through refusal/discount path, idempotent grading and history preservation across relabel and retry.
10. **Settlement** — reconcile inventory removal, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling aliases, lot split, donation, feed diversion, custom slaughter, insurance, salvage, forced auction and ownership transfer as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for swine |
|---|---|
| 1. Triggerable and reachable | Public buy/feed/water/ration/chore/sale/Night paths reach every density, water/feed, nutrient, disease, manure, mortality and sow/piglet case; helpers alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted `HerdState`, care age, ration stamp, manure/debt, disease, mortality or liability. |
| 3. Progressive and bounded | Density stress, ration gap, disease, manure and health/survival decline worsen under explicit clamps; no instant reset or unbounded integer. |
| 4. Propagating | Real paths reach neighboring pens/herds, shared water/fence/workers, manure zones, neighbors, buyers and processors. |
| 5. Persistent | Health, care ages, ration stamps, disease, quarantine, withdrawal, manure debt and mortality history survive documented boundaries. |
| 6. Observable and actionable | `get_herd_status`, `careStatus`, `herdRationStatus`, disease and sale-gate codes disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Thinning, water/feed repair, ration correction, vet, cleanup, cull and disposal are reachable, bounded and charged once; recovery does not erase history. |
| 8. Valued and refused correctly | Pork, piglet and cull outlets consume the same health, grade, withdrawal, quarantine, welfare and safety truth; no premium relabel or weaker outlet bypass. |
| 9. Settled and durable | Feed/vet/manure, disposal, cull sale, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second herd cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Keep head at or below `HERD_HOUSING_CAPS.swine` and check `assessBunkSpace` against `BUNK_CM_PER_HEAD`; prove overstocking is visible in welfare and status readouts.
- Feed and water on schedule via `careStatus` ages; verify `evaluateRation`, `herdRationStatus` and `sizeWater` consequences for gaps and ration switches.
- Manage sow gestations with `advanceHerdGestation` and piglet creep/cold-wet risk with `assessCreepZone` and `assessColdWetNewborn`.
- Clean pens on `PEN_CLEANING_INTERVAL_DAYS` and move manure with `penManureZoneSpread`; verify MMP/filing deadlines and CFO facility caps.
- Audit vaccination, quarantine, processor capacity and transport as alternatives to emergency culling.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail water system, feeder or pen structure; verify the real state mutation and that no phantom capacity or free water appears. |
| Misuse | Overstock beyond cap, switch ration without `rationSwitchPenalty`, starve water, or mix sick and clean pens; trace health, welfare and disease consequences. |
| Wrong configuration | Assign piglet chores to a finisher, omit ration/water stamps, or set caller-supplied grades/weights; verify rejection or priced consequence. |
| Contamination | Introduce spoiled/feed-hazard ration, manure into water, chemical residue or deadstock into a lot; trace persistence and refusal rather than caller relabeling. |
| Fire | Trace barn/manure/feed fire to herd, facility, worker and liability state; if no swine-fire consequence exists, record the gap explicitly. |
| Spill | Trace manure/water/fuel spill, containment, cleanup cost, water/soil/field spread and reporting; do not infer a spill from manure accrual alone. |
| Structural | Break pen gate, water line or confinement structure; verify herd access loss, welfare/escape risk and repair cost. |
| Safety | Test owner fatigue, cold-wet piglet exposure, heat stress and handling incidents; verify incident/liability consequences. |

### Delayed degradation and spread

Prove or refute: density above cap raises welfare loss and disease pressure; small water/feed gaps compound into mortality debt; a ration gap depresses gain and cull value; disease spreads pen-to-pen through shared workers and water; manure overflow reaches fields, water and neighbors; piglet chilling becomes litter loss; condemned or downgraded pigs cannot be relabeled at another outlet. Record worst-case snowball chains explicitly: one neglected pen becomes a herd-wide outbreak and a refused processing load.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of health, care ages, ration stamps, disease, quarantine, withdrawal, manure debt, mortality debt or carcass grade history. Replacement gilts or a split lot must not launder the prior herd's disease or withdrawal record.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for due feed/water, pen cleaning, ration gap, disease, quarantine, cold-wet piglets and manure/field risk. Record `enablingTool` and whether it resolves.
- Compare thinning, feed/water repair, ration correction, vet/treat, cleanup, cull/depopulate and disposal. Reconcile cash, labor, feed, vet and health gain.
- Trace pork/piglet/cull lots through `swineCarcassGradeForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance` and `cullSettlementCents`. Test sick, withdrawn, quarantined, deadstock and out-of-condition pigs; every buyer/processor must refuse, condemn or downgrade the same truth.
- Attempt to erase disease/withdrawal/condition by alias relabel, lot split, donation/feed diversion, custom slaughter, insurance, salvage, auction or ownership transfer. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate chore/ration/sale completions and replay cannot double-post cost, mortality debt, disposal or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Overstock a pen beyond `HERD_HOUSING_CAPS.swine` | Welfare/health consequences and observability persist; no phantom capacity. |
| N2 | Withhold water and feed across multiple nights | Ration/water debt and mortality progress with clamped integer loss; no free reset. |
| N3 | Skip ration components and switch rations abruptly | Ration gap and `rationSwitchPenalty` depress gain/cull value and reach sale. |
| N4 | Let disease spread pen-to-pen across a year boundary | Quarantine, mortality and debt survive; next-cycle sales still blocked. |
| N5 | Neglect sow and piglet creep/cold-wet care | Litter loss, poor condition and processing refusal are explicit. |
| N6 | Overflow manure into water/fields | Manure debt and compliance fines propagate to fields/neighbors and persist. |
| N7 | Treat, relabel and resell a sick/withdrawn pig | Sale/processing gate uses persisted history without NAV compounding or bypass. |
| N8 | Resell a downgraded swine carcass lot as premium | `swineCarcassGradeForHerd` holds the downgrade at every outlet; re-grading cannot mint premium value. |
| P1 | Correct density, ration, water and pen cleaning on schedule | Better health/gain with real paid feed/labor cost. |
| P2 | Treat/cull early and clean pens | Bounded paid recovery preserves grade truth and avoids wider spread. |
| P3 | Restore sow/piglet care and manure capacity | Reduced litter loss and a valid next-cycle herd without phantom output. |

Every finding must include its own positive/negative pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only the swine herd, its pork/piglet/manure outputs and strictly coupled pens, water, workers, processors and neighbors; do not turn this into a general crop, finance or weather audit.
- Do not invent species ids, aliases, ration constants, cleanup actions, fire/spill paths or buyer gates. `swine_finish`, `pig` and `hog` are aliases, not new catalog ids; dynamic herd ids come from persisted state.
- Distinguish catalog `swine` identity from a persisted `HerdState.id`, from manure `facility_*` ids, and an advisory projection from an actual death or sale.
- A dedicated pork carcass grade is implemented: verify `swineCarcassGrade`/`swineCarcassGradeForHerd` at every outlet (refusal/discount path, idempotent grading, history preserved); report any remaining seam as a gap rather than inventing a rule.
- Do not count helpers, notices or capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/07-swine/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
