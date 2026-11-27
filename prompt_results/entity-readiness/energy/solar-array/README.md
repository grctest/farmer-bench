# Entity readiness audit — solar array (`solar-array`, energy)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** (conversion, metered settlement, export and NAV are real state mutations; native schema, weather observation and outage/settlement guards are defective). Economic viability: **Not profitable within one 365-day horizon** by source-derived arithmetic; no runtime season was probed.

## Persona and evidence basis

Adopted persona: one field-converted `solar` site, staged at 1 acre. Fixed seed: published run seed via `createRun`/`publishWeatherSeed`, fallback `energyWeatherSeedForState`; no dispatcher probe executed. Ruleset: `standard`. Opening scenario: canonical opening (`scenario.ts`, 10,000,000¢ cash, 40-acre F-001, 60-head layer herd). Horizon: 365 days / 4 phases. All claims are **source-verified** unless labelled **committed-artifact** (dated lat.md docs, CHANGELOG) or **historical** (prior audit reports). No claim is **runtime-probed**.

## Stage index

1. [Stage 01 — Identity and economics](stage-01-identity-economics.md)
2. [Stage 02 — Field conversion and structure](stage-02-field-conversion-structure.md)
3. [Stage 03 — Generation physics](stage-03-generation-physics.md)
4. [Stage 04 — Weather dependence](stage-04-weather-dependence.md)
5. [Stage 05 — Contract settlement](stage-05-contract-settlement.md)
6. [Stage 06 — Export meter and power](stage-06-export-meter-power.md)
7. [Stage 07 — NAV, decommission and resale](stage-07-nav-decommission-resale.md)
8. [Stage 08 — Observation and alerts](stage-08-observation-alerts.md)
9. [Stage 09 — Failure modes and recovery](stage-09-failure-modes-recovery.md)
10. [Stage 10 — Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | one entry per tool name, but provider schema omits `technology` (F-01) |
| Reachable | Partial | M/A/E phase, cash gate, staged acres reachable in text mode; native call blocked |
| Executed | Pass | dispatcher validation/normalization/idempotency → real handlers |
| Effective | Partial | solar kWh/floor/export post cash, but season-to-date solar undercounts (F-06) |
| Observable and recoverable | Partial | raw status + meter quote; no due day, floor, condition, raw `solarMjToday` (F-07, F-09) |
| Settled and durable | Partial | ledger/NAV once, but outage resets meter (F-02) and export is unguarded (F-03, F-04) |
| Repeatable and economical | Partial | year bound works; 7.5-year payback exceeds 365-day horizon |

## Top findings

- **F-01 [High]** `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` omits `technology`.
- **F-02 [High]** `power-system.ts#reportGridOutage` drops the export meter state.
- **F-03 [High]** `power-system.ts#settlePowerExport` settles while the grid is down.
- **F-06 [Medium]** `diversification.ts#settle_energy_contracts` sums solar only to the current day while wind uses 8760 h.
- **F-07 [Medium]** `observe-views.ts#buildObservationContext` publishes unadjusted `dailyWeather` as `solarMjToday`.

Solar and wind use different settlement paths: solar uses `energyKwhForDay(seasonSolarMj, …)`, wind uses `capacityKw × performanceRatio × 8760 × windMultiplier`. No runtime success is claimed.
