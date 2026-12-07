# Stage 1 - Orientation

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `src/farmbench/tools/registry/certification.ts:388` (`get_certifications`), `records.ts:57` (`get_records_status`), `advanced-systems.ts:253` (`get_ecosystem_markets`) | source-verified |
| Reachable | Pass | read-only tools, phase `*` (`certification.ts:391`, `records.ts:59`) | source-verified |
| Executed | Pass | handlers read persisted state only | source-verified |
| Effective | Pass | `certification.ts:404-492` publishes transition days, `unreachableThisRun`, records complete, audit schedule, enabling tool | source-verified |
| Observable/recoverable | Pass | `enablingTool` is `log_certification_record` when certified but records incomplete (`certification.ts:476-485`) | source-verified |
| Settled/durable | N/A | read-only | - |
| Repeatable | Pass | pure reads | source-verified |

## Trace

- **Tool/schema:** `get_certifications` (no required args), `get_records_status` (`limit` optional, `records.ts:71-73`), `get_ecosystem_markets` (`advanced-systems.ts:256-276`).
- **Registration/availability:** all registered as `readOnly: true`; certification phase `*`, records phase `*`.
- **Handler:** `certificationToolEntries`, `recordsToolEntries`, `ecosystemTool`.
- **Engine mutation:** none.
- **Scheduler/Night:** none.
- **Persisted state/invariants:** reads `extendedSystems.certifications`, `extendedSystems.operationsLog`, `ecosystemMarkets.records`.
- **Observation/alert:** `get_certifications` exposes `reachableThisRun`, `premiumCarryoverOnly`, `recordsComplete`, `lastAuditSkipped`; `get_ecosystem_markets` exposes per-record NAV and pending clawback (`advanced-systems.ts:265-276`).
- **Ledger/NAV:** read-only NAV readout.
- **Source symbols:** `src/farmbench/tools/registry/certification.ts:get_certifications`, `src/farmbench/tools/registry/records.ts:get_records_status`, `src/farmbench/tools/registry/advanced-systems.ts:ecosystemTool`.
- **Evidence class:** source-verified.

The agent can see transition days, the unreachable-this-run flag, record gaps, credit status and enabling tools. Stacking conflicts are surfaced at enrolment (`PROGRAM_CONFLICT`) rather than in a read-only dashboard; deadlines surface through `get_upcoming_obligations` and notices.
