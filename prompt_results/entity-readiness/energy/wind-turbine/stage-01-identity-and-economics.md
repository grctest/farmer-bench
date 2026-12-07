# Stage 1 — Identity and economics

## Stage question

Is `wind` a real, catalog-backed technology with 1,400,000¢/acre capital, 160,000¢/acre revenue, 6 kW/acre and PR 0.35, bounded by `MAX_ENERGY_SITES`, and exposed with state-derived values?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `ENERGY_TECHNOLOGIES` includes `wind`; economics and meter profile exported. |
| Reachable | Pass | source-verified | `convert_field_to_energy` enum admits `wind`. |
| Executed | Pass | source-verified | Constants are read on conversion. |
| Effective | Pass | source-verified | Capital/revenue/capacity stored on the site. |
| Observable | Pass | source-verified | `energyEconomics.wind` and `energySiteStatus`. |
| Settled & durable | Pass (identity) | source-verified | Site persists in diversified state. |
| Repeatable | N/A | — | Static catalog. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Wind capital 1,400,000¢/acre, revenue 160,000¢/acre | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` (line 91) | source-verified | Exact. |
| Wind 6 kW/acre, PR 0.35 | `#ENERGY_METER_PROFILES` (line 102) | source-verified | Exact. |
| `MAX_ENERGY_SITES = 20` | line 259; enforced line 594 | source-verified | Confirmed. |
| Agent sees it | `src/farmbench/tools/registry/diversification.ts` lines 454-505 | source-verified | Economics and per-site status. |
| Power status | `src/farmbench/tools/registry/operations.ts#get_power_status` | source-verified | State-derived. |

## Trace

`convert_field_to_energy` (technology `wind`) → `isEnergyTechnology` → `convertFieldToEnergy` → `ENERGY_ECONOMICS.wind` → `ENERGY_METER_PROFILES.wind` → `EnergySite{technology:'wind', capacityKw, performanceRatio}` + structure → `get_enterprise_status`.

## Source-verified specifics and gaps

- Catalog values match the prompt exactly. No gap in this stage.
