# Stage 1 — Orientation

Persona step: before the pivot, read the active domains, capabilities and current farm plan.

## Source-verified

- `activeDomains(state)` (`src/farmbench/engine/active-domains.ts#activeDomains`, lines 11–35) derives domains from state presence: `farm` always, `livestock` on non-empty herd, `apiary` + `bees` on colonies, `machinery` on machines, `storage` on structures, `manure` on a filed MMP `initialFiledAt`, `aquaculture` on pond count.
- `domainCapabilityMap` (49–107) reports `{domain, enabled, present, note}` for livestock, apiary, machinery, storage, manure, aquaculture and `extendedSystems`; `hasDomain` (6–8) simply delegates to `activeDomains`.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:2441`) sets `domains: activeDomains(state)`. `get_observation` (`tools/registry/observe.ts#observeToolEntries`) exposes it; `get_farm_plan_status` (`tools/registry/farm-plan.ts:103`) reports `plans` and `current: latestFarmPlan(state)`.
- `get_action_capacity` (`tools/registry/scheduler.ts:176`) and `get_machinery_status` (`tools/registry/machinery.ts:694`) expose capacity/fleet; `TOOL_REGISTRY` includes all four pivot tools (`tools/livestock/livestock.ts#buy_livestock:99`, `tools/livestock/apiary.ts#manage_bees:45`, `tools/registry/machinery.ts#buy_machine:864`, `tools/registry/leases.ts#buy_land:502`).

## Runtime probe (seed 1)

Opening `get_observation` reported `domains: [farm, livestock, machinery, storage]`, `noticeCount: 0`, `opportunities: 8`. `get_farm_plan_status` before filing showed no plans (source: `extendedSystems.farmPlan` absent; probe printed `plans 0`).

## What works / what is broken

- **Works**: all four concrete pivot tools are registered and observable; active domains are visible before action.
- **Broken / missing**: the status view reports `activeDomains` but not `domainCapabilityMap` — the agent cannot distinguish intentionally absent seams from misconfigured ones without out-of-band knowledge. There is no "current plan" slice inside `Observation` itself (only a separate tool), so an agent reading a single observation cannot see the baseline it is supposed to re-baseline.
- **Fix**: add `capabilities: domainCapabilityMap(state)` and `farmPlan: latestFarmPlan(state)` to `Observation` in `src/farmbench/engine/observe.ts#Observation` (additive optional fields), populated in `buildObservation`; keep `get_farm_plan_status` unchanged for compatibility.
