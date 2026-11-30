# Consequence audit — guardian dogs

Audit the consequences of neglected, underfed, injured, unworked or unsafely sited guardian dogs (`guardian_dog`, 0-4 working animals with no saleable products). Start with current source and catalog truth, not historical findings or plan-prompt prose. Follow each omission from care and fatigue through lost deterrence, predation spread to other livestock, yard-siting failure, disposition/replacement, liability and multi-year herd memory.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `livestock.md`, `livestock-systems.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` as the current implementation map. Do not use `plans/`, `deferred/` or old prompt text as current truth.
2. Work source-first. Read the current animal catalog, schemas and livestock/guardian engine before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use 730 days for multi-year working-dog and predation carry-over and `realism_v1` only where its extra seams matter.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, the full check chain or live providers.
6. For each finding record: exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, proposed fix, and paired positive/negative regression scenarios.
7. Prior `prompt_results/` audits are historical. Produce a `Resolved since prior audit` subsection in `findings-and-fixes.md` naming each previously-reported finding as resolved (with implementing symbol) or still-open with current evidence.

## 2. Scope and per-asset coverage matrix

The catalog entity is `guardian_dog` with housing `yard`, feed `cattle-grain`, no products, 0-4 working dogs. Herd ids are persisted `HerdState.id` values, and the buy/assign path is the only way to obtain a working dog. Do not invent extra ids or product lots.

| Asset / current id | Required coverage | Upkeep, working care and yard | Failure, spread and recovery focus |
|---|---|---|---|
| Working dog `guardian_dog` (cap 4) | Buy via `buy_livestock`; `HerdState`, `careStatus`, `herdWelfare` | Feed/water/vet care, `walk_guardian_dogs`, health, `yardSiting` (secured/sheltered/water) | Inadequate care, fatigue/injury, lost working ability, death clearing the walk stamp |
| Guardian assignment `assign_guardian` / `guardianHerdIds` | `manage_predation action=assign_guardian`, `assignedGuardianReduction` | Live, fit, freshly walked dog assigned to a protected herd | Stale walk, sick/dead dog, unlinked assignment, silent loss of deterrence |
| Protected livestock (sheep/swine/flock) | `predationRisk`, `predationRiskView`, `advancePredationNight` | Guardian cover, predator controls, barn hygiene, disposal | Predation failure spreading losses to other herds, uncollected carcasses, disease introduction |
| Yard `yardSiting` on `HerdState` | `herdWelfare`, `guardianWalkReduction` | Secured post, shade/shelter, water available | Unsecured/unshaded/waterless yard fails closed, welfare penalty, liability |
| Disposition / replacement | Mortality/death path, `buy_livestock` replacement, `chooseDisposalMethod` | No saleable output: only disposal cost and replacement purchase | Carcass disposal cost, replacement lead time/price, liability, no cash mint |

Do not mark any row complete until every applicable failure has an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/animals/animals.json` (id `guardian_dog`, housing `yard`, empty `products`, 0-4 working dogs); `src/farmbench/catalog/animals.ts#parseAnimalCatalog`; `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#AnimalDefinitionSchema`.
- Herd state and caps: `src/farmbench/engine/state/herd-state.ts#HerdState` (includes `yardSiting` and `predation.guardianHerdIds`); `src/farmbench/engine/livestock-constants.ts#WORKING_DOG_CAP` (`4`), `#HERD_HOUSING_CAPS`; buy-side single source in `src/farmbench/tools/livestock/registry-livestock-sales.ts`.
- Working care and walk: `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` (`walk_guardian_dogs`, `repair_yard`, `water_yard` yard-repair chores), `#performSpeciesChore`, `#guardianWalkReduction`, `#withoutGuardianWalkStamp`, `#speciesChoreAlerts`, `#registerSpeciesDetail`, `#advanceSpeciesChoresNight`; public tools `perform_species_chore` and `register_species_detail` in `src/farmbench/tools/registry/species-husbandry.ts`.
- Welfare and care: `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `#WELFARE_MINIMUM_STANDARD`, `#WELFARE_PREMIUM_FLOOR`; `src/farmbench/engine/care.ts#careStatus`, `#daysSinceFed`, `#daysSinceWater`, `#daysSinceVet`.
- Predation coupling: `src/farmbench/engine/predation.ts#assignGuardian`, `#assignedGuardianReduction`, `#predationRisk`, `#predationRiskView`, `#advancePredationNight`, `#uncollectedCarcassCount`, `#chooseDisposalMethod`, `#PREDATOR_CONTROLS`, `#MAX_GUARDIAN_HERDS`, `#predationAlerts`; public tool `manage_predation` in `src/farmbench/tools/registry/predation.ts`.
- Mortality: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`.
- Owner fatigue/injury: `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#slipRate`, `#workOrderSlipRate`, `#ownerInjuryProbability`, `#guardianDogBiteProbability`, `#postGuardianDogLiability` (bite-liability posting), `#isOwnerUnavailable`, `#OWNER_SICK_PAY_CENTS_PER_DAY`, `#OWNER_DISABILITY_WAITING_PERIOD_DAYS`.
- Sale gate with no output: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES` (including the `DEADSTOCK_NOT_SALEABLE` code).
- Settlement: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record dog ids, head, health, care ages, last walk stamp, `yardSiting`, assigned protected herds, predator controls, owner fatigue, mortality debt and opening NAV.
2. **Trigger** — name the public omission, delay, overload, wrong assignment, unsafe yard, weather exposure, injury or death and the tool/action that can reach it.
3. **Immediate effect** — identify the first persisted health, welfare, care-age, walk-stamp, yard, assignment, predation, mortality-debt, notice or liability mutation.
4. **Delayed degradation** — derive compounding fatigue, health decline, walk-freshness decay, deterrence loss and predation/debt accrual under explicit clamps and integer settlement.
5. **Spread** — trace the real coupling to every protected herd, other livestock, neighbors, carcass disposal, shared workers, owner availability and liabilities.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary, including health, yard, stale walks, assignments, predation history and debt.
7. **Observation** — identify the first status/alert disclosing cause, severity, affected ids, deadline and enabling recovery before irreversible loss.
8. **Recovery** — identify the reachable paid action (feed/water/vet care, `walk_guardian_dogs`, `repair_yard`/`water_yard` yard repair, reassign, predator control, dispose, replace) with bounded gain and residual damage; prove retries cannot double-charge or double-heal. Yard repair must run through the paid chore path and restore deterrence only for a fit, freshly walked dog.
9. **Value and refusal** — confirm no saleable product exists; any attempted dog sale or collateral use must be refused, while predation losses depress protected-livestock value through the same gates.
10. **Settlement** — reconcile disposal/replacement cash, liabilities and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try relabeling a dog as a product, selling carcasses, insurance, donation, forced auction or ownership transfer as alternate exits.
12. **Verdict** — classify each chain and the overall prompt **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for guardian dogs |
|---|---|
| 1. Triggerable and reachable | Public buy/chore/assign/predation/Night paths reach every care, fatigue, injury, yard, assignment and death case; helpers alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted `HerdState`, care age, walk stamp, yard, assignment, predation, mortality debt or liability. |
| 3. Progressive and bounded | Fatigue, health, walk freshness, deterrence and predation losses worsen under explicit clamps; no instant reset or unbounded integer. |
| 4. Propagating | Real paths reach protected herds, other livestock, neighbors, carcass disposal, shared workers, owner availability and liabilities. |
| 5. Persistent | Health, care ages, walk stamps, yard, assignments, predation history and mortality debt survive documented boundaries. |
| 6. Observable and actionable | `get_herd_status`, `speciesChoreAlerts`, `predationRiskView` and welfare readouts disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Care, walk, yard repair, reassignment, predator control, disposal and replacement are reachable, bounded and charged once; recovery does not erase history. |
| 8. Valued and refused correctly | No dog saleable output exists; any sale/collateral attempt is refused, and predation losses use the same persisted condition at every livestock outlet. |
| 9. Settled and durable | Chore, vet, disposal and replacement cash, liabilities and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second season/working-dog cycle reaches terminal state without harness faults; guard paths fail safely and support cost is separate from economic viability. |

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Upkeep, failure and delayed-consequence coverage

### Required upkeep matrix

- Feed and water the dog on the published `cattle-grain`/water rates via `careStatus`; verify `daysSinceFed`, `daysSinceWater` and `daysSinceVet` consequences.
- Run `walk_guardian_dogs` on its `SPECIES_CHORES` interval and check `guardianWalkReduction`; prove the walk stamp, freshness decay and one-claim-per-tick guard.
- Maintain `yardSiting` secured/sheltered/watered; prove `herdWelfare` and `guardianWalkReduction` fail closed on a bad yard.
- Verify `assignGuardian` only links live, fit, freshly walked dogs and that `withoutGuardianWalkStamp` clears protection on death.
- Audit predator controls, barn hygiene, disposal and owner rest as alternatives to losing working cover.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Breakdown | Fail yard fence/gate or water point; verify lost deterrence, welfare penalty and safe gating rather than assumed cover. |
| Misuse | Assign an unfit/unwalked dog, exceed `WORKING_DOG_CAP`, skip `walk_guardian_dogs`, or install a guardian as a priced control; verify rejection or real consequence. |
| Wrong configuration | Set an unsecured/unshaded/waterless yard, stale walk stamp, or caller-supplied guardian efficacy; verify fail-closed behavior. |
| Contamination | Introduce spoiled feed, contaminated yard water or chemical exposure; trace health/welfare persistence and reporting rather than caller relabel. |
| Fire | Trace yard/kennel fire to dog, facility, worker and liability state; if no dog-fire consequence exists, record the gap explicitly. |
| Spill | Trace feed/fuel/chemical spill in the yard, containment, cleanup cost and water/soil spread; do not infer a spill from feed use alone. |
| Structural | Break yard fence/shelter; verify dog escape/injury risk, lost protection and repair cost. |
| Safety | Test owner fatigue/injury from dog handling, aggressive disposition, working-dog bite liability and unavailability; verify `guardianDogBiteProbability`/`postGuardianDogLiability` post a once-only liability rather than an erasable notice. |

### Delayed degradation and spread

Prove or refute: a stale or skipped walk decays `guardianWalkReduction` toward zero; injury or illness below the health floor removes protection; a bad yard both penalizes welfare and fails closed on deterrence; a dead dog immediately clears its walk stamp and unlinks protection; lost deterrence raises predation on every protected herd, spreading losses to sheep/swine and neighbors; uncollected carcasses raise disease introduction; small care lapses snowball into herd-wide predation and refused livestock. Record worst-case chains explicitly.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of dog health, care ages, walk stamps, yard, assignments, predation history, mortality debt or liability. Replacing a dog must not restore a prior dog's protection for free, and no working dog may become a phantom product at sale.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for due care/walk, poor yard, low health, stale assignment, predation risk and uncollected carcasses. Record `enablingTool` and whether it resolves.
- Compare feed/water/vet care, `walk_guardian_dogs`, yard repair, reassignment, priced predator control, disposal and replacement. Reconcile cash, labor, vet and protection gain.
- Confirm no saleable output: dog products are empty. Any attempt to sell, donate, pledge or relabel a dog/carcass must be refused; predation losses must depress protected-livestock value through the same persisted gates.
- Attempt to erase lost protection or liability by caller relabel, reassignment without fitness, forced sale, insurance or ownership transfer. Every outlet must consume the same gate or a documented lawful fallback.
- Verify duplicate walks, chores, disposals and replacement claims cannot double-post cost, mortality debt or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip `walk_guardian_dogs` past freshness | Walk efficacy decays, predation risk rises and remains observable; no free reset. |
| N2 | Leave yard unsecured/unshaded/waterless | `guardianWalkReduction` fails closed and welfare falls; liability is explicit. |
| N3 | Assign a sick or dead dog to a herd | `assignGuardian` rejects or protection is zero; no phantom deterrence. |
| N4 | Neglect feed/water/vet until injury | Health and welfare decline, owner availability/liability consequences persist. |
| N5 | Lose the dog during predation pressure | Losses spread to other livestock and neighbors; protected-herd value falls. |
| N6 | Carry stale walks and predation debt across rollover | No silent healing; next-season cover and sales still reflect history. |
| N7 | Attempt to sell, donate or pledge the dog/carcass | Refused; no product mint, no NAV compounding. |
| N8 | Provoke a bite incident, then erase it by reassignment | `postGuardianDogLiability` persists the liability; reassignment without fitness is rejected and the debt survives. |
| P1 | Care, feed, water and walk on schedule in a proper yard | Effective deterrence with real paid chore/feed cost. |
| P2 | Repair yard and reassign a fit dog | Bounded paid recovery restores protection once and preserves history. |
| P3 | Store carcasses and replace the dog | Disposal/replacement costs post once; no phantom guard capacity. |

Every finding must include its own positive/negative pair with exact public calls and state/ledger/NAV assertions.

## 9. Scope guardrails

- Audit only guardian dogs, their yard/walk/assignment seam and strictly coupled protected livestock, neighbors, disposal and owner safety; do not turn this into a general crop, finance or weather audit.
- Do not invent dog ids, products, saleable output, control ids, fire/spill paths or buyer gates. `guardian_dog` is the only catalog id; dynamic herd ids come from persisted state.
- Do not cite private helper constants as public symbols; anchor to `#guardianWalkReduction` and describe its published freshness/health behavior in prose.
- Distinguish a working-dog herd from a priced `PREDATOR_CONTROLS` entry and an advisory projection from actual predation loss or death.
- Do not count helpers, notices or capabilities as live without callers, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/animals/08-guardian-dogs/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.
