# 01 — Identity and economics

## Scope

The technology is `solar`, a field-converted photovoltaic site. Verify that
`ENERGY_TECHNOLOGIES`/`ENERGY_ECONOMICS` (900,000¢/acre capital, 120,000¢/acre
revenue) and `ENERGY_METER_PROFILES` (12 kW/acre, PR 0.8) load `solar`, that
`MAX_ENERGY_SITES = 20` bounds the record set, and that
`get_enterprise_status`/`get_power_status` expose it with state-derived values.

## Public surface

| Tool / action | Domain | Phase | Schema | Registration | Availability |
|---|---|---|---|---|---|
| `get_enterprise_status` | markets | `*` | generated (no hand-written `inputSchema`) | `diversification.ts:460` (order 136) | no `available` predicate; always on |
| `get_power_status` | operations | `*` | hand-written via `schemaWithExtraArgs('get_power_status', 'operations', { generatedKwh })` | `operations.ts:1045` (order 80) | always on |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Technology list | `ENERGY_TECHNOLOGIES = ['solar','wind']` (`diversified-enterprises.ts:95`) | source-verified |
| Economics | `ENERGY_ECONOMICS.solar = { capitalCentsPerAcre: 900_000, annualRevenueCentsPerAcre: 120_000 }` (`:99`–`:106`) | source-verified |
| Meter profile | `ENERGY_METER_PROFILES.solar = { capacityKwPerAcre: 12, performanceRatio: 0.8 }` (`:110`–`:118`) | source-verified |
| Record cap | `MAX_ENERGY_SITES = 20`; enforced in `convertFieldToEnergy` (`:870`) and `assertDiversifiedState` (`invariants-extra.ts:296`) | source-verified |
| Handler | `get_enterprise_status` builds `energyEconomics` per technology with `ENERGY_ECONOMICS[technology]`, `energyPaybackYears`, `energyNavDeltaCentsPerAcre` (`diversification.ts:490`–`:515`) | source-verified |
| Persisted state | `state.extendedSystems.diversified.energySites[]` (`DiversifiedEnterprisesState`) | source-verified |
| Observation | `get_enterprise_status.energySiteStatus[]` carries `technology`, `condition`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `decommissionLiabilityCents`, `enablingTool: 'settle_energy_contracts'` | source-verified |
| Power read | `get_power_status` exposes `exportQuote` (`powerExportQuoteCents`), `gridExportShare: ENERGY_GRID_EXPORT_SHARE`, `settlementDueDay: ENERGY_SETTLEMENT_DAYS`, `enablingTool: 'settle_power_export'` (`operations.ts:1045`+) | source-verified |
| Invariants | `assertDiversifiedState` + `assertStateInvariants` (`invariants.ts:256`) | source-verified |
| Ledger / NAV | Not applicable at this stage (see stages 02 and 07) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `solar` loads into technology/economics/meter tables with the published values | source-verified | `diversified-enterprises.ts:95-118` |
| 20-site cap bounds the record set | source-verified | `diversified-enterprises.ts:286`, `:870`, `invariants-extra.ts:296` |
| `get_enterprise_status` exposes state-derived solar economics and per-site state | source-verified | `diversification.ts:490-560` |
| `get_power_status` exposes state-derived export quote and tariff | source-verified | `operations.ts:1045-1100`, `power-system.ts:700` |
| Values are computed from live state, not caller labels | source-verified | `energyPaybackYears` reads persisted `site.lastSettledKwhGenerated` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **implementation present and state-derived**; no finding against this stage
