# Gate 6 - Observable and actionable (soybean)

**Verdict: Partial.** In-season pollination, disease, flowering-heat, wet-bin
and silo-heating alerts exist with resolving `enablingTool`s. There is no
harvest-window deadline alert for soybean and no unharvested-soybean alert.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_field_status`, `get_dashboard`/observations, `manage_bees`, `get_spray_stop_status`, `manage_storage`, `get_replant_advice`, `plant_field`. |
| Registration and availability predicate | Observation builders are called from `tick.ts#runTick`/`observe.ts#buildObservation`; alerts are state-derived. |
| Handler | `observe-alerts.ts#environmentalReadinessAlerts` (:1078+), field decision projection (:3239+), `observe-views.ts` harvest-moisture view (:2502). |
| Engine mutation | Alerts do not mutate; their enabling tools do. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts` Night notices. |
| Persisted state | Stand stage/quality history, `infectionPressure`, lot wetHoldingHours, deadline observations. |
| Observation/alert | Planting deadline: `work-order-planning.ts#plantingWindowDeadlines` (:304-340) with `enablingTool: 'plant_field'`, `lateTiers`, `replantTool`. Bloom spray: `observe-alerts.ts` :1485 (`spray_field`). Pollination: :3599-3615 (`manage_bees`). Disease: :1275-1285 (`get_spray_stop_status`). Flowering heat: :1262-1275 (`get_field_status`). Wet holding: `NOTICE-WET-LIMIT`; silo heating: `NOTICE-SILO-HEATING` with `enablingTool: manage_storage`. Harvest-window warning: `outsideCatalogWindowWarning` at booking. |
| Recovery action | Plant/replant, spray, add hives, dry/aerate. |
| Buyer/disposal gate | n/a for observation. |
| Ledger/NAV settlement | n/a. |
| Exact source symbols | `observe-alerts.ts#environmentalReadinessAlerts`, `#carryOverFieldMarkers`; `work-order-planning.ts#plantingWindowDeadlines`, `#outsideCatalogWindowWarning` (:265), `#calibratedLateTierSuffix`; `market-system.ts` wet/silo notices. |
| Evidence class | source-verified. Runtime not re-probed. |

## Gaps

- The soybean harvest window (Sep 25-Nov 15) is only a booking-time warning
  string; no deadline observation with an `enablingTool` is emitted before
  Nov 15, so a stand can silently pass the window with no alert (SB-H1).
- `observe-alerts.ts` :1092-1105 maps every non-pumpkin unharvested marker to
  `dry_bean`; soybean is not a marker at all, so the alert never fires for a
  soybean stand left standing (SB-H2).
- Wet-holding notice carries a message but no `enablingTool` field; silo
  heating carries `manage_storage`.
