# Stage 1 — Identity and economics

## Stage question

Is `solar` a real, catalog-backed energy technology with the published per-acre economics and meter profile, bounded by `MAX_ENERGY_SITES`, and exposed to the agent with state-derived values?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES` are exported and consumed by the tool layer. |
| Reachable | Pass | source-verified | `convert_field_to_energy` is registered once in phase `M/A/E`; identity is read through `get_enterprise_status`. |
| Executed | Pass | source-verified | Constants are used in `energyConversionQuote` and `convertFieldToEnergy`, not merely declared. |
| Effective | Pass | source-verified | Capital and annual revenue are read from the catalog on conversion. |
| Observable | Pass | source-verified | `energyEconomics` and `energySiteStatus` are published by `get_enterprise_status`. |
| Settled & durable | Pass (identity only) | source-verified | Site record persists on `extendedSystems.diversified.energySites`; NAV settled in stage 7. |
| Repeatable | N/A | — | Identity constants are static. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Technologies are exactly solar and wind | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` (line 80) | source-verified | Confirmed. |
| Solar capital 900,000¢/acre, revenue 120,000¢/acre | `#ENERGY_ECONOMICS` (line 90) | source-verified | Confirmed exactly. |
| Solar 12 kW/acre, PR 0.8 | `#ENERGY_METER_PROFILES` (line 101) | source-verified | Confirmed exactly. |
| Site cap 20 | `#MAX_ENERGY_SITES` (line 259) | source-verified | Confirmed; enforced in `convertFieldToEnergy` (line 594). |
| `solar` validates as a technology | `#isEnergyTechnology` (lines 351-353) | source-verified | Confirmed; handler maps an unknown value to `VALIDATION_ERROR` (line 233). |
| Agent sees economics | `src/farmbench/tools/registry/diversification.ts` `energyEconomics` (lines 454-463) | source-verified | Includes payback and NAV delta per acre. |
| Agent sees site state | same file, `energySiteStatus` (lines 477-505) | source-verified | Condition, capacity, PR, condition factor, floor, export share, due day. |
| Power status is state-derived | `src/farmbench/tools/registry/operations.ts#get_power_status` (lines 822-893) | source-verified | Reads `state.extendedSystems.power` and `powerExportQuoteCents(state)`. |

## Trace

Public tool `convert_field_to_energy` → registry entry `diversification.ts` (order 131) → input schema permits `technology` enum `[...ENERGY_TECHNOLOGIES]` → handler `isEnergyTechnology` → `convertFieldToEnergy` → `ENERGY_ECONOMICS[technology]` and `ENERGY_METER_PROFILES[technology]` → persisted `EnergySite` and `structures[]` entry → observation via `get_enterprise_status` `energySiteStatus` → NAV via the structures bucket (stage 7).

## Source-verified specifics and gaps

- The catalog values match the prompt exactly (source-verified).
- `MAX_ENERGY_SITES` bounds energy sites; digesters use a separate count with an effectively-single-record build guard.
- No gap in this stage.
