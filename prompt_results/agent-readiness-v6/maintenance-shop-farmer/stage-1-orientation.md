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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`. Historical stage analysis above is retained; no runtime probe was run.
