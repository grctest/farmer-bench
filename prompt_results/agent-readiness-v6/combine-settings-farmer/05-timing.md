# Stage 5 - Timing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_work_windows`, harvest order |
| Reachable | Pass |
| Executed | Pass (source) - work window gate consulted at booking |
| Effective | Pass (source) - moisture, frost and shatter losses priced |
| Observable/recoverable | Pass - `WORK_WINDOW_CLOSED` with reason and enabling tool |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Harvest window gate for an order | `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | SV |
| Field-work refusal code is `WORK_WINDOW_CLOSED` with reasons | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | SV |
| Trafficability has frozen and wet gates | `src/farmbench/engine/soil.ts#isTrafficable` | SV |
| Frost harvest gate requires override | `src/farmbench/engine/weather.ts#frostHarvestGate` | SV |
| Moisture-coupled loss | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | SV |
| Operator skill prices harvest | `src/farmbench/engine/workforce.ts#workerSkillFactor` | SV |

## Trace

- Tool: `harvest_field`.
- Availability: open window, trafficable, mature.
- Handler mutation: lot quantity/quality.
- Night: work-window caching.
- Persisted state: cached work window for the upcoming day.
- Observation: alerts and reasons.
- Ledger/NAV: harvest costs.
- Rejection/recovery: queued order revalidates on activation.

## Notes

The window gate is state-derived; caller forecasts do not override the harvest frost gate (`lat.md/crop-operations.md`).
