# Gate: Observable and recoverable

**Status: Pass (source-verified).**

`buildObservation` publishes label gate inputs, spray-stop status, drift decision, hygiene alerts
and worker performance. Rejections carry specific codes and `enablingTool` pointers
(`buy_ppe`, `manage_sprayer clean`, `get_drift_risk`, `get_spray_stop_status`, `manage_workforce`,
`order_input`, `activate_work_order`). Recovery paths exist.

- See [stage-02-conditions.md](stage-02-conditions.md), [stage-12-failures.md](stage-12-failures.md).
