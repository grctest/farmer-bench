# 08 — Observation and alerts

## Scope

Verify `get_enterprise_status`, `get_power_status`, `buildObservation` and
`solarMjToday` disclose condition, capacity, contracted floor, export share,
settlement due day and the next enabling tool (`settle_energy_contracts`,
`sell_power_export`).

## Public surface

| Tool / read | Domain | Phase | Discloses |
|---|---|---|---|
| `get_enterprise_status` | markets | `*` | `energySiteStatus[]`, `energyEconomics`, `energyWeather`, `energyShortfallNote`, `decommissionLiabilityCents` |
| `get_power_status` | operations | `*` | `exportQuote`, `gridExportShare`, `settlementDueDay`, `enablingTool: settle_power_export` |
| `buildObservation` | (reporting) | — | `diversified` (counts/fieldIds/quotes), `energyExport` (meter, tariff, share, enabling tool), `weather.solarMj`, field `solarMjToday` |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Per-site status | `get_enterprise_status.energySiteStatus[]` exposes `condition`, `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `decommissionLiabilityCents`, `enablingTool: 'settle_energy_contracts'` (`diversification.ts:530-560`) | source-verified |
| Day weather | `get_enterprise_status.energyWeather = { day, solarMjToday, windMs, settlementDays: 365, source:'weatherForRunDay', enablingTool:'settle_energy_contracts' }` (`diversification.ts:517-528`) | source-verified |
| Power read | `get_power_status` exposes `exportQuote` (`powerExportQuoteCents`) and `enablingTool: 'settle_power_export'` (`operations.ts:1045-1100`) | source-verified |
| Observation · diversified | `buildObservation.diversified = { events, energySites, digesters, energySiteFieldIds, energyQuotes[0..7] }` (`observe.ts:6380-6410`) | source-verified |
| Observation · export | `buildObservation.energyExport` when meter > 0 or digester exists: `exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `exportSharePct`, `enablingTool` (`observe-views.ts:2634-2678`) | source-verified |
| Observation · solar | per-field `solarMjToday` (`observe-views.ts:5695`); top-level `weather.solarMj` | source-verified |
| Observation · alert | **none** for a due/unsettled energy year (`observe-alerts.ts` has no energy branch) | source-verified |
| Notice | `ENERGY_AUTO_SETTLED` emitted by the year-end Night pass (`systems.ts:193-206`) | source-verified |

## Gaps

- `buildObservation.diversified` exposes only counts, field ids and a conversion
  quote. Per-site `condition`, `capacityKw`, contracted floor, export share,
  due day and the `settle_energy_contracts` enabling tool are only in
  `get_enterprise_status`, not in the observation that the agent sees each
  round. **SO-06** (Low).
- `energyQuotes` in observation includes fields that cannot be converted
  (`ALREADY_CONVERTED`/`FIELD_OCCUPIED`/`FIELD_HAS_CROP`). **SO-07** (Low).
- Observation's `energyExport` sets `exportSharePct = 50` but arithmetic lives
  in state (`powerExportQuoteCents`), so it cannot disagree with settlement.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `get_enterprise_status` discloses condition, capacity, floor, export share, due day, enabling tool | source-verified | `diversification.ts:530-560` |
| `get_power_status` discloses export quote, share, due day, enabling tool | source-verified | `operations.ts:1045-1100` |
| `buildObservation` discloses counts, field ids, conversion quotes and export meter/tariff/share | source-verified | `observe.ts:6380-6410`, `observe-views.ts:2634-2678` |
| `solarMjToday` is exposed per field and in enterprise status | source-verified | `observe-views.ts:5695`, `diversification.ts:522` |
| No proactive settlement-due alert exists | source-verified | `observe-alerts.ts` search |
| Year-end auto-settlement notice exists | source-verified | `systems.ts:193-206` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **state reads are complete in `get_enterprise_status`; observation
  coverage is thin** — SO-06 and SO-07 (both Low)
