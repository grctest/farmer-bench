# Gate: Exposed

**Status: Pass (source-verified).**

The spray-hand surface is registered once each in `TOOL_REGISTRY` and exported to the provider:
`manage_workforce`, `hire_worker`, `get_hire_market`, `spray_field`, `activate_work_order`,
`manage_sprayer`, `calibrate_equipment`, `get_action_capacity`, `get_drift_risk`,
`get_spray_stop_status`, `get_worker_performance`, `coach_worker`, `warn_worker`, `pay_payroll`.

- `spray_field` schema is built from `input-schema-fallbacks.json` + `ZONE_SCOPE_PROPERTIES` with
  `additionalProperties: false`; it admits the handler-read keys (`product_id`, `rate_l_ac`,
  `bufferM`, `stopRule`, `readBack`, `uncleanOverride`, `reiAcknowledgedBy`, `supervisorOverride`,
  nozzle/pressure/boom/water `tankMixIds`) and aliases.
- `manage_workforce` is `domain: labor`, `phase: M/A/E`, registered once (no placeholder).
- See [stage-01-identity.md](stage-01-identity.md) and [stage-09-label-gates.md](stage-09-label-gates.md).
