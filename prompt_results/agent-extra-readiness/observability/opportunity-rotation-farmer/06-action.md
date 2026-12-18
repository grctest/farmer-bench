# Stage 6 — Action

**Stage question:** can the agent act on a newly surfaced opportunity through a real tool and settle it?

## Documented contract

The audit prompt requires every action on offer to be genuinely exposed, reachable and functional ("real state mutation and settlement, not a no-op or notice-only result"). `lat.md/tools.md#Dispatcher sessions` says the dispatcher enforces phase and state gates before any handler runs.

## What works

1. **Apiary pivot, end to end.**
   - `manage_bees` is registered at order 82, `domain: 'apiary'`, `phase: 'M/A/E'` (`src/farmbench/tools/livestock/apiary.ts` 42–54).
   - `action: 'establish'` validates the apiary catalog, colony cap and cash, then allocates a colony id, posts a balanced `apiary`/`cash` ledger entry and appends the colony (`registry-livestock-bees.ts` 273–354).
   - The next observation sees the apiary active and `bees` at relevance 35, so the lever is surfaced (`profit-opportunities.ts` 837–838).
   - Following the lever, `manage_bees` supports feed/water/treat/harvest. `harvest` settles a real inventory lot and cash (`registry-apiary-harvest.ts#harvestApiaryHoney` 62, ledger at 358, inventory at 377, cash at 394). Harvest is evening-gated, which matters below.
2. **Livestock pivot.** `buy_livestock` (`tools/livestock/livestock.ts` 106 → `registry-livestock-sales.ts#buyLivestock`) creates herd state; `manage_livestock` (`registry-livestock.ts#manageLivestock`, 251) dispatches through a real handler table and posts ledger entries. Dairy herds raise `dairy` to 31 and enter the slice.
3. **Pond pivot action is real.** `build_fish_pond` is registered at order 149, `phase: 'M/A/E'`, and calls `buildFishPond` which appends a pond (`crop-animal-expansion.ts` 474–509; `animal-enterprises.ts` 1098, 1195). The action works even though its lever does not surface (ORF-05).
4. **Every advertised tool name is validated against the live registry** before projection (`profit-opportunities.ts` 1058–1059), so an opportunity never points at an `UNKNOWN_TOOL`.

## What is broken or missing

### ORF-04 (Medium) — opportunities are phase-blind, and `sell_spot` is evening-only

`visibleProfitOpportunities(state)` receives the full `FarmState` (including `clock.phase`) but never reads the phase, and `buildObservation` projects the list in every phase. The tool registry, by contrast, is phase-filtered by `availableToolsForState(state, phase)` (`registry.ts` 1054–1088) and the dispatcher rejects a wrong-phase call with `PHASE_NOT_ALLOWED` and `declaredPhase` (`dispatcher.ts` 1178–1191).

Concrete case: `sell_spot` is declared `phase: 'E'` (`markets-tool-sell-spot.ts` 128–133), and the prompt template itself says "Evening-only tools: sell_spot, schedule_maintenance" (`prompt.ts` 147). Yet whenever `sell_spot` ranks into the observation (e.g. after the sell-side criticals with higher relevance are gone), a morning or afternoon prompt presents it as an opportunity; calling it returns `PHASE_NOT_ALLOWED`. During the reflection window the same list is shown while only memory, `end_day`, `reflect` and read-only tools are admissible (`registry.ts` TOOLS_BY_PHASE note at 977–982; dispatcher reflection guard), so most mutation levers are dead ends there too.

**Fix:** filter/annotate opportunities by phase before projection: either pass `clock.phase` into `visibleProfitOpportunities` and drop levers whose tool is not `isToolAvailableInPhase`, or add `callableNow: boolean` plus the declared phase to `OpportunityObservation`. In reflection, show only read-only/clock levers. Add a test that every observed opportunity's tool is in `availableToolsForState(state, phase)` for all four phases.

### Related action defects already filed

- **ORF-03 (High):** several levers advertise tools whose real preconditions are unmet (storage without a root lot, pond without an unoccupied field, processing without a market-ready herd). The call reaches a handler and is rejected, so the "action" consumes a round without settlement.
- **ORF-05 (Medium):** a pond pivot produces a working action (`build_fish_pond`) but no visible lever, so the agent must discover the tool elsewhere.
- **ORF-11 (Medium):** for text-only agents `get_profit_levers` is outside the 200-name prompt slice, so the action surface for non-sliced levers is not discoverable.

## Settlement check

For the levers that do surface, settlement is real: `manage_bees`/`manage_livestock` handlers post balanced ledger entries and mutate inventory/head, and `sell_cull`/`poultry` route to the shared livestock sale gates. No observed opportunity is notice-only. The failures are reachability and precondition mismatches, not missing settlement.

## Verdict

**Partial (ORF-04, plus ORF-03/05).** Acting and settling works for the apiary and livestock pivots; the phase contract is not enforced on the advertised list, and several advertised actions are unreachable or reject on preconditions.
