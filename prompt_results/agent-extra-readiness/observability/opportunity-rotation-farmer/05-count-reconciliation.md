# 05 — Count reconciliation

**Question:** does the doc's stated number of opportunities match the number the source shows?

**Outcome:** **The cap matches (doc "up to eight" = `MAX_OBSERVED_OPPORTUNITIES = 8` = 8 observed).** What is missing is any count of what was dropped: the observation exposes no `opportunityCount`/`opportunitiesDropped`, while `get_profit_levers` returns 42 visible levers and a 63-row catalog report on seed 1.

## Contract (documented)

- `lat.md/tools.md#Observations` — "A bounded `opportunities` list (up to eight, capped by `MAX_OBSERVED_OPPORTUNITIES`) … The `get_profit_levers` tool publishes the full validated lever list, optionally narrowed by `focus`, rather than this truncated observation slice."
- `lat.md/tools.md#Observations` — "Every published lever id has an explicit relevance case enforced by `assertOpportunityRelevanceCoverage`, so no lever is permanently starved."
- `lat.md/enterprise-economics.md:65` — "`opportunityAvailabilityReport` explains why each is or is not available on the current farm."

## Source trace (with live callers)

- `MAX_OBSERVED_OPPORTUNITIES = 8` — `src/farmbench/engine/observe.ts:197`; applied in `selectObservedOpportunities` (`:982`, `:986`).
- `Observation.opportunities?: readonly OpportunityObservation[]` — `src/farmbench/engine/observe.ts:3867`; element shape `{id, tool, label, requires, enablingTool?}` at `:3197-3204`. There is no count/dropped/truncated field anywhere in the type.
- `buildObservation` writes the slice at `observe.ts:5999`; it does not publish `visibleOpportunities.length` or `slice.length`.
- `assertOpportunityRelevanceCoverage` — `profit-opportunities.ts:1023`; executed at module load (`:1042`). It asserts the published lever id set equals the relevance case set; it does not assert slice membership.
- `opportunityAvailabilityReport` — `profit-opportunities.ts:749`, returns `{id, available}` rows only (no reason / enabling tool), contradicting the "explains why" wording.
- `get_profit_levers` — `profit-levers.ts:42-45`: `levers = visibleValidatedProfitOpportunities(state)` (visible list), plus `opportunityReport = fullOpportunityReport(state)` (63 rows).

## Observed evidence (`seed 1`)

- `get_observation`: `opportunities.length === 8` (matches the doc's "eight").
- `get_profit_levers`: `levers.length === 42`, `opportunityReport.length === 63`.
- Observation has no count/dropped field, so an agent cannot tell whether 8 means "8 total" or "8 of 42".
- Relevance coverage assertion passes; all 63 ids have a case (`test-verified`).
- Availability-row shape is `{ id, available }` with no reason; the only explanation is the static `requires` string. On day 1, `pond` and `energy` read `available: true` even though the advertised tool fails (`FIELD_NOT_OWNED` / `INSUFFICIENT_CASH`).

## Findings

- **What works:** the stated 8-cap is exact and matches source and probe; `get_profit_levers` gives the complete visible list and the complete 63-row catalog, so the information is discoverable if the tool is called.
- **Broken / missing:**
  1. No observation count reconciliation; the sliced list is silent about the 34 visible levers that were dropped.
  2. "No lever is permanently starved" does not follow from relevance-case coverage; the 8-slot cap + catalog tie-break still starves tail levers (see 04).
  3. `opportunityAvailabilityReport` does not "explain why" — it is a bare boolean.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`.

## Fix pointers

- **F-04** in [findings-and-fixes.md](findings-and-fixes.md): add `opportunityCount` and `opportunitiesDropped` to `Observation` (computed at `observe.ts:5999`), and add the `get_profit_levers` hint when `opportunitiesDropped > 0`.
- **F-03**: extend `opportunityAvailabilityReport` rows with `reason` and `enablingTool` (and make `available` mirror the handler preflight).

