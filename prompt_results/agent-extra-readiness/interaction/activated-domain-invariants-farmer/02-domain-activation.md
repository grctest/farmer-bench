# Stage 2 - Domain activation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

Each optional domain is activated by a concrete registered tool writing the state `activeDomains` reads (`src/farmbench/engine/active-domains.ts`, active-domains.ts:11-35):

- **livestock**: `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`) appends to `state.livestock`.
- **apiary / bees**: `manage_bees action=establish` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`) appends colonies to `state.apiary`.
- **machinery**: `buy_machine` (`src/farmbench/tools/registry/machinery.ts`) appends to `state.machinery.machines`.
- **storage**: `build_structure` (`src/farmbench/tools/registry/structures.ts#structuresToolEntries`) appends to `state.structures`.
- **manure**: filing the MMP sets `compliance.manureManagementPlan.initialFiledAt` (the tool path in `src/farmbench/tools/registry/manure.ts` / compliance).
- **aquaculture**: `build_fish_pond` (`src/farmbench/engine/animal-enterprises.ts#buildFishPond` via `src/farmbench/tools/registry/crop-animal-expansion.ts`) adds ponds.
- **farm**: always.

## What is broken or missing

- There is no generic activation tool (documented); an agent must know each enterprise's purchase tool.
- A domain can be active without being operational (e.g. a stored pond with no fish, an MMP filed with no storage), because activation is presence-based.

## Fix

- Pair each domain in the observation with its count (head, colonies, machines, structures, ponds) so "active" is not read as "productive", and name the enabling tool per domain.
