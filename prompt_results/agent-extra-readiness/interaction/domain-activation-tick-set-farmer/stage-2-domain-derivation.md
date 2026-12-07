# Stage 2: Domain derivation

Trace `activeDomains`: how the initial set is derived from scenario and state,
and whether it can grow through a live tool path.

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_observation`; any tool gated by `prerequisite` |
| Registration/availability | `hasDomain` used by the registry and dispatcher |
| Handler | `activeDomains(state)` (`src/farmbench/engine/active-domains.ts:11-35`) |
| Engine mutation | None; pure read over state |
| Scheduler/Night caller | Not applicable (dispatch and observation read it) |
| Persisted state/invariants | Derived each call from `state.livestock`, `state.apiary`, `state.machinery.machines`, `state.structures`, `extendedSystems.compliance.manureManagementPlan.initialFiledAt`, `extendedSystems.aquaculture.ponds` |
| Observation/alert | Published as `domains` (`observe.ts:3240`) |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/active-domains.ts#activeDomains`, `#hasDomain` |
| Evidence class | source-verified |

## What works

- `farm` is always active. Optional enterprises activate from state presence,
  never from a config flag, matching `lat.md/state-model.md#Active domains`.
- Because the set is recomputed on every call, an enterprise added by a real
  tool mutation is visible on the next observation with no cache to invalidate.
- `hasDomain` delegates to `activeDomains`, so tool gating and observation
  cannot disagree.

## What is broken or missing

- `activeEnterpriseDomains` is an exported alias with no live caller in
  `src/farmbench` (finding F01-2).

## Fix

Delete the alias, or route legacy callers through it explicitly.
