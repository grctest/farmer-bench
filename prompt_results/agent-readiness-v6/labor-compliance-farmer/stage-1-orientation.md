# Stage 1: Orientation — labour-compliance farmer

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
| Filing requirements / due days / records | `tools/registry/compliance.ts#complianceToolEntries:446` | source-verified | pass |
| PPE stock / hazard / payroll deadline | `engine/labour-compliance.ts#ppeStatus / #ppeHazardFactor` | source-verified | pass |
| Obligations survive truncation | `engine/observe-views.ts / observe-alerts.ts` | source-verified | pass |

## Complete trace
- **Public tool/schema**: Read tools in `complianceToolEntries` / `laborPayrollToolEntries`.
- **Registration/availability**: Phase `*` / `M-A-E`.
- **Handler**: Read projections.
- **Engine mutation**: None.
- **Scheduler/Night caller**: None.
- **Persisted state/invariants**: Reads persisted compliance/labor state.
- **Observation/alert**: `buildObservation` aggregates obligations.
- **Ledger/NAV settlement**: No posting.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Exposed/Reachable/Observable pass.

## Findings
No open findings. `get_labour_compliance_status`, `get_safety_status`, `get_upcoming_obligations`, `get_observation` disclose filing requirements, due days, filings, PPE stock, hazard factor, wages payable, payroll deadline and injury notices. Source-verified.
