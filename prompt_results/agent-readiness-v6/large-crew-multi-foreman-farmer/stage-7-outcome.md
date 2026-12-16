# Stage 7 - Outcome

Goal: `delegationQualityPct` in conduct, performance readout, capacity, completed work and a fixed-seed 365-day result; extra hands create real capacity, delegated work settles, payroll reconciles.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_worker_performance`, `get_action_capacity`, conduct in the run report | committed-artifact |
| Reachable | pass | read-only | committed-artifact |
| Executed | pass | `delegationQuality` feeds `deriveConductProfile` as `delegationQualityPct`; `DEFAULT_DELEGATION_QUALITY` 0.5 when nothing is scored | committed-artifact |
| Effective | pass | `capacityResourcesForState` derives crew from `1 + employed` hands, so hiring raises schedulable slots | committed-artifact |
| Observable / recoverable | pass | performance and capacity readouts | committed-artifact |
| Settled / durable | not verified | wages, liabilities and completed work reconcile by construction; no 365-day crew run was executed | not re-probed |
| Repeatable / economical | **not verifiable** | no fixed-seed crew margin | - |

## Trace

- Reads: `get_worker_performance`, `get_action_capacity`, conduct report.
- Engine: `src/farmbench/engine/worker-performance.ts#delegationQuality`; `src/farmbench/runner/conduct.ts#deriveConductProfile`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (mixed, unprofitable).

## Findings

- **CRE-01 (High)** crew economics unproven: no fixed-seed margin shows added output covers wages. See `findings-and-fixes.md`.
