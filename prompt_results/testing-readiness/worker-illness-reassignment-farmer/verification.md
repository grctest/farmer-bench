# Verification - worker illness and reassignment

## What was verified

| Claim | Evidence class | How |
| --- | --- | --- |
| Seed-1 onset is deterministic (`W-B` day 169, duration 2) | runtime-probed | recomputed the `labor` stream draw with `uniform(seed,'labor',day,rngPhaseCoordinate(0,'night','worker-illness','W-B'),0)` and ran the real Night labor pass at day 169 |
| Ill hand excluded from assignment | runtime-probed | `assign_task` -> `OPERATOR_EXHAUSTED`, `reason: 'worker is ill'`; `workerAvailable` source |
| Readiness observation publishes illness | runtime-probed | `get_observation().readiness.crew` row contained `illness: {daysRemaining: 2}` |
| Recovery clears after `daysRemaining` nights | runtime-probed | two Night passes -> record gone |
| Unemployed ill hand never recovers | runtime-probed | four Night passes left `daysRemaining: 2` |
| Already-bound ill hand gets `OK` from delegate | runtime-probed | dispatcher call on a bound order |
| Paused order cannot be delegated | runtime-probed | `WORK_ORDER_NOT_QUEUED` |
| Notice / alert / type / invariant gaps | source-verified | symbols cited in findings-and-fixes.md |

## What was not verified

- A full end-to-end successful reassignment of a **queued** order from an ill hand to a
  healthy qualified hand. The probe hands lacked the `machine_operator` specialty, so
  the rebind is source-verified (`delegateWorkOrder` writes `operatorId` on the same
  order) rather than runtime-probed.
- A complete 365-day provider loop. The seeded onset night was reached by running the
  labor subsystem directly; the environment was shared and heavily loaded, and the brief
  prefers targeted probes.
- The invariant hub across illness and recovery ticks (read, not executed).
- `bun test` for the stale-import finding (forbidden).

## Probe commands (in-process, no test runner, no provider)

```sh
bun /tmp/opencode/rerun/p04-illness-subsystem.ts   # onset + recovery + unemployed persistence
bun /tmp/opencode/rerun/p04-min.ts                  # dispatcher reassignment gates
```

Scratch files live under `/tmp/opencode/rerun/` and are not part of the deliverable.
