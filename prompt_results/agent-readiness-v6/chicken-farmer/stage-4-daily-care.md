# Stage 4 — Daily care

**Question:** Do feed/water/collect, `manage_water`, `perform_species_chore`, `husbandry_task` and `manage_predation` mutate persisted truth, charge once, expose recovery tools, and avoid bypassing scheduler capacity?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `manage_livestock` feed/water/collect are claimed first in the layered router | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` line 157; `LIVESTOCK_ACTION_HANDLERS` table described in `lat.md/tool-plumbing.md` | source-verified | Pass |
| Species chores have a dedicated action set and Night pass | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` line 100, `performSpeciesChore` line 177; `advanceSpeciesChoresNight` called by `labor-system.ts` line ~698 | source-verified | Pass |
| Poultry shell-quality multiplier feeds egg settlement | `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` line 213 | source-verified | Pass |
| Predation tools are registered and state-mutating | `src/farmbench/tools/registry/predation.ts#predationToolEntries` line 23; `assertPredationState` in `engine/state/invariants-livestock.ts:181` | source-verified | Pass |
| Husbandry/vaccination/deworming lives in animal-care and herd-health groups | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` line 1900; `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified | Pass |
| Direct chores are not scheduler work orders | `lat.md/tool-plumbing.md` notes species chores charge labour directly with a per-phase `choreCount` cap (`APIARY_CHORE_PHASE_CAP` for apiary; analogous poultry cap in `SPECIES_CHORES`) | source-verified | Pass |

## Trace

- **Public tools:** `manage_livestock` (`feed`, `water`, `collect`), `manage_water` wrapper, `perform_species_chore` (`check_brooder`, `manage_litter`, `collect_eggs`), `husbandry_task`, `manage_predation` (`register`, `install`, `hygiene`, `status`, `dispose`).
- **Schema:** generic fallback keys are broad (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`), so `herdId`, `cohortId`, `animalIds`, `quantity` reach the handlers.
- **Handler:** layered router claims feed/water/collect first; other actions fall through to husbandry/follow-up/depth layers, returning `null` to delegate.
- **Engine mutation:** reserve drawdown, litter/brooder stamps, egg inventory accrual, predator/install state, health penalties on missed chores.
- **Night caller:** `advanceSpeciesChoresNight` and `advancePredationNight` in `runNightDomainPasses` (`labor-system.ts`).
- **Observation:** care-due reasons, `HUSBANDARY`/chore alerts with enabling tools; `assertPredationState` invariant at commit.
- **Ledger/NAV:** feed/bedding purchases post at input delivery; egg inventory carries quality multipliers into sale.

## What works

Every advertised chore has a real handler and most have a Night consequence (litter decay, brooder expiry, missed-chore health penalties). Predation controls are state-mutating and invariant-checked. Direct chores are bounded by a per-phase chore count rather than silently consuming scheduler slots, which matches the docs.

## What is broken or missing

The care surface is split across four tool names with overlapping aliases, and the advertised `MANAGE_LIVESTOCK_ACTIONS` enum is wider than the shared handler table; an agent must know which layer owns which action. `check_brooder` readings expire at Night when older than the chore interval, so a skipped day can leave a hidden penalty until the next observation. No persona-specific care-cost total is published.

## Fix

Emit a single `poultryCare` view in `buildObservation` listing due chores with their owning tool and action, and include the `choreCount`/cap in that view. Keep the layered router but make `VALIDATION_ERROR` responses name the owning layer's tool.

## Regression scenarios

- **Positive:** feeding a layer herd reduces stored feed kg, updates care-due state and leaves a ledged input charge exactly once.
- **Negative:** a predator-control install on a herd with no predator registration returns `PRECONDITION_FAILED` with an enabling tool and no cash mutation.
