# Stage 6: Opportunity cost — conservation-lease farmer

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
| Banded payment state-derived | `engine/land-enterprises.ts#publishedLandEnterpriseBands` | source-verified | pass |
| Payment vs foregone crop | `engine/land-enterprises.ts / agronomy.ts` | source-verified | partial: partial acres remain plantable (F2) |
| Contracted value in NAV total | `engine/scoring.ts#assembleNav:680-702` | source-verified | fail: breakdown-only (F1) |

## Complete trace
- **Public tool/schema**: `get_profit_levers` / `get_lease_status`.
- **Registration/availability**: Read tools.
- **Handler**: No handler.
- **Engine mutation**: Payment from banded constant (state-derived).
- **Scheduler/Night caller**: Night settlement posts cash.
- **Persisted state/invariants**: Banded value stored in `landEnterpriseReceivable` but excluded from total (F1).
- **Observation/alert**: Levers disclose opportunity.
- **Ledger/NAV settlement**: NAV total unchanged by enrollment (F1).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial — NAV bucket dead (F1), partial-acre gate (F2).

## Findings
F1 (High), F2 (High). Source-verified.
