# Verification - auto scraper (auto_scraper)

## Evidence classes

Every material claim in this pack carries one class:

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Read from current `src/` or current design docs | Registry entries, handlers, engine mutations, constants, gates, Night callers, NAV reads |
| committed-artifact | Read from a checked-in artifact or catalog | Exported tool schemas under `docs/reference/tools/`, the automation tests cited as committed expectations |
| runtime-probed | Produced by an executed run in this audit | **Nothing in this pack** |
| historical | An earlier audit or changelog statement, not current proof | The prior audit pack in this folder; the prompt's "current implementation notes" |

## Audit context (declared, not executed)

| Knob | Value |
|---|---|
| Seed | `auto-scraper-audit-01` |
| Ruleset | `realism_v1` (the only ruleset, `advanced-systems-state.ts` 18) |
| Opening scenario | `standard` (canonical opening) |
| Horizon | 365 days / 1,460 ticks |
| Persona | An AI agent running one season with one `auto_scraper` in a 60+ head herd |

No run was executed with this context. It is recorded so a future probe is reproducible. The Night loop's own default seed is `'farmbench'` when the scheduler threads no seed (`automation.ts` 550).

## What was done

- Read the non-test design docs under `lat.md/` (the module map, scheduler, finance-night, enterprise economics, scoring, land-water, weather, community-welfare, environmental systems, tool catalog/domains/plumbing, machinery-labor, invariants, state model/seams, simulation, tools, finance, precision agronomy, nutrient/herd detail, livestock systems, and the surrounding pages), plus root `README.md` and `CHANGELOG.md`.
- Re-derived the `auto_scraper` loop from current source: `automation-profiles.ts`, `automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `power-system.ts`, `tools/registry/operations.ts`, `tools/registry.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/manure-storage.ts`, `engine/state/invariants*.ts`, `engine/tick.ts`, `engine/scheduler/index.ts`, `engine/scheduler/capacity.ts`, `engine/livestock-tick.ts`, `engine/livestock-husbandry.ts`, `engine/scenario.ts`.
- Compared the current provider schemas with handler reads using the reference artifacts under `docs/reference/tools/`.
- Consulted the prior pack in this folder only after forming current findings; it is historical and its "no findings" conclusion is superseded by current-source findings AS-F01..AS-F16.

## What was not done

- No `bun test`, no full check chain, no typecheck/lint rerun.
- No live model provider.
- No public-dispatcher probe (not authorized) and no fixed-seed 365-day run.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Limits

- Source inspection proves registration, wiring and arithmetic; it cannot prove that a seeded dispatcher path succeeds or that a 365-day run reaches a terminal state without harness faults. No runtime success is claimed.
- Exported-schema findings rest on the registry's schema-generation logic plus the committed reference artifacts. A post-audit regeneration could change the artifact, but the generator logic (description-word filtering) is the authority and was read directly.
- Economic figures in stage 12 are arithmetic on published constants, not a measured season. They do not establish entity profitability; they bound the cash case under the published labour rate.
- The reference artifacts under `docs/reference/tools/` were read from the working tree; the tree carries uncommitted regenerations, so they are dated evidence rather than proof of today's exact export. Where they agree with the source logic, both are cited.
- Object-identity no-ops (a Night pass that rebuilds equal-valued arrays) were judged by value/canonical-hash reasoning, not by executing a hash comparison.

Back to the [pack index](README.md).
