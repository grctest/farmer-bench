# Stage 1 - Orientation

Persona: flower value-added farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Value-added status tool | source-verified | `src/farmbench/tools/registry/value-added-processing.ts` (`get_value_added_status`) | Reports lines, batches, spoilage, engine sale price and expected revenue |
| Postharvest status | source-verified | `src/farmbench/tools/registry/storage.ts#storageToolEntries` (`get_storage_status`) | Registered |
| Observation / profit levers / obligations | source-verified | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | Registered |
| Raw/finished lots, line ids, capacity, shelf life visible | source-verified | `get_value_added_status` handler (lines 170-230) | `shelfLifeRemainingDays`, `spoilageSharePct`, `capacityKgPerDay`, `usedTodayKg`, `resaleValueCents` |
| Next enabling tool disclosed | source-visible | value-added alerts (`src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`) | Alert lines name tools |

## Trace

- Public tool/action + schema: `get_value_added_status`, `get_storage_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`.
- Registration/availability: field_work/observe/finance reads; phase `'*'`.
- Handler: read-only projections. Engine mutation: none. Scheduler/Night: n/a.
- Persisted state/invariants: reads `extendedSystems.valueAdded`.
- Observation/alert: `valueAddedAlerts`/`postharvestAlerts`.
- Ledger/NAV: none. Repeatability: idempotent.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: read-only. Effective: yes. Observable: yes. Settled: n/a. Repeatable: yes.

Stage verdict: fully functional (source-verified).
