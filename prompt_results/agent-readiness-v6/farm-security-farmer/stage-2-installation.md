# Stage 2: Installation — farm-security farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| install_security_control schema/aliases | `tools/registry/farm-security.ts:18` | source-verified | pass |
| Real site validation / cash / caps | `engine/farm-security.ts:188-243` | source-verified | pass |
| Powered install during outage | `engine/farm-security.ts:188-243` | source-verified | partial: no check (F2) |

## Complete trace
- **Public tool/schema**: `install_security_control` with `siteId`/`site_id`, `controlId`/`control_id` (lighting/alarm/lock/gps_tracker); operations `M/A/E`.
- **Registration/availability**: Real site; cash ≥ cost; `MAX_SECURITY_CONTROLS` cap.
- **Handler**: Handler → `installSecurityControl`.
- **Engine mutation**: Persists control with condition; cash debit.
- **Scheduler/Night caller**: Deterrence consumes served/powered controls at night.
- **Persisted state/invariants**: Unique control ids; `assertSecurityState`.
- **Observation/alert**: Status reflects installed controls and power.
- **Ledger/NAV settlement**: Capital/expense posts to ledger; NAV includes control value.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Reachable partial (F2).

## Findings
F2 (Low). Source-verified.
