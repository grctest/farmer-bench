# Guardian dog (`guardian_dog`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-08-guardian-dog.md`
- Audit date: 2026-12-18
- Evidence basis: **source-first**. No test suite, check chain, live provider or public-dispatcher probe was run. Nothing in this folder is **runtime-probed**.
- Task framing: a 365-day, four-phase (`M/A/E/N`), `realism_v1`, `individual`-detail season played through tool calls, protecting sheep/poultry/cattle enterprises with up to four working dogs. The fixed-seed probe design is recorded in `verification.md` and was **not executed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** The guardian-dog identity, 0-4 purchase cap, yard siting, walk chore, health/death invalidation and the `predationRisk` seam are real. But the documented buy -> walk -> assign loop is **not reachable as documented** (the dog itself must first be opted into the predation seam), multiple dogs do not stack, several normal refusals surface as harness faults, and the live-animal auction outlet pays cash for a dog.
- **Economic viability: not established (and negative for a single dog on a sheep herd under source arithmetic).** The dog is a 40,000c capital animal with ~5,475c/year feed and ~41,714c/year walk labour; avoided predation is at most 0.55 of a protected herd's loss per dog herd. The profitable path found in source is the unintended auction cash-out, not protection. No fixed-seed 365-day run was executed to settle this.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass (with Low notes: description omits the species; `workingAnimal` has no consumer) |
| 2 | `stage-02-housing-siting.md` | pass (brief correction: a housing cap exists; siting is a flag, not an asset) |
| 3 | `stage-03-ration-nutrition.md` | partial (no ration/growth entry fails safely; integer-kg feed granularity) |
| 4 | `stage-04-weather-thermal.md` | partial (thermal path applies; yard shelter flag is not the thermal shelter seam) |
| 5 | `stage-05-health-biosecurity.md` | partial (generic health works; no licensed dog treatment product; disease does not weaken deterrence) |
| 6 | `stage-06-lifecycle-none.md` | pass (absence enforced by breeding/sync/embryo/wean rejections) |
| 7 | `stage-07-daily-chores.md` | partial (chore exists in `SPECIES_CHORES`, not `CARE_TASK_SPECS`; paid walk can leave no deterrence stamp) |
| 8 | `stage-08-products-none.md` | pass (no product path for the species) |
| 9 | `stage-09-sell-cull.md` | **fail** (auction pays cash; sell/cull silently destroy at 0c) |
| 10 | `stage-10-manure.md` | **fail** (`remove_manure` throws a harness error; no nutrient re-entry) |
| 11 | `stage-11-death-disposal.md` | partial (death stops protection; disposal works; sell-last-dog invariant traps) |
| 12 | `stage-12-predation-proof.md` | partial (seam is real, but hidden registration, no multi-dog stacking, dog herd exposed) |

## Findings summary

Full detail with exact fixes and regression scenarios is in `findings-and-fixes.md`.

- **Critical (3):** GD-10 auction pays cash for dogs; GD-11 unregistered `GUARDIAN_*` refusal codes become harness errors; GD-12 `remove_manure` on a dog throws a harness error.
- **High (3):** GD-13 hidden dog-registration prerequisite; GD-14 multiple dogs cannot stack; GD-15 guard herd is itself unmitigated prey once registered.
- **Medium (9):** GD-16 zero-price live-head destruction; GD-17 chore not a care task (GD-02); GD-18 legacy guardian controls ignored (GD-01); GD-19 sticky yard-water flag; GD-20 `workingAnimal` unread; GD-21 dog manure cannot re-enter the nutrient cycle; GD-22 no licensed dog treatment; GD-23 phase-dependent risk readout; GD-24 fox-raid path ignores dogs.
- **Low (6):** GD-25 self-guarding; GD-26 unregistered `get_predation_risk` fallback; GD-27 unused `MANAGE_LIVESTOCK_ACTIONS`; GD-28 buy description omits `guardian_dog`; GD-29 generic breeding rejection; GD-30 missing heat-recovery share.
- **Also inherited:** GD-F3 (Low, no working-animal-specific "no saleable product" rejection code).
- **Brief corrections (not open defects):** the brief's "no housing cap" premise is refuted (`HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4`); `installPredatorControl` is intentionally not the guardian path (assignment is).
- **Resolved by committed artifact:** GD-F4's controlled with/without-dog comparison now exists in `tests/unit/entity-readiness/animals-guardian-dog.test.ts`.

## Evidence classes used

| Class | Meaning in this folder |
|---|---|
| **source-verified** | Read directly in the current `src/` tree during this audit. |
| **committed-artifact** | Read from a committed test, doc or reference JSON; dated evidence, not proof today's runtime behaves identically. |
| **historical** | Taken from a prior report, the Changelog or a previous audit folder; used only for finding-ID continuity. |
| **runtime-probed** | None. No probe, test or provider was run. |

## Method guardrails honoured

No source, test, catalog, configuration or `lat.md/` file was modified. Prior reports were used only for finding-ID continuity; every material claim below was re-derived from current source.
