# Stage 8 - Observation and alerts

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do `get_enterprise_status`, `get_power_status`, `buildObservation` and `solarMjToday` disclose condition, capacity, contracted floor, export share, settlement due day and the next enabling tool, and are deadlines/warnings actually raised?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `get_enterprise_status` | Phase `*`, order 136 (`src/farmbench/tools/registry/diversification.ts:421`). Per site: `id`, `fieldId`, `technology`, `condition` (structure), `capacityKw`, `performanceRatio`, `conditionFactor`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay`, `lastSettledYearIndex`, `lastSettledWindMultiplier`, `energyWindReferenceMs`, `decommissionLiabilityCents`, `enablingTool: settle_energy_contracts` (`:476-504`). Also `energyWeather` (today's solar/wind), `energyEconomics`, `decommissionLiabilityCents`, `standalonePowerSurplus` (advisory), and the raw `diversified` record. |
| `get_power_status` | Phase `*`, order 80 (`src/farmbench/tools/registry/operations.ts:874`). `power`, `available`, generator fields, switch conditions, low-reserve alert, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, outage hazard, last Night executions, `enablingTool: settle_power_export`, standalone surplus. |
| `buildObservation` | `diversified` counts (events/sites/digesters) (`src/farmbench/engine/observe.ts:3891`), `weather.solarMj`, sales slice `energyExport` when the meter is positive (`observe-views.ts:1346-1357`, typed `observe.ts:2069`). |
| `solarMjToday` | Field observation property `solarMjToday: weatherView.solarMj` (`observe-views.ts:3043`; type `observe.ts:1115`). |
| Alerts / deadlines | `lowGeneratorReserveAlert` for backup fuel; no settlement-deadline notice, no meter-standing deadline, no decommission due notice. Profit-opportunities advertises `convert_field_to_energy` and (when the meter is positive) `sell_power_export`, otherwise `settle_energy_contracts` (`profit-opportunities.ts:1044-1054`). |

## Trace

1. In M/A/E and R phases an agent can call both status tools; the per-site row names the enabling tool for the next settlement.
2. The export meter is visible in `get_power_status.exportQuote` and in the observation `energyExport` slice, whose enabling tool is `settle_power_export`.
3. `solarMjToday` is a per-field weather projection, not an enterprise readout; the enterprise-level equivalent is `energyWeather.solarMjToday`.
4. No code path emits a notice when a site is unsettled at year end or when a meter has stood positive for many days.

## What holds

- Every requested static field is disclosed somewhere on the two status tools: condition/capacity/PR/floor/export share/due day (enterprise), export price/share/due day/meter quote (power).
- The next enabling tool is named on both settlement paths.
- `solarMjToday` is present in field observation and in the enterprise weather block.

## Gaps

- **No deadline alert.** `settlementDueDay: 365` is published but never enforced or warned; an agent gets no notice that a year's contract is about to be forfeited. EN-SOL-03.
- **No meter-standing alert** beyond the passive slice. EN-SOL-04.
- **Dead disjunct.** `energyExport` is gated `exportableKwh > 0 || digesterNavDeltaCents() > 0`, but `digesterNavDeltaCents()` is exactly `1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0`, so the second condition is always false and a digester-only farm gets no energy export slice. EN-SOL-07.
- **Decommission liability is not in `buildObservation`** (only in `get_enterprise_status`). Low; folded into EN-SOL-10.
- The prompt's symbol path `src/farmbench/engine/observe-views.ts#solarMjToday` names a property, not an exported symbol; recorded in `verification.md`.

## Finding links

EN-SOL-03 (Medium), EN-SOL-04 (Medium), EN-SOL-07 (Low), EN-SOL-10 (Low).
