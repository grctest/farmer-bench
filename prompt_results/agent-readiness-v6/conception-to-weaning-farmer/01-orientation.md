# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Herd reads, inspection, growth curve and reserves are registered and expose species, age, condition, health, breeding status, gestation day, calving forecast and colostrum state, with bounded cohort/individual paging.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_herd_status` | foundation group, `*` | herd status | none | - | reads herds | herd/cohort/individual pages | - | `tools/registry/foundation.ts#herdStatus` | source-verified |
| Exposed | `manage_livestock action=inspect` | livestock group, herd-gated | `manageLivestock` | none | - | reads | all-herds when no id | - | `tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Exposed | `get_observation` | order 0, `*` | observe | none | - | - | alerts, calving due, withdrawal | - | `observe.ts:315`; `observe-views.ts:3648` | source-verified |
| Exposed | `growth_curve` | livestock group | growth read | none | - | catalog curve | weight at age | - | `livestock-growth.ts#weightAtAgeKg` | source-verified |
| Exposed | `reserves` | livestock group | reserves read | none | - | feed/water | sufficiency | - | `livestock-tick-helpers.ts#herdSufficiency` | source-verified |
| Reachable | herd ownership | `availableToolsForState` livestock gate | - | - | - | `hasDomain(state,'livestock')` | hidden before ownership | - | `tools/registry.ts#availableToolsForState` | source-verified |
| Observable | calving due | - | - | - | - | scheduled forecast | `calvingDue.dueDay` + `forecastOnly` | - | `observe-views.ts:3640-3655` | source-verified |

## Trace

- `get_herd_status` pages herds/cohorts/animals at bounded sizes and is read-only.
- Livestock mutation tools are hidden until a herd exists (`LIVESTOCK_ONLY_TOOLS`), while `sell_product` also appears for processed goods.
- Observation publishes calving due dates with a `forecastOnly` marker (`observe-views.ts:3640-3655`), withdrawal clocks (`observe-views.ts#herdWithdrawalClocks`) and sale-block detail; the sale gate remains the authority.
- `growth_curve` and reserves read the same persisted herd state the tick uses.

## Friction

Cohort/individual paging is bounded, so a very large herd requires multiple pages; no hidden block was found behind paging because the sale gate re-checks at the outlet.
