# Gate 6 - Observable and actionable (oats)

**Verdict: Partial.** Frost/infection/moisture/storage alerts exist with tools; no harvest-window deadline and no unharvested-oats alert.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_spray_stop_status`, `manage_harvest`, `manage_storage`, `get_replant_advice`, `plant_field`. |
| Registration and availability predicate | State-derived observations from `tick.ts#runTick` / `observe.ts#buildObservation`. |
| Handler | `observe-alerts.ts#environmentalReadinessAlerts` (:1078+), `observe-views.ts` harvest-moisture view. |
| Engine mutation | Alerts do not mutate. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` notices. |
| Persisted state | Stand stage/quality, infection pressure, lot holding, deadline observations. |
| Observation/alert | Planting deadline with `plant_field` and late tiers; infection alert with `get_spray_stop_status`; bloom-spray alert with `spray_field`; wet-holding and silo-heating notices (`manage_storage`); harvest moisture/shatter view. |
| Recovery action | Plant/replant, spray, dry, terminate. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV settlement | n/a. |
| Exact source symbols | `work-order-planning.ts#plantingWindowDeadlines` (:304), `#outsideCatalogWindowWarning` (:265); `observe-alerts.ts` :1262-1320; `market-system.ts` notices. |
| Evidence class | source-verified. Runtime not re-probed. |

## Gaps

- The Jul 5-25 harvest window produces only a booking-time warning; no deadline
  observation with an enabling tool is emitted.
- The unharvested-marker alert never fires for oats (no marker; marker path
  requires a yield-less row that is never written), and the non-pumpkin label
  is hardcoded to `dry_bean`.
- The wet-holding notice has no `enablingTool` field; the silo-heating notice
  does (`manage_storage`).
