# Stage 3: Cropping stop — conservation-lease farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Not functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Full-acre easement sets enterpriseUse | `engine/land-enterprises.ts:212-214` | source-verified | pass |
| Partial-acre sets enterpriseUse | `engine/land-enterprises.ts:211-214` | source-verified | fail (F2) |
| Planting gates read enterpriseUse only | `tools/registry-work-order-planting.ts / registry/machinery.ts` | source-verified | fail (F2) |
| Hunting lease no restriction | `engine/land-enterprises.ts:218 (restrictsCropping false)` | source-verified | pass |

## Complete trace
- **Public tool/schema**: No new tool; gate consumed by planting/work-order tools.
- **Registration/availability**: Cropping on enrolled field.
- **Handler**: Planting work-order handler reads `enterpriseUse`.
- **Engine mutation**: `enterpriseUse`/`enrolledAcres` on field state.
- **Scheduler/Night caller**: Agronomy growth scales by cropping acres.
- **Persisted state/invariants**: `croppingAcresForLandEnterprise` (:28) computes remaining acres.
- **Observation/alert**: No alert for partial restriction (F2).
- **Ledger/NAV settlement**: Foregone crop contribution not modeled at gate.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective fails for partial acres (F2).

## Findings
F2 (High). Source-verified.
