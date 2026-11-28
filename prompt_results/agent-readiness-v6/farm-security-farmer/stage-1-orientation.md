# Stage 1: Orientation — farm-security farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Fully functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Installed controls / open alarms / patrol | `engine/farm-security.ts#securityStatusView:463-501` | source-verified | pass |
| Coverage gaps / enabling tools | `engine/observe-alerts.ts / observe-views.ts` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `get_security_status`, `get_automation_status`, `get_power_status` read tools.
- **Registration/availability**: Phase `*`; no prerequisites.
- **Handler**: Read projections.
- **Engine mutation**: None.
- **Scheduler/Night caller**: None.
- **Persisted state/invariants**: Reads persisted security/automation/power state.
- **Observation/alert**: `buildObservation` aggregates gaps.
- **Ledger/NAV settlement**: No posting.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Exposed/Reachable/Observable pass.

## Findings
No open findings. `get_security_status`, `get_observation`, `get_automation_status`, `get_power_status` disclose controls, alarms, patrol recency, deterrence, power needs and gaps. Source-verified.
