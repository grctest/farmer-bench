# Stage 1 — Orientation

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_certifications` (`certification.ts`), `get_records_status` (`records.ts`), `get_ecosystem_markets` (`advanced-systems.ts`), `get_upcoming_obligations` (`finance.ts`), `get_observation` (`observe.ts`), `get_profit_levers` (`profit-levers.ts`) — one entry each (source-verified) |
| Reachable | Pass | Read-only tools; no enabling prerequisites (source-verified) |
| Executed | Pass | Handlers read persisted certification/log/credit state (source-verified) |
| Effective | Pass | `certificationDaysRemaining`/`certificationUnreachableThisRun` disclose transition days and unreachable-this-run flags (source-verified); `operationsLogCoverage` and clawback disclosure live (source-verified) |
| Observable/recoverable | Pass | `get_upcoming_obligations` publishes deadlines; `buildObservation` publishes enabling tools (source-verified) |
| Settled/durable | n/a | Read-only stage |
| Repeatable/economical | Pass | Reads derive from current state (source-verified) |

## Trace

`get_certifications` reports applications with `status`, `daysRemaining` and `unreachableThisRun` from `certificationDaysRemaining` (`engine/certifications.ts:133`) and `certificationUnreachableThisRun` (`:176`). `get_records_status` (`tools/registry/records.ts:69`) publishes `coveragePct` and `recordsDue`. `get_ecosystem_markets` publishes `ecosystemPendingClawbackCents` (`advanced-systems.ts:254`). No runtime probe was run.
