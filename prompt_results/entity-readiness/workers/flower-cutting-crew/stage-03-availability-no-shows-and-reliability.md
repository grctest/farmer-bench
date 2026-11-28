# Stage 3 — Availability, no-shows and reliability

## Claim under audit

Do `workerAvailable`, `noShowProbFor` and `reliabilityScoreFor` run on real state so a no-show or unreliable cutter changes whether the cut happens, with an actionable queue path — and is availability disclosed before committing to a bloom window?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `task-assignments.ts#reliabilityScoreFor:409` | source-verified | derives reliability from persisted attendance/worker state |
| `task-assignments.ts#noShowProbFor:422` | source-verified | seeded no-show probability from reliability |
| `workforce.ts#workerAvailable` | source-verified | checks employed/rested state |
| `labor-system.ts:845-872` | source-verified | injury/time-off handling and Night recovery on real worker state |
| `scheduler` work-order queue | source-verified | blocked orders queue with activation path (`lat.md/scheduler#Work orders`) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | work-order activation | scheduler tools | `workerAvailable` gate, no-show draw | Night attendance roll | `state.labour.workers` | crew readiness slice | no cut if no-show | `task-assignments.ts:409,422`, `labor-system.ts:845-872` | source-verified |

The mechanics are live, but they are generic: no flower-cut operation consumes the reliability/no-show signal because no cut operation exists (F-02), and availability is not bound to a `stemCutRate`-derived booking (F-01). No new finding beyond F-01/F-02; availability is observable in the generic crew readiness view.

## Verdict

**Partially functional (source)** — generic mechanics live, cut binding absent. Runtime not re-probed.

## Regression scenarios

Positive: an unreliable cutter's booked cut queues rather than completing free. Negative: a no-show still completes the cut; test must fail after F-01/F-02 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
