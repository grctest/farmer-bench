# 08 — Observation and alerts

## Stage verdict

**Partially functional** (source-verified). `get_enterprise_status` and
`get_power_status` disclose condition, capacity, contracted floor, export share,
settlement due day and the enabling tools. `buildObservation` and `solarMjToday`
exist, but the per-tick observation does not raise a settlement deadline or
disclose site condition/floor/due day, and there is no alert before year-end.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Site status tool | `get_enterprise_status` (always available): `energySiteStatus[]` with condition, capacityKw, PR, conditionFactor, floor share, export share, due day, last-settled stamps, decommission, `enablingTool: 'settle_energy_contracts'` | source-verified |
| Weather readout | `energyWeather.solarMjToday` / `windMs` from `regimeWeatherForDay`; `settlementDays`; `enablingTool` | source-verified |
| Power status tool | `get_power_status` (operations.ts:1045) returns `powerExportQuoteCents`: exportable kWh, tariff, credit, export share, `gridDown`, `enablingTool: 'settle_power_export'` | source-verified |
| Observation | `buildObservation` includes `diversified.{energySites, energySiteFieldIds, energyQuotes}`, weather `solarMj`/`windMs`, field `solarMjToday`; `salesView.energyExport` only when exportable kWh > 0 or digesters exist | source-verified |
| Deadline alert | no alert/notice path for day 365 energy settlement prior to the Night auto-pass; `ENERGY_AUTO_SETTLED` is emitted after the fact by `settleEnergyAtYearEndNight` | source-verified |
| Field weather | `observe-views.ts:5695` `solarMjToday: weatherView.solarMj` inside the field projection; `projectWeatherView` uses the regime-resolved day | source-verified |
| Committed tests | `tests/unit/energy-fixes-weather.test.ts` ("site status publishes condition, shares and the settlement due day") | committed-artifact |

## Trace

`buildObservation` (observe.ts) → `projectFields` (observe-views.ts) — the field
projection carries `solarMjToday` from the regime-resolved daily weather. The
same observation's `diversified` block lists the count, field ids and conversion
quotes; the `salesView.energyExport` slice is only built when the meter has
exportable kWh or a digester exists.

`get_enterprise_status` is the full state-derived readout: it resolves each
site's backing structure, computes `conditionFactor`, and publishes `settlementDueDay: 365`,
`contractedFloorShare`, `gridExportShare`, and the enabling tool.

## Gaps

- **EN-WIN-03 (Medium)**: no proactive deadline alert or `buildObservation`
  cue for the day-365 settlement. Before settlement the agent must call
  `get_enterprise_status` deliberately; the observation lists no due day,
  condition, floor or share.
- **EN-WIN-04 (Medium)**: the meter receivable surfaces only in
  `salesView.energyExport`; there is no explicit "settle export" alert.
- **EN-WIN-09 (Low)**: `get_enterprise_status` always advertises
  `settle_energy_contracts` even when all sites are settled for the year.
- The `energyQuotes` block in observation exposes `paybackYears` from the
  advisory economics, not the site's metered payback (see EN-WIN-05).
