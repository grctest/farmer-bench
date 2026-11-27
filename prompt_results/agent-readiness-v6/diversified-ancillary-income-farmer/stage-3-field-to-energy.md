# Stage 3 — Field-to-energy

Stage verdict: **Fully functional by source**.

## Scope

`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`; eligibility, capital/NAV, crop exclusion, weather revenue, annual idempotency, decommission liability.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`; eligibility, capital/NAV, crop exclusion, weather revenue, annual idempotency, decommission liability. | source-verified |
| Reachable | All four tools registered once in diversification.ts; `settle_power_export` is explicitly documented as an alias of canonical `sell_power_export` and shares one engine (lines 245-353). | source-verified |
| Executed | Alias and canonical tool both point at `power-system.ts#settlePowerExport`; response names `canonicalTool`/`aliasTool`. | source-verified |
| Effective | `convertFieldToEnergy` sets `field.energyUse` and a structure; `settleEnergyContracts` derives weather revenue; `settlePowerExport` uses the state meter and `powerExportQuoteCents`. | source-verified |
| Observable/recoverable | Power status and enterprise status expose sites, meter and decommission liability. | source-verified |
| Settled/durable | Capital/structure and weather-derived revenue post once; decommission payable enters liabilities (F18-01 on retirement). | source-verified |
| Repeatable/economical | Convert an eligible field, settle the annual contract and export metered power once; assert capital, revenue and no crop stand on the field. / Settle twice in one year or call both export aliases; assert `ALREADY_SETTLED`/idempotent result with one cash posting. | source-verified |

## Complete trace

- **Public tool / action and schema:** `convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`/`settle_power_export`; eligibility, capital/NAV, crop exclusion, weather revenue, annual idempotency, decommission liability.
- **Registration and availability predicate:** All four tools registered once in diversification.ts; `settle_power_export` is explicitly documented as an alias of canonical `sell_power_export` and shares one engine (lines 245-353).
- **Handler:** Alias and canonical tool both point at `power-system.ts#settlePowerExport`; response names `canonicalTool`/`aliasTool`.
- **Engine mutation:** `convertFieldToEnergy` sets `field.energyUse` and a structure; `settleEnergyContracts` derives weather revenue; `settlePowerExport` uses the state meter and `powerExportQuoteCents`.
- **Scheduler / Night caller:** No manual double settlement: both export names share the same annual idempotency marker.
- **Persisted state and invariants:** Energy fields are excluded from crop development; `assertDiversifiedState` validates sites and meters.
- **Observation / alert:** Power status and enterprise status expose sites, meter and decommission liability.
- **Ledger / NAV / settlement:** Capital/structure and weather-derived revenue post once; decommission payable enters liabilities (F18-01 on retirement).

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy; src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts; src/farmbench/engine/power-system.ts#settlePowerExport; src/farmbench/engine/power-system.ts#powerExportQuoteCents; src/farmbench/tools/registry/diversification.ts#diversificationToolEntries.

## Positive path

Convert an eligible field, settle the annual contract and export metered power once; assert capital, revenue and no crop stand on the field.

## Negative / guard path

Settle twice in one year or call both export aliases; assert `ALREADY_SETTLED`/idempotent result with one cash posting.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
