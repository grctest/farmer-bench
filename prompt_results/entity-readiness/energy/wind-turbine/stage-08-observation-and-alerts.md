# Stage 8 - Observation and alerts

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the status tools and observation disclose condition, capacity, contracted floor, export share, settlement due day and the enabling tool, and are deadlines/warnings raised?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| `get_enterprise_status` | Phase `*`, order 136 (`src/farmbench/tools/registry/diversification.ts:421-558`). Per site: condition, `capacityKw`, PR, `conditionFactor`, floor share, export share, `settlementDueDay: 365`, `lastSettledYearIndex`, `lastSettledWindMultiplier`, `energyWindReferenceMs`, decommission liability, `enablingTool: settle_energy_contracts` (`:476-504`). `energyWeather` gives today's wind (`:463-475`). |
| `get_power_status` | Phase `*`, order 80 (`operations.ts:874-944`): power state, `available`, generator fields, low-reserve alert, export quote, grid share, settlement day, last export day, enabling tool. |
| `buildObservation` | Diversified counts (`observe.ts:3891`), `weather.windMs`, `energyExport` sales slice when the meter is positive (`observe-views.ts:1346-1357`). |
| `solarMjToday` | This prompt's generic stage text names `solarMjToday`; for a wind site the relevant observed signal is `windMs` (field observation and `energyWeather.windMs`). The solar field is present but is not the wind resource input. |
| Alerts / deadlines | Backup-generator reserve alert only; no energy settlement deadline, no meter-standing alert, no decommission notice. |
| Exact symbols | `energySiteStatus`, `energyWeather`, `energyExport`, `lowGeneratorReserveAlert`. |

## Trace

1. Both status tools are callable in any phase and name the next settlement tool.
2. The meter is visible in `get_power_status.exportQuote` and the observation slice.
3. The applied wind multiplier is visible only after settlement (`lastSettledWindMultiplier`); the prospective multiplier and the season mean wind are not published.
4. No notice fires for an unsettled year or a standing meter.

## What holds

- Every static field is disclosed across the two status tools.
- The next enabling tool is named on both settlement paths.

## Gaps

- No deadline alert for settlement or meter standing (EN-WIN-03, EN-WIN-04).
- Dead `energyExport` disjunct (`digesterNavDeltaCents() > 0`, always false) (EN-WIN-08).
- Prospective wind multiplier not observable (EN-WIN-07/EN-WIN-12).
- Decommission liability absent from `buildObservation` (folded into EN-WIN-11).

## Finding links

EN-WIN-03 (Medium), EN-WIN-04 (Medium), EN-WIN-07 (Low), EN-WIN-08 (Low), EN-WIN-12 (Low).
