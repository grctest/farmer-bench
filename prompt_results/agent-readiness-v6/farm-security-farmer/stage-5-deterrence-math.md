# Stage 5: Deterrence math — farm-security farmer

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
| Camera service/power via installedSecurityCameras | `engine/farm-security.ts / automation-assets.ts` | source-verified | pass |
| Control condition / persistence | `engine/farm-security.ts:399-405` | source-verified | pass |
| powerAvailable at deterrence | `engine/farm-security.ts:443` | source-verified | pass |
| Patrol recency once / floor | `engine/farm-security.ts:447-452` | source-verified | partial: global (F1) |

## Complete trace
- **Public tool/schema**: No new tool; `get_security_status` exposes factor.
- **Registration/availability**: Read tool.
- **Handler**: No handler.
- **Engine mutation**: `theftDeterrenceFactor` multiplies serviced cameras, control efficacy, power and patrol factor once.
- **Scheduler/Night caller**: Consumed by `theftNight`.
- **Persisted state/invariants**: Persisted control condition/power read; outage skips powered controls.
- **Observation/alert**: Factor in status/observation.
- **Ledger/NAV settlement**: No NAV line.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial (F1); floor/outage behavior live.

## Findings
F1 (Medium), F2 (Low). Source-verified.
