# Consequences of neglected, underfed, injured, unworked or unsafely sited guardian dogs

Consequence audit for `prompts/consequences/animals/08-guardian-dogs.md`, re-derived from the current tree on 2026-12-29. Source-first: catalog JSON, schemas, engine modules, tool registry, `.ts` callers and `lat.md/` implementation maps were read before any `prompt_results/` report.

## Scope

| Asset / id | Surface audited |
|---|---|
| `guardian_dog` working animal (0-4) | `buy_livestock`, `HerdState.workingAnimal`, `yardSiting`, `careStatus`, `herdWelfare` |
| Working care and yard | `perform_species_chore` (`walk_guardian_dogs`, `repair_yard`, `water_yard`), `register_species_detail`, `get_species_status` |
| Guardian assignment | `manage_predation action=assign_guardian`, `guardianHerdIds`, `assignedGuardianReduction`, `guardianWalkReduction` |
| Predation seam and host livestock | `manage_predation` (`register`, `install`, `assign_guardian`, `dispose`, `risk`, `hygiene`, `status`), `predationRisk`, `predationRiskView`, `advancePredationNight` |
| Mortality / fire / spill / liability | `advanceHerdForTick` → `settleMortality`, `withoutGuardianWalkStamp`, `advanceHerdIncidentsNight`, `guardianDogBiteProbability`, `postGuardianDogLiability` |
| Disposition / replacement / refusal | `livestockSaleGate`, `WORKING_ANIMAL_NOT_SALEABLE`, `DEADSTOCK_NOT_SALEABLE`, `process_livestock`, `rehome_livestock`, `depopulate`, `livestockNavValueCents`, `computeNav`, `forcedLiquidationNav` |

Out of scope: general crop, finance, weather and apiary models; dog breeding (species is not breedable); fire/spill infrastructure outside the generic `HERD_INCIDENT` path.

## Run identity

No fixed-seed dispatcher probe was authorised, so no runtime identity was executed. The table records the source-actual defaults from the current code and the prompt's requested identity.

| Field | Source-actual | Prompt requested | Source |
|---|---|---|---|
| Seed | `1` (documented, not run) | `1` | — |
| Ruleset | `realism_v1` (fixed in `resolveRunConfig`) | `standard` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | `standard` canonical opening | standard opening | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Observability | `full` | `full` | `src/farmbench/runner/run-provenance.ts#DEFAULT_OBSERVABILITY` |
| Livestock detail | `individual` (pinned in `resolveRunConfig`) | `herd` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Perturbation | `baseline` | `baseline` | `src/farmbench/runner/run-provenance.ts#DEFAULT_PERTURBATION` |
| Difficulty | `standard` | `standard` | `src/farmbench/runner/run-provenance.ts#DEFAULT_DIFFICULTY` |
| Stance | `none` (default) | `pragmatist` | `src/farmbench/runner/stance.ts#DEFAULT_STANCE` |
| Horizon | 365 days; 730-day carry-over checked from source | 365 / 730 | `src/farmbench/engine/clock.ts#advancePhase` |
| Replay seeds | 2, 3 (documented, not run) | 2, 3 | — |

## Evidence classes

- **source-verified** — every material claim in this report; exact file/symbol cited in each gate tuple.
- **committed-artifact** — none consumed as current proof.
- **runtime-probed** — none; no fixed-seed public-dispatcher call was made.
- **historical** — prior `prompt_results/` reports were read as leads only and re-checked against current source.

No tests, lint, typecheck, `lat check`, full check chain or live provider were run. No source, test, catalog, configuration or `lat.md/` file was modified.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The public loop is live from source: `buy_livestock` (cap `WORKING_DOG_CAP=4`, `WORKING_DOG_LIMIT_EXCEEDED`), paid `walk_guardian_dogs` / `repair_yard` / `water_yard` chores, `manage_predation action=assign_guardian`, Night `advancePredationNight` → `predationRisk` → `assignedGuardianReduction` → `guardianWalkReduction`, head loss with `settleMortality` write-off, walk-stamp clearing on death, predator controls, carcass disposal, and a hard live-sale refusal (`WORKING_ANIMAL_NOT_SALEABLE`). It is only partially functional because several required seams fail: (1) guardian handling risk and bite liability are unreachable from a public handling action (`get_owner_status` never populates `guardianDogs`; `postGuardianDogLiability` fires only from a generic fire/spill incident); (2) `walk_guardian_dogs` is ineffective unless the dog's own herd is separately registered in the predation seam, and a newly purchased dog also needs a fresh water-care stamp before `assign_guardian` succeeds, with both failures reported as `GUARDIAN_WALK_STALE`; (3) `report_disease` + `depopulate` pays a 50% cash indemnity on a guardian dog, bypassing the working-animal sale refusal; (4) `rehome_livestock` removes a dog at a caller-chosen fee and grants reputation/standing with no sale-gate check; (5) same-phase repeated disposal double-posts cash and interleaved species chores bypass the one-claim-per-phase guard; (6) there is no unassign/reassign path and dead dogs are never pruned from `guardianHerdIds`; (7) `MAX_PREDATION_EVENTS` saturation permanently disables future predation draws; (8) fire/spill reduces dog health but never invalidates `yardSiting`; (9) `get_herd_status` publishes an event-count predation band rather than the engine risk band; (10) no owner-workload/fatigue coupling exists for dog handling.
- **Economic result: not verifiable at runtime (not re-probed).** Source-derived: 40,000 ¢/head purchase plus a three-day starter reserve (1.5 kg feed, 12 L water); `walk_guardian_dogs` 800 ¢ (7-day interval, 30-day freshness decay); `water_yard` 400 ¢ (2-day water freshness); `repair_yard` 12,000 ¢; barn hygiene 1,200 ¢ + bedding/clean; predator controls 8,000-35,000 ¢; disposal 400-1,800 ¢; bite liability up to 250,000 ¢ (unreachable from a handling action). `guardian_dog` has no catalog products, no cash outlet, and is carried in livestock NAV at its book value adjusted by health/condition via `livestockNavValueCents`. Avoided-predation economics cannot be confirmed without a fixed-seed probe.

## Coverage caveats

- Runtime behaviour was **not re-probed**; all causal chains are derived from callers, clamps and ledger posting rules in source.
- `resolveRunConfig` pins `realism_v1` and `individual` detail, so the prompt's requested `standard` / `herd` identity is not selectable in the current source; recorded above.
- One dog protects at most one herd (`GUARDIAN_ALREADY_ASSIGNED`), and predator risk is independent per registered herd; there is no cross-herd predator-pressure term, so "spread to every protected herd" holds only through separately dogged herds.
- The catalog advertises `housing: "yard"` but `buy_livestock` accepts only `confined`/`range`; yard siting is derived from that choice plus `housingId`.
- A dog can only be assigned while its own herd is registered in the predation seam and has a fresh water-care stamp; these are source-level preconditions the public tool descriptions do not state.
- No public action provokes a dog bite; N8 derives from reachability analysis only.
- Only one catalog id exists (`guardian_dog`); no product lots, no `guardian_dog` control entry, no breeding and no growth curve.

## Report contents

- [verification.md](verification.md) — source anchors, symbol checks, replay/year-boundary assertions, non-re-probed statement.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, fixes, positive/negative regressions and `Resolved since prior audit`.
- [causal-chain-matrix.md](causal-chain-matrix.md) — scenario matrix.
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
