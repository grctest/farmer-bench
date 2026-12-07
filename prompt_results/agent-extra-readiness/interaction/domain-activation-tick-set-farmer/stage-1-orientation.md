# Stage 1: Orientation

Do observation tools surface the current active domains and the enterprise
activations available before the agent acts?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_observation` (`src/farmbench/tools/registry/observe.ts`), `get_action_capacity` |
| Registration/availability | Always registered; no prerequisite |
| Handler | `buildObservation` (`src/farmbench/engine/observe.ts`) |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Reads `FarmState`; no write |
| Observation/alert | `domains: activeDomains(state)` and `capabilities: domainCapabilityMap(state)` are in the observation payload (`observe.ts:3240-3241`); `systems` names are also published (`observe.ts:3242`) |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/active-domains.ts#activeDomains` |
| Evidence class | source-verified |

## What works

- The agent sees the active-domain list, the capability report, and the system
  names in the same observation, so it can compare domains and tick systems
  before and after an activation.
- Activation tools are not hidden behind a prerequisite: `buy_livestock`
  (`tools/livestock/livestock.ts:100-107`), `manage_bees`
  (`tools/livestock/apiary.ts:46-53`) and `buy_machine`
  (`tools/registry/machinery.ts:820`) have no `prerequisite`, so an agent can
  discover and call them from an empty enterprise.
- Tools that require an enterprise do declare it: `availableToolsForState`
  filters on `tool.prerequisite` via `hasDomain`
  (`tools/registry.ts:757-762`), and a rejected call returns the active domains
  plus an enabling tool (`runner/dispatcher.ts:1175-1194`).

## What is broken or missing

- The capability report is not a reliable orientation signal: it omits `farm`
  and `bees`, which `activeDomains` can return (see stage 3 and findings).

## Fix

Include every domain `activeDomains` can emit in `domainCapabilityMap`, or
derive the map from the same list and add per-domain evidence.
