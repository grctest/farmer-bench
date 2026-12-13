# Core proposals

> The engine-change backlog from the 326 gameplay UX reports, written up as proposals for the core engine session.
> Machine-readable source of record: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Human triage summary: [`gameplay_ux_reports/core-backlog.md`](../gameplay_ux_reports/core-backlog.md).

## What this folder is

The gameplay UX reports each end with a "Core dependencies" section: things the Guided Farm UI
cannot honestly do because the engine does not yet expose, persist, enforce or simulate them.
The triage classified every one of those bullets. The engine-change bucket is reproduced here,
grouped into themed proposal documents with the full inventory so nothing is lost and each
proposal can be compared against existing plans.

Final counts from the triage (one item per normalized duplicate cluster):

| Bucket | Clusters | Bullet mentions | Where it goes |
|---|---|---|---|
| `engine-change` | 603 | 632 | **This folder** - core engine session |
| `elysia-projection` | 33 | 33 | Worked this session (wire projections) |
| `catalog-decision` | 473 | 490 | Decided by owner delegation (catalog defaults) |
| `out-of-scope` | 19 | 20 | Life-sim polish, not needed for the Guided Farm loop |

Each engine-change item carries:

- a **module** the change belongs to, resolved from the bullet text or the report's domain
  (`moduleConfidence` is `high` when the bullet names the area twice or cites a file, `medium`
  when one keyword matched, `low` when it fell back to the domain default and deserves a
  re-hunt in the session);
- a **sub-type**: `rules-model`, `settlement-nav`, `persistence-lineage`, `scheduler-night`,
  `tool-contract` or `compliance`;
- the **reports** that raised it.

## The proposal documents

| Doc | Theme | Modules | Items |
|---|---|---|---|
| [01-settlement-and-credit.md](01-settlement-and-credit.md) | Credit, NAV, insurance, programs, leases | finance, scoring, leases, programs, insurance | 120 |
| [02-crops-weather-agronomy.md](02-crops-weather-agronomy.md) | Crops, weather, drying, pests, rotation | crop-completion, weather, drying, pests, agronomy, field-history, perennial-blocks, markets | 119 |
| [03-machinery-labour-contractors.md](03-machinery-labour-contractors.md) | Machinery, workers, contractors | machinery, labour-system, contractor-capacity, machinery-repair | 90 |
| [04-livestock-wildlife.md](04-livestock-wildlife.md) | Herds, health, housing, predation | livestock-husbandry, livestock-health, housing-grazing, predation, wildlife | 67 |
| [05-infrastructure-power-automation.md](05-infrastructure-power-automation.md) | Assets, power, water, storage, sensors, automation | storage-logistics, power-system, infrastructure-assets, water-rights, manure-management, info-sensors, automation | 83 |
| [06-flowers-and-processing.md](06-flowers-and-processing.md) | Flower enterprise, value-added lines | flower-enterprise, value-added-processing | 34 |
| [07-markets-compliance-competition.md](07-markets-compliance-competition.md) | Input market, compliance, rivals, market rhythm | input-market, compliance-system, competitor-arena, market-rhythm, market-system | 49 |
| [08-observation-and-facade.md](08-observation-and-facade.md) | What the observation publishes vs what tools can do | observe, facade | 41 |
| [09-full-inventory.md](09-full-inventory.md) | Appendix: every engine-change item, unfiltered | all | 603 |

## How to read a proposal

Every themed doc follows the same shape so it can be compared side by side with
[`plans/`](../plans/README.md) and [`latest_plans/`](../latest_plans):

1. **Scope and evidence** - modules, item count, reports.
2. **Where this sits today** - what the engine already does, with code references.
3. **Proposals** - named, numbered, each with backlog items, today/change/why/acceptance/risks.
4. **Full item inventory** - every item in the theme as a table (id, module, sub-type,
   confidence, report count, bullet).
5. **Dependencies and risks** - cross-theme dependencies and the ones that can destabilize runs.
6. **Owner questions** - the few decisions that are genuinely not mine to make.

## How this relates to the existing plans

- [`plans/00-overview.md`](../plans/00-overview.md) through [`plans/28-authorized-probe.md`](../plans/28-authorized-probe.md)
  describe the engine as it was designed. These proposals are delta work on top of that design.
- [`plans/14-lifecycle-roadmap.md`](../plans/14-lifecycle-roadmap.md) is the closest existing
  roadmap; the proposals here are more granular and traceable to individual reports.
- [`latest_plans/implementation-plan.md`](../latest_plans/implementation-plan.md) and
  [`latest_plans/engineering-audit.md`](../latest_plans/engineering-audit.md) cover the latest
  implementation wave; cross-references are noted per proposal where they overlap.
- The `lat.md/` knowledge graph describes current behavior (`lat.md/` is the source of truth for
  what exists). A proposal that contradicts a lat.md section should be checked against it before
  implementation.

## Ground rules used when writing these up

- A proposal never invents engine behavior for the UI's convenience. If the engine cannot
  honestly produce a number, the proposal says so and the UI keeps an unavailable state.
- Settlement-facing proposals keep the existing single-authority rule: one engine function
  computes a number, the UI displays it.
- Provisional/estimate values stay labelled as such and never become settlement inputs.
- Proposals that only need an existing pure function exposed through the public API are marked
  `[exposure]` - those are cheap and were partly done this session.
- Proposals that need new persisted state are marked `[state]` and must say where the state
  lives, who writes it and how it survives save/load.
