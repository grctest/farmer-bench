# Stage 1 — Orientation

Before committing capital to a digester, the agent needs to see herd size, power state, digester status and the revenue terms it is buying into. The read surface is partial: `buildObservation` exposes herd head count, a digester count and structure resale values, and `get_enterprise_status` exposes the full digester record including `annualRevenueCents`, but there is no explicit `powerAvailable` boolean in the observation and the power view is `null` on a default farm. The agent can orient, but has to combine two different reads and must infer that a missing power seam means power is available.

## What works

- `HerdObservation` is `Pick<HerdState, 'id' | 'speciesId' | 'head'>` (`src/farmbench/engine/observe.ts:268`) and `Observation.herds` is populated (`:627`), so the agent can compute the same 100-head sum that the build gate uses. [[lat.md/enterprise-economics#Diversified enterprises]]
- `Observation.diversified` carries `digesters` (count) plus `events` and `energySites` counts (`src/farmbench/engine/observe.ts:650-655`), populated at `:1906,2032-2035` whenever the diversified seam exists.
- `Observation.infrastructure.structures` includes `resaleValueCents` for each structure (`src/farmbench/engine/observe.ts:704-708`, built at `:1054,1066-1068`), so the digester's 3,600,000-cent book resale is observable after construction. `finance.navCents` is also published (`:624`, populated in the observation return).
- `get_enterprise_status` (phase `*`, `src/farmbench/tools/registry/diversification.ts:223-268`) returns the live `state.extendedSystems?.diversified` record, so digester `capitalCents`, `annualRevenueCents`, `lastSettledYearIndex` and the published economics are all readable before the sale. It is registered once and reachable via `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:168`). [[lat.md/tool-catalog#Tool catalog#Info, compliance, and systems]]
- A labelled `digester` profit opportunity (`id: 'digester'`, tool `build_digester`, requires 'a qualifying herd') is published by `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:193-197,529-542`) and sliced into observations at `src/farmbench/engine/observe.ts:45,1877,1972-1979`. [[lat.md/enterprise-economics]] via [[lat.md/agent-readiness]]
- When a power seam exists, `Observation.infrastructure.power` reports `gridUp`, `cause`, `outageDaysRemaining` and `generatorFuelL` (`src/farmbench/engine/observe.ts:709-714`, built at `:1053-1080`); the dedicated `get_power_status` tool is also registered.

## What is broken or missing for an AI agent

- **No explicit power-availability signal.** `infrastructureView.power` is `null` when `extendedSystems.power` is absent (`src/farmbench/engine/observe.ts:1053-1055`), which is the default state, and `powerAvailable` is not called by `buildObservation`. The agent sees `null`, not `true`, even though the build gate will pass. The power-gate helper `powerAvailable` (`src/farmbench/engine/power-system.ts:52-57`) has production callers in `buildDigester`, automation, herd-work and security, but none in the observation path. [[lat.md/land-water#Farm utilities]]
- **Revenue terms are not in the orientation payload.** `Observation.diversified` is counts only (`:650-655,2032-2035`); the 400,000-cent annual payment and the 6,000,000-cent capital are visible only through the separate `get_enterprise_status` read. An agent that relies on `get_observation` alone cannot price the digester before building.
- **The opportunity label overstates its availability gate.** `requires: 'a qualifying herd'` (`profit-opportunities.ts:196`) but `opportunityAvailable` returns true for `livestock.length > 0 || fields.length > 0` (`:375-376`); a field-only farm with zero head is told to build a digester. The 8-item observation slice (`observe.ts:45`) may also bury it behind higher-relevance levers.
- The `enablingTool` strings in the build rejection (`buy_livestock`, `buy_automation`, `refuel_generator`; `diversified-enterprises.ts:676,686-687`) all resolve to registered tools, but no observation alert actively recommends them at the gate.

## How to fix

- Add `powerAvailable: boolean` (and a `powerUnavailableReason`) to `Observation.infrastructure.power` in `buildObservation`, populating it from `powerAvailable(state)` so `null` becomes an explicit `true` on default farms.
- Extend `Observation.diversified` from counts to include the digester `capitalCents`, `annualRevenueCents` and `lastSettledYearIndex`, or have `buildObservation` call `get_enterprise_status`-equivalent data so one read prices the enterprise.
- Tighten `opportunityAvailable` for the `digester` id to `state.livestock.reduce((t,h)=>t+h.head,0) >= DIGESTER_MIN_HEAD`, matching `buildDigester:664-665`, and raise the opportunity's relevance so it survives the 8-item slice.

## Evidence

Source-verified: `observe.ts:268,624,627,650-655,704-714,1053-1080,1877,1906,1972-1979,2032-2035`; `diversification.ts:223-268`; `registry.ts:168`; `profit-opportunities.ts:193-197,375-376,529-542`; `power-system.ts:52-57`. The seed-1 driver probe reproduced the committed baseline but does not include an observation dump of a digester farm, so no runtime observation of this seam was possible.
