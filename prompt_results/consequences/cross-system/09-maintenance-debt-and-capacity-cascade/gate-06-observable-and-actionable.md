# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; alerts and deadlines `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.
- Machinery notices name recovery: `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_NOTICE`, delivery notices `#applyDeliveryNotices`; paused work-order alerts name `repair_machine` then `activate_work_order` (committed-artifact, `CHANGELOG.md`).
- Capacity readout: `get_action_capacity` publishes the same slots dispatch uses (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`).
- Debt readout: `get_upkeep` surfaces the reserve proxy in `standard` (committed-artifact, `lat.md/machinery-labor.md`).
- Enabling tools resolve against installed registry names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
