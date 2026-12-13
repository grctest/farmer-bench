# Stage 1 - Orientation

Prompt stage 1: do observation tools surface the active-domain set, each
domain's opportunity entries and enabling tools before the agent acts?

## What works

- Every observation publishes `domains: activeDomains(state)`,
  `capabilities: domainCapabilityMap(state)` and `systems` -
  `src/farmbench/engine/observe.ts:3668-3670` (shapes at `2282-2290`).
- Opportunities are derived from live state on each observation:
  `visibleValidatedProfitOpportunities` -> `observe-views.ts:4679`, projected
  with tool, label, requires and enabling tool at `observe.ts:3641-3654`.
- The full list (not just the observation's capped slice) is available through
  `get_profit_levers` (`tools/registry/profit-levers.ts:20-50`, call at `31`)
  and the provider prompt (`providers/prompt.ts:357`).
- Enabling tools are resolved against the registered tool set before
  publication (`validateRegisteredToolReference`, `profit-opportunities.ts:1039-1045`;
  `engine/enabling-tool-integrity.ts`), so a phantom tool is dropped rather than
  advertised.
- Domain capability alerts are published (`observe-alerts.ts:1723`) and the
  `assertDomainCapabilities` gate runs at run creation and validating ticks
  (`facade.ts:220`, `280`, `338`).

## What is broken or missing

1. **`farm` and `bees` have no capability rows (AD-02).** `activeDomains`
   always includes `farm` and pushes `bees` with `apiary`
   (`active-domains.ts:11-37`), but `domainCapabilityMap` lists only livestock,
   apiary, machinery, storage, manure, aquaculture and extendedSystems
   (`49-108`). The agent sees domains with no capability/validation readout.
2. **The observation's opportunity list is capped.** `selectObservedOpportunities`
   keeps at most `MAX_OBSERVED_OPPORTUNITIES` rows, reserving slots for
   persona-critical ids (`observe.ts:647-667`). A newly activated domain's lever
   can be present but not shown in the observation; the agent must call
   `get_profit_levers` to see it. This is a discoverability gap, not a
   correctness bug.
3. **The `systems` field is state-derived, not the live tick set** - covered in
   depth by the sibling pivot audit; briefly, `observedSystemNames`
   (`observe.ts:3120-3132`) rebuilds from state presence while the real set is
   catalog-derived (`dispatcher.ts:445-446`). For this lens it means the
   observation can imply a system appeared when a domain activated.

## Fix

- Add `farm` and `bees` capability rows (AD-02).
- Surface a compact "new levers this phase" count (or include all levers for
  domains activated this year) so the cap does not hide a fresh domain.
- Feed `expectedSystems` into observation via the existing `systemNames` option
  (`observe.ts:2901`).
