# Stage 3 — Pivot A: add an enterprise

## Intended behavior

After a crop base is established, the agent registers a new enterprise seam (bees, poultry, a herd) mid-run; the new domain must appear in `activeDomains`, be simulated by the existing tick systems, and not break the fail-fast gate. Intent: `lat.md/state-model.md#Active domains` / `#Core and extensions`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md#Tick ordering`.

## What works now

- **Runtime verified (seed 1):** `manage_bees action=establish` minted colony `B-001`; `buy_livestock species=layer head=10` minted herd `H-001`; `manage_poultry action=register` with `herdId: 'H-001'` registered the layer flock. All are public M/A/E tools with no chicken-and-egg bootstrap dead end.
- `activeDomains` grew from `farm|livestock|machinery|storage` to `farm|livestock|apiary|bees|machinery|storage` after the apiary was established; `get_observation.domains` matched (`src/farmbench/engine/active-domains.ts:11-35`; `src/farmbench/engine/observe.ts:1150`). Domains activate from state presence, not config flags, as designed.
- **FIXED (N1):** the observation's four-item opportunity slice now rotates to newly active domains. Before the apiary, opportunities were `[poultry, crop, livestock_processing, herd]`; after establishing bees, `bees` became the first entry. `visibleProfitOpportunities` relevance-sorts (`src/farmbench/engine/profit-opportunities.ts:383-495`) before the `slice(0, MAX_OBSERVED_OPPORTUNITIES)` in `src/farmbench/engine/observe.ts:1142-1149`.
- Adding seams never diverged the tick-system set. `createStandardSystems` is a pure function of run options (`lat.md/architecture.md#Rulesets and comparability`), and `createSession` freezes `systems`/`expectedSystems` from one options object (`src/farmbench/runner/dispatcher.ts:290-317`, `lat.md/simulation.md#Tick ordering`). A seed-1 probe advanced a full day after adding bees + a second herd with no `assertSameSystemSet` divergence.
- The invariant hub is presence-agnostic: optional seams are gated on `undefined`, so merely adding a seam does not throw (`src/farmbench/engine/state/invariants.ts`, `lat.md/invariants.md`).

## What is broken / missing now

- **Herd ids still collide after a sell/re-buy pivot (S5 residual).** New herds are minted as `H-${String(state.livestock.length + 1).padStart(3,'0')}` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:949`) with no duplicate guard, and several tools splice herds out (`src/farmbench/tools/livestock/registry-livestock-depth.ts:342,487`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:404`, `src/farmbench/tools/registry/markets.ts:1549`). `assertUniqueIds` rejects duplicates on the next tick (`lat.md/invariants.md#Invariant hub`). Field and machine ids are now monotonic/guarded (`src/farmbench/tools/registry/leases.ts:51-61`, `src/farmbench/tools/registry/machinery.ts:268-278`), so the herd path is the remaining S5 hole.
- `manage_poultry action=register` requires `herdId` and returns `UNKNOWN_HERD` without it (probe confirmed); the tool description does not state this prerequisite clearly (`src/farmbench/tools/registry/poultry.ts:27-45`). Discovery cost, not a hard block.
- Adding a seam that points at a removed field/lot can still trip cross-seam referential validators (`lat.md/invariants.md#Invariant hub`, `lat.md/state-seams.md`), but no such failure was reproduced in a normal add-only pivot.

## Exact fixes

1. Allocate herd ids from `max(existing numeric H- ids) + 1` with a duplicate guard, mirroring `nextFieldId` (`src/farmbench/tools/registry/leases.ts:51-61`) and the machine-id while-loop (`src/farmbench/tools/registry/machinery.ts:268-278`); add a sell-then-rebuy regression test.
2. Add the `herdId` prerequisite to the `manage_poultry` tool description and the provider cheat-sheet.
