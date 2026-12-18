# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_machinery_status`, `get_upkeep`, `manage_dairy get_dairy_status`, `manage_livestock inspect`, `get_herd_status`, `get_herd_health_status`, `get_food_safety_status`, `get_observation`, `get_notices`. |
| Registration and availability predicate | Read-only tools are phase `'*'` or `M/A/E` and available without a herd for machinery; `manage_dairy` needs a dairy herd. |
| Handler | `machinery.ts#get_machinery_status`; `animal-care.ts#manage_dairy`; `observe.ts#buildObservation`; `observe-alerts.ts#enterpriseAlerts`; `livestock-tick.ts` notices; `herd-health-programme.ts#herdHealthAlerts`; `herd-work.ts#herdWorkAlerts`. |
| Engine mutation | Read-only. Notice writers: SERVICE_DUE, MACHINE_GROUNDED, MACHINE_FIRE, COLD_EXPOSURE, CALIBRATION_STATUS, WARM_TANK/COOLER_FAILURE, DRY_OFF, HERD_INFECTION, HERD_PREVALENCE, DAIRY_PRODUCT_SPILL, RATION/HAZARD notices. |
| Scheduler/Night caller | Night tick writes notices; the observation builder merges them each round with a bounded actionable-first slice. |
| Persisted state | Notices and status fields read the same persisted state that settlement reads. |
| Observation/alert | Cause, severity, ids and deadline are present in the main paths: tank alert names the herd and dump share with `manage_dairy`; dry-off names the day and `manage_livestock`; service due names the machine and `schedule_maintenance`; grounded names `repair_machine`; product spill names the source and `clean_spill`; calibration notices name the debit; milk hold at sale names pathogen and remaining ticks. |
| Recovery action | Each notice carries an enabling tool except the ones noted below. |
| Buyer/disposal outlet | The sale refusal returns the block reason and enabling tool. |
| Ledger/NAV settlement | Read-only. |
| Exact source symbol | `src/farmbench/tools/registry/machinery.ts#get_machinery_status`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/tools/registry/animal-care.ts#manage_dairy`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Good: tank temperature/dump share, dry-off, service due, grounding, fire, cold exposure, product spill, milk hold, withdrawal and SCC all have a status readout and (except where noted) an enabling tool. `get_dairy_status` publishes `holdsTarget` by comparing installed capacity to the ambient-derived requirement, so the agent can see the cooler is undersized before the milk spoils.

Gaps:

- **Missed milkings**: persisted and published by `get_dairy_status`/`get_herd_status`, but no proactive notice or observation alert is raised for them (only the downstream SCC/tank alerts). A neglectful agent can miss sessions for days with no "you missed N milkings" alert.
- **Bootstrap**: `dairyBootstrapPath` is not exposed by any tool (FB-10-09), so the dairy acquisition order is not disclosed at runtime.
- **Dangling tank reference**: after the tank is sold, `collect` reports `COOLER_UNAVAILABLE` naming `repair_machine` although the machine no longer exists; the enabling tool is wrong for that state (FB-10-02).
- **Parlor breakdown**: the alert says `repair_machine` while `repair_machine` refuses with `REPAIR_ALREADY_PENDING` until the ready tick (FB-10-11).
