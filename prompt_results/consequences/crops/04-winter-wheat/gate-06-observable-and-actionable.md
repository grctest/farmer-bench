# Gate 6 - Observable and actionable (winter wheat)

**Verdict: Pass with one gap.** Vernalization, horizon, sprout, disease and wet-bin alerts exist with resolving tools; there is no carryover alert for an unharvested wheat stand.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_spray_stop_status`, `manage_harvest`, `manage_storage`, `manage_bees`, `season --days 730`. |
| Registration and availability predicate | State-derived observations from `tick.ts#runTick` / `observe.ts#buildObservation`. |
| Handler | `observe-views.ts` (:617-640 vernalization readout, :2759), `tools/registry/observability.ts` (:1036-1120), `observe-alerts.ts` (:1262-1320). |
| Engine mutation | Alerts do not mutate. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` notices. |
| Persisted state | Chill hours, infection pressure, leaf wetness, lot moisture/holding, window ordinals. |
| Observation/alert | `vernalizationProgress`/`vernalizationSatisfied`/`vernalizationDiagnosis` with `get_field_status`; `harvestWindowRunDays`, `requiresMultiYear`, `HARVEST_OUTSIDE_HORIZON` with `season --days 730`; sprout risk with `manage_harvest`; infection alert with `get_spray_stop_status`; bloom spray with `spray_field`; wet/silo notices (`manage_storage`). |
| Recovery action | Extend horizon, spray, dry, replant, terminate. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV settlement | n/a. |
| Exact source symbols | `observability.ts` :1036-1100; `observe-views.ts#vernalizationReadout` (:617); `observe-alerts.ts#environmentalReadinessAlerts` (:1078). |
| Evidence class | source-verified. Runtime not re-probed. |

## Gap

The unharvested-marker alert (`observe-alerts.ts` :1092-1105) never fires for winter wheat: wheat has no entry in `UNHARVESTED_HISTORY_MARKERS`, and the marker path requires a yield-less history row that no production writer creates. A terminated stand is invisible entirely.
