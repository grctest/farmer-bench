# Gate 6 - Observable and actionable

Infrastructure due notices, `automationAssetConditionAlerts`,
`lowGeneratorReserveAlert`, `waterOpsAlerts`, `predationAlerts` disclose cause,
ids and deadline in time.

## Verified (source-verified)

- Asset due and failure notices once per asset per year with kind-specific codes and ids.
- `automationAssetConditionAlerts` names worn assets and `service_automation`.
- `lowGeneratorReserveAlert` names reserve and `refuel_generator`.
- `waterOpsAlerts` covers frost, trough, pivot, drainage.
- `predationAlerts` publishes the risk band, avoided risk and recovery path.
- Outage fuel exhaustion names `refuel_generator`.
- Runoff notices name the fields and source.
- Pump-dependence refusal names failed pump/well ids.

## Gaps

- Sensor drift notice names `recalibrate_sensor`, which is not registered (F4).
- Predation risk readout does not disclose the event-cap stop (F2).
- No alert raises on fence/gate failure for predation because none is applied (F1).

## Verdict

Actionable for implemented losses; two hints are misleading.
