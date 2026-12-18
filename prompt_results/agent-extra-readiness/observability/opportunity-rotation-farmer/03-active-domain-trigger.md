# Stage 3 — Active-domain trigger

**Stage question:** do newly active domains generate new opportunities as the pivot season progresses?

## Documented contract

`lat.md/state-model.md#Active domains`: "Optional enterprises activate from state presence, not from configuration flags. Capability reports distinguish intentionally absent state from misconfigured state. … `farm` is always active. Livestock activates on a non-empty herd, apiary and `bees` on colonies, machinery on the machine list, storage on structures, manure on a filed MMP's `initialFiledAt`, and aquaculture on pond count."

## Source trace

- `src/farmbench/engine/active-domains.ts#activeDomains` (lines 11–35) returns `farm` plus `livestock`, `apiary`/`bees`, `machinery`, `storage`, `manure`, `aquaculture` from state presence.
- `#hasDomain` (6–8) delegates to it; `src/farmbench/tools/registry.ts#availableToolsForState` (1054–1088) uses it for `prerequisite` gates and the nine `LIVESTOCK_ONLY_TOOLS`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1264–1283) rejects with `TOOL_NOT_AVAILABLE` and publishes `activeDomains`.
- `src/farmbench/engine/observe.ts#buildObservation` publishes `domains: activeDomains(state)` (line 4367).
- Pivot mutations are real registered handlers: `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts` line 106 → `registry-livestock-sales.ts#buyLivestock`), `manage_bees establish` (`registry-livestock-bees.ts` lines 273–354, posts a balanced apiary/cash ledger entry and appends a colony), `build_fish_pond` (`crop-animal-expansion.ts` line 474 → `animal-enterprises.ts#buildFishPond` 1098, pond append at 1195), `build_structure` and `buy_machine`.

## What works

1. **The activation seam has real consumers.** `hasDomain` gates tools at both the registry and dispatcher boundaries, so buying a first herd genuinely unlocks `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_herd_work`, `mix_tmr`, `sell_product` and `send_to_processing` (the nine names in `registry.ts` lines 1041–1051). This is a real pivot mechanic, not a notice.
2. **Establishing an apiary activates the `bees` opportunity.** `manage_bees establish` adds a colony and posts the ledger entry; the next `buildObservation` sees `apiary.length > 0`, so `activeDomains` includes `apiary`/`bees`, and `opportunityRelevance('bees')` returns 35 (`profit-opportunities.ts` lines 837–838), which outranks every other lever and enters the eight-slot slice. This is the one rotation path with test evidence (`tests/unit/agent-readiness-wave-h.test.ts` lines 63–87).
3. **Capability reporting distinguishes absent from misconfigured.** `#domainCapabilityMap` (49–107) publishes `enabled` and `present`, and `#assertDomainCapabilities` (155–163) fails when an enabled domain lacks proving state.

## What is broken or missing

### ORF-05 (Medium) — `activeDomains` is not the opportunity activation model, so most pivots rotate nothing

The opportunity source never reads `activeDomains`. It re-derives its own activation flags inside `opportunityRelevance` (`profit-opportunities.ts` lines 756–775: `apiaryActive`, `herdActive`, `diversifiedActive`, `pondCount`, `coopActive`, `riskActive`, `valueAddedActive`, `customActive`). The two models disagree in both directions:

| Pivot (new state) | `activeDomains` change | Opportunity effect |
| --- | --- | --- |
| Establish apiary | `apiary`, `bees` | `bees` 35 → enters slice (works) |
| Buy dairy herd | `livestock` | `dairy` 31 → enters (works) |
| Build fish pond | `aquaculture` | `pond` 0 → 25, but ties with `herd`/`health`/`bootstrap_herd` at 25 and loses on catalog index; plus 31/30/26/24 levers ahead → **does not enter** |
| Build storage structure | `storage` | `storage` relevance is keyed to `inventory.length`, not structures; no change (it is 23 and below the cut either way) |
| Buy a machine | `machinery` | **no lever maps to machinery** |
| File an MMP | `manure` | **no lever maps to manure** |
| Market seam / report days | none | `market_rhythm` is 5 unless a co-op/contract/sale path exists → never enters |
| Diversified site | none | `agritourism`/`energy`/`digester` 25 only if `extendedSystems.diversified` exists; `activeDomains` has no such domain |

Consequently "newly active domains rotate into view" holds only for the domains whose lever happens to carry a very high static weight (apiary 35, dairy/poultry 31, value-added 30, greenhouse 30, cover crop 30). It fails for the aquaculture domain that the doc itself names, and machinery/manure have no opportunity at all. `#activeEnterpriseDomains` (`active-domains.ts` line 38) is a documented compatibility alias with zero callers anywhere in the repo.

**Fix:** introduce one activation authority (e.g. extend `activeDomains` with every enterprise seam, or have `opportunityRelevance` consume `activeDomains`) and a rotation rule that boosts domains that became active since the previous observation tick. At minimum, make `aquaculture`'s `pond` lever outrank the generic 25s (or reserve a per-domain slot), add levers for machinery/manure or state explicitly that they have none, and delete or call `activeEnterpriseDomains`.

## Verdict

**Partial (ORF-05).** Domain activation is real and does gate tools, and apiary/dairy pivots rotate into the observation. But the opportunity trigger is a separate, incomplete model; several documented domains produce no lever, and a real aquaculture pivot cannot enter the eight-slot slice.
