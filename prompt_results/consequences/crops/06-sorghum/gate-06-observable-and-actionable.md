# Gate 6 - Observable and actionable (sorghum)

**Verdict: Partial.** Drought/heat/infection/moisture/storage alerts exist with tools; no harvest-window deadline and no unharvested-sorghum alert.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_spray_stop_status`, `manage_harvest`, `manage_storage`, `get_replant_advice`, `plant_field`, irrigation tools. |
| Registration and availability predicate | State-derived observations from `tick.ts#runTick` / `observe.ts#buildObservation`. |
| Handler | `agronomy.ts#waterStressKyDiagnostics` (:202), `observe-alerts.ts#environmentalReadinessAlerts` (:1078+), `observe-views.ts` harvest-moisture view. |
| Engine mutation | Alerts do not mutate. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` notices. |
| Persisted state | Stand stress telemetry, infection pressure, lot holding, deadline observations. |
| Observation/alert | Planting deadline with `plant_field` and late tiers; Ky diagnostics (`ky`, `kyStageFallback`); infection alert with `get_spray_stop_status`; flowering-heat alert with `get_field_status`; wet/silo notices (`manage_storage`); harvest moisture/shatter view. |
| Recovery action | Irrigate, plant/replant, spray, dry, terminate. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV settlement | n/a. |
| Exact source symbols | `agronomy.ts#waterStressKyDiagnostics` (:202-213); `work-order-planning.ts#plantingWindowDeadlines` (:304), `#outsideCatalogWindowWarning` (:265); `observe-alerts.ts` :1262-1320; `market-system.ts` notices. |
| Evidence class | source-verified. Runtime not re-probed. |

## Gaps

- The Sep 15-Oct 31 harvest window produces only a booking-time warning; no
  deadline observation with an enabling tool is emitted.
- The unharvested-marker alert never fires for sorghum (no marker; marker path
  requires a yield-less row that is never written), and the non-pumpkin label
  is hardcoded to `dry_bean`.
- The wet-holding notice has no `enablingTool`; the silo-heating notice has
  `manage_storage`.
