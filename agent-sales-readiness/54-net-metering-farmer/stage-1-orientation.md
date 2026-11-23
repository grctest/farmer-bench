# Stage 1 — Orientation

Before deciding, the agent needs to see power state, outage flags, and any export/credit term. The read surface is healthy for the outage side: `buildObservation` publishes a power block, an outage deadline, and a high-severity outage alert, and `get_power_status` is a live read tool. But there is **no export tariff or exported-kWh field anywhere**, so there is nothing net-metering-specific to perceive; and because the power seam is additive and absent by default, the whole power view is `null` until the agent opts in. [[lat.md/land-water#Farm utilities]]

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:895`) publishes an `Observation.power` block typed at `:709-714` (`gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`) and populated at `:1069-1079` from `state.extendedSystems?.power`. A live `power_outage_end` deadline is pushed at `:2644-2658`, and a high-severity `power:outage` alert with `enablingTool: 'get_power_status'` at `:2893-2901`. [[lat.md/tool-catalog#Observation and memory]]
- `get_power_status` is registered in `operationsToolEntries` (`src/farmbench/tools/registry/operations.ts:712-730`) and returns the raw `power` seam plus `available: powerAvailable(state)`; the entry array is assembled into the canonical registry at `registry.ts:152`.
- `get_grid_status` (`src/farmbench/tools/registry/observability.ts:461-466`) exists but is a **spatial raster geometry** tool (cellM, checksum, moisture) — not the electrical grid; an agent must not confuse it with grid power.

## What is broken or missing for an AI agent

- **No export/credit term is observable.** `PowerState` (`power-system.ts:9-18`) and the observation power block (`observe.ts:709-714`) contain only grid/fuel/outage fields. There is no export price, net-meter reading, credit balance, or buyback rate to surface, because the model has none (F-01).
- **Power view is null by default.** `power` is an optional additive seam (`power-system.ts:24-28`); with no outage reported and no generator installed, `buildObservation` emits `power: null` (`observe.ts:1069-1071`) and no power alert. The agent gets no hint that electricity is cost-only or that no sale path exists.
- The outage alert's `enablingTool: 'get_power_status'` is correct (`refuel_generator` is also referenced in its message at `observe.ts:2899` and exists at `infrastructure.ts:442`), but this is outage-management guidance, not a sell-side opportunity.

## How to fix

- If net metering is to exist, extend `PowerState` (`power-system.ts:9-18`) with `exportedKwh`, `exportCreditCents`, and `exportTariffCentsPerKwh`, and mirror them into `Observation.power` (`observe.ts:709-714,1069-1079`) plus a `power_export_credit` alert in `buildObservation` so the agent can perceive value before acting.
- Until then, add an explicit read-only advisory in `get_power_status` data stating that electricity is a purchased input with no export path, so an agent does not waste actions hunting a nonexistent sale tool.
- Keep `get_grid_status` documentation clear that it is spatial, not electrical, to avoid tool-name confusion.

## Evidence

Source-verified: `observe.ts:709-714,895,1069-1079,2644-2658,2893-2901`; `operations.ts:712-730`; `registry.ts:152`; `observability.ts:461-466`; `power-system.ts:9-18,24-28`. No export/credit field exists in any source file. Runtime seed-1 probe (see folder README) confirms a real 365-day run but exposes no power-sale data; no live model provider used. See also [[lat.md/tool-domains#Registry groups]].
