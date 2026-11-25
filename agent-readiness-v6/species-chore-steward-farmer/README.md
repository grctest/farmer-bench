# Species-chore steward farmer — agent readiness v6

## Overall verdict

**Partially functional.** Species registration, paid chores, care stamps and egg/litter/health state effects are live through the public registry. The chore-steward premise is broken at Night: `advanceSpeciesChoresNight` has no caller, so litter decay, brooder expiry, missed-chore notices and their health penalties never run; guardian-dog walks also do not change predation risk. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — synchronous chores work; advertised Night/neglect and predation seams are dead.
- Economic result: Not verifiable — no fixed-seed 365-day run executed; committed artifacts carry no chore band.

## Scope

One narrow strategy: registering poultry, small-ruminant and guardian-dog herds and performing brooder, litter, egg, hoof, parasite and walk chores on schedule over 365 days. Out of scope: disease diagnosis, ration formulation, breeding and marketing (prompt section 5).

## Method and evidence

Read `prompts/76-species-chore-steward-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Registration | Partially functional | [stage-2-registration.md](stage-2-registration.md) |
| 3 Chore execution | Partially functional | [stage-3-chore-execution.md](stage-3-chore-execution.md) |
| 4 State effects | Partially functional | [stage-4-state-effects.md](stage-4-state-effects.md) |
| 5 Alerts and Night effects | Partially functional | [stage-5-alerts-and-night-effects.md](stage-5-alerts-and-night-effects.md) |
| 6 Predation interplay | Partially functional | [stage-6-predation-interplay.md](stage-6-predation-interplay.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **SC-01 (High):** `advanceSpeciesChoresNight` (`src/farmbench/engine/species-husbandry.ts:329-403`) has no live caller; it is absent from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565).
- **SC-02 (Medium):** `walk_guardian_dogs` only stamps a walk day and +1 health; `src/farmbench/engine/predation.ts#predationRisk` (:244-287) reads only `herd.predation.controls`.
- **SC-03 (Low):** chore economics and repeatability remain unresolved without a runtime counterfactual.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
