# Stage 7 - Feedback

## Contract

After the agent acts, the opportunity feed should update to reflect the new
state.

## What works (source-verified)

- Relevance and availability are pure functions of `FarmState`
  (`profit-opportunities.ts:502-960`), and the observation is rebuilt for every
  new state object (`cachedObservation` is identity-keyed,
  `observe.ts:741-760`). Any state mutation from the action therefore
  re-evaluates the lever set on the next observation.
- Concrete feedback loops exist in the relevance cases: `value_added_batch`
  appears once a line exists (782-783), `land_enterprise` once an enrollment
  exists (791-795), `forage` once a forage stand exists (801-808).
- The dispatcher commits tool results transactionally, so a rejected action
  leaves the previous state and therefore the previous opportunity view
  (`lat.md/tools.md#Dispatcher sessions`).

## What is broken or missing

- There is no explicit "resolved/consumed" marker on a lever: after acting, the
  lever may stay visible with the same id and a different relevance, so the
  agent cannot tell whether its action changed the lever or not from the
  opportunity row alone.
- The prompt-level observation is seedless (`providers/prompt.ts:520`), so any
  seed-dependent feedback (weather-driven levers) is computed from neutral
  inputs in the inline view.
- No test asserts that acting on a lever changes the visible set (content
  search over `tests/` for `selectObservedOpportunities` finds nothing).

## Evidence

| Claim | Source |
| --- | --- |
| Pure state functions | `profit-opportunities.ts:502-960` |
| Identity-keyed cache | `observe.ts:741-760` |
| Relevance feedback cases | `profit-opportunities.ts:782-808` |
| Seedless inline view | `providers/prompt.ts:520` |

Live feedback round-trip: **not re-probed**.
