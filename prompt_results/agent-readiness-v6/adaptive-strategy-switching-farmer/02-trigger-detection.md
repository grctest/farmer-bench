# 02 — Trigger detection

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

Follow a weather, market, program or loss signal into a decision while the relevant planting,
insurance, lease or response window is still open; check forecast confidence, event lifecycle and
rejection recovery.

## End-to-end trace

| Signal source | Public tool / action | Exact schema and registration | Availability predicate | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV |
|---|---|---|---|---|---|---|---|---|
| Weather forecast | `get_weather_forecast` | `observe.ts` order 557, `days` safe-integer 1..7 | always | `forecastWeatherWithConfidence`; clamps `availableDays = min(days, 365-day)`; `weather_premium` subscription tightens bands via `weatherSensorMultiplier` | climate system produces truth; no direct mutation | none (read) | `forecasts[].confidence` minute/max/precip/et0/solar/wind; `bandDetail: 'coarse'|'premium'`; day-365 returns `INVALID_FORECAST_WINDOW` | none |
| Climate regime | `get_climate` | `advanced-systems.ts` order 3008, no args | always | reads `state.climate.regime` | `createClimateSystem` (`systems.ts`) writes regime | `state.climate` guarded by `assertAdvancedSystemsState` | `regime`, `history`, `definition`, last update | none |
| Market signal | `manage_markets action=bid|calendar` | `market-rhythm.ts` order 51 (`enable`, `calendar`, `bid`, `weight`) | always | seeded bid/live weight reads; `enable` writes `marketRhythm` | `createMarketSystem` writes daily prices | bounded seam | `get_observation` `opportunities` relevance + `sales` | price quotes used by sale tools |
| Event lifecycle | `get_events action=summary|chains` | `events.ts` order 49 | always | `summarizeEventBreadth` computes `stage` (`onset`/`active`/past) and `magnitude` from `state.events` | `createEventSystem` records events per tick | `state.events` bounded, invariant-checked | `events` rows with `day`, `phase`, `stage`, `severity`, `affectedSystems` | event-linked levers (disaster aid, freezes) |
| Loss → claim | `report_crop_loss` / `claim_disaster_aid` | `insurance.ts`, `disaster-aid.ts` | insurance/disaster prerequisites | `reportCropLossNotice`; `evaluateDisasterAid` | `insuranceBillingNight` / aid settlement | `insurance` seam and `programsState.applications` markers | alerts `INSURANCE_CLAIM_FILED` etc. | indemnity payments and receivables |
| Alert surfacing | `get_observation` | `observe.ts` order 0 | always | `buildObservation` → `observe-alerts.ts` and `observe.ts` | reads settled state | no mutation | `alerts[]` carry `kind`, `severity`, `status`, `expiresAtTick`, `deadlineDay`, `enablingTool`, `data` | none directly |
| Rejection recovery | `validity`/dispatcher | `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` | always | invalid args return `VALIDATION_ERROR` with `issues`; unknown tool returns `UNKNOWN_TOOL`; `LIMIT_REACHED` locks the third identical failing call for the phase | n/a | state not mutated on rejection | `enablingTool` on most domain rejections | none |

## Stage assessment

- **Exposed** — pass: `get_weather_forecast`, `get_climate`, `manage_markets`, `get_events`,
  and `get_observation` are registered with phase `'*'`/`M/A/E` and no placeholder.
- **Reachable** — pass: no domain prerequisite blocks these reads/channels; forecast days are
  clamped rather than rejected at the horizon.
- **Executed** — pass: dispatcher validates args (`validateToolArgs`) before invoking.
- **Effective** — pass: forecasts and event stages are derived from the same seeded engine sources
  used by settlement (weather, events).
- **Observable and recoverable** — pass in source: alerts include `enablingTool`, `deadlineDay`,
  `expiresAtTick`; rejections are specific non-destructive result codes.
- **Settled and durable** — n/a for read-only signals; the underlying seams are invariant-checked.
- **Repeatable and economical** — loop is repeatable in source; economic outcome unverified.

## Note

The source establishes that signals are disclosed with the same dates the engine uses; it does
not prove that a fixed-seed run actually reaches profit after the pivot. See
[verification.md](verification.md) for anchor status.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: stage supported in source; economic result unverified
