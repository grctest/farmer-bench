# Stage 1 — Orientation — maintenance-shop farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified** current `src/` reads; runtime **not re-probed**.

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class |
|---|---|---|---|---|---|---|
| `get_machinery_status` | read, `*` | `tools/registry/machinery.ts:609` | condition, hours, countdown, grounded state | none | cold-soak/lay-up & refuel notices at `:710` | source-verified |
| `manage_shop action=status\|due` | shop tool | `tools/registry/shop.ts:26` | `engine/shop.ts#maintenanceDue` | service Night via machinery system | `shopAlerts` | source-verified |
| `get_observation` | read, `*` | `tools/registry/observe.ts#observeToolEntries` | `engine/observe.ts#buildObservation` | post-tick readings | actionable enabling tools | source-verified |

## Complete trace

Status reads expose condition, engine hours, service countdown, parts ETAs/on-hand stock, bay hours, open jobs and grounded/out-of-service state; recovery tools (`refuel`, `repair_machine`, `schedule_maintenance`, `manage_shop action=complete`) are registered and provider-visible. No stage-1 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
