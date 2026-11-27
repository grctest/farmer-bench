# Stage 2 — Domain derivation

Trace `activeDomains` to see how the initial set is derived and whether it can grow through a live tool path.

## What the design promises

`lat.md/state-model.md#Active domains` states that optional enterprises activate from state presence, not configuration flags, and names `src/farmbench/engine/active-domains.ts#hasDomain` and `#activeDomains` as the resolvers. `lat.md/architecture.md#Rulesets and comparability` requires that enterprise changes never perturb the system set.

## What the code actually does

`activeDomains` (`src/farmbench/engine/active-domains.ts:11-35`) is a pure derivation over `FarmState`. It starts with `['farm']` and appends a **closed eight-value vocabulary** based on state presence:

| Domain | Predicate (`active-domains.ts`) |
|---|---|
| `livestock` | `state.livestock.length > 0` (`:13`) |
| `apiary`, `bees` | `state.apiary.length > 0` (`:16-17`) |
| `machinery` | `state.machinery.machines.length > 0` (`:19`) |
| `storage` | `state.structures.length > 0` (`:22`) |
| `manure` | `initialFiledAt !== undefined` (`:25-30`) |
| `aquaculture` | `ponds.length > 0` (`:31-33`) |

There is no stored domain set to mutate: the "set" is recomputed on every call. Growth is therefore possible only through real state presence written by tools — there is no config flag to flip. That part of the contract is genuine.

`hasDomain` (`:6-8`) simply delegates to `activeDomains(...).includes(domain)`, so its liveness follows the same derivation. Live callers are real:

- `src/farmbench/engine/observe.ts:1223` — `domains: activeDomains(state)` in the agent observation.
- `src/farmbench/runner/dispatcher.ts:1067,1075` — prerequisite gate and rejection payload.
- `src/farmbench/tools/registry.ts:482,490` — `availableToolsForState` filtering.
- `src/farmbench/engine/observe.ts:1987` — capability alerts.

## What the seed-1 probe shows

Opening state already contains **1 herd, 10 machines and 6 structures**, plus `extendedSystems`. Consequently the opening domain set is already:

```
["farm", "livestock", "machinery", "storage"]
```

That is derived from `buildStartingState` (`src/farmbench/engine/scenario.ts`), which seeds the canonical opening farm; the run config is applied additively by `applyRunConfigToState` (`facade.ts:139-141`). The seed-1 observation carries the same four domains.

Growth through live tools was observed only for apiary:

| Checkpoint | `activeDomains` |
|---|---|
| Opening | `farm, livestock, machinery, storage` |
| After `buy_livestock` (OK, +1 herd) | `farm, livestock, machinery, storage` — **unchanged** |
| After `manage_bees establish` (OK, +1 colony) | `farm, livestock, apiary, bees, machinery, storage` — **grew** |
| After `buy_machine` (OK, +1 machine) | `farm, livestock, apiary, bees, machinery, storage` — **unchanged** |

The mid-season probe repeats this at day 181: baseline and pivot both start at `farm, livestock, machinery, storage`; apiary establishment at day 181 adds `apiary, bees`; a second enterprise (used `row_hoe`) changes nothing further.

## What is broken or missing

The lens's user story — "add an enterprise, observe the domain set grow" — holds only for apiary/bees, manure and aquaculture. Two of the three persona actions (`buy_livestock`, `buy_machine`) are legitimate new enterprises but leave the observable set unchanged because the canonical opening already activates those categories. An agent that treats `Observation.domains` as a per-enterprise activation ledger will conclude its purchases "did nothing" even when they settled real cash (Stage 4). The field is a coarse category tag, not an activation event.

This is a documentation/observability mismatch rather than a derivation crash: the predicate itself correctly reflects state presence. No published helper in this stage is dead — `activeDomains`, `hasDomain` and `activeEnterpriseDomains` all have live callers.

## How to fix

Publish an activation event rather than relying only on the category set: have each activation handler (`buyLivestock`, `manageBees` establish, `buyMachine`, pond/MMP creation) return `data.domainActivated` and append a bounded `domainActivated` notice that `buildObservation` surfaces. Alternatively, refine the vocabulary in `active-domains.ts` so distinct enterprises map to distinct tags (e.g. `dairy`, `poultry`, `value_added`, `energy`) and derive each from the specific seam. At minimum, rename the observation field to `activeDomainCategories` and document in `lat.md/state-model.md#Active domains` that already-active categories do not re-fire on expansion.
