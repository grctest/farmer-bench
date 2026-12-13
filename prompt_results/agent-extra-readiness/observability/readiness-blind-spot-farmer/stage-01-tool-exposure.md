# Stage 1 - Tool exposure

## Contract

`lat.md/tools.md#Observations`: readiness is part of the observation read through
the public observe tool, and chores are satisfied through the livestock tools.

## What works (source-verified)

- `get_observation` is registered at `phase: '*'` in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (entry line
  315), assembled into the registry (`tools/registry.ts:85,134`),
  provider-visible (`registry.ts#providerVisibleTools:986-989`) and read-only
  by the `get_` rule (`tools/registry-types.ts#isReadOnlyTool:128-131`).
- The herd-care action tool `husbandry_task`
  (`tools/registry/animal-care.ts`, line 344) is registered in phases
  `M/A/E`, gated on `state.livestock.length > 0` and on the `livestock`
  prerequisite, which `activeDomains` does provide
  (`engine/active-domains.ts:11-35`).
- The crew action tool `manage_workforce` is referenced by crew readiness rows
  through `validateRegisteredToolReference`
  (`engine/observe-views.ts:3933,4085`).

## What is broken or missing

- No tool is named for several readiness reasons: `pen_cleaning_due` and the
  `*_reserve_empty` reasons are not `CARE_TASKS` ids, so the generic
  `husbandry_task` hint does not tell the agent what to pass (see R-01).
- `husbandry_task`'s description lists only a subset of the accepted tasks
  (see R-05).

## Evidence

| Claim | Source |
| --- | --- |
| Observe tool registered/routed | `tools/registry/observe.ts:311-360`; `tools/registry.ts:85,134` |
| Husbandry tool gated on livestock | `tools/registry/animal-care.ts:344-350`; `active-domains.ts:11-35` |
| Workforce hint validated | `observe-views.ts:3933,4085` |

Runtime callability: **not re-probed**.
