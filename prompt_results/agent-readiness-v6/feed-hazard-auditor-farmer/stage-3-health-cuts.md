# Stage 3: Health cuts — feed-hazard auditor farmer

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
| Feed-time health penalty / milk dump | `registry-livestock.ts:678-687` | source-verified | pass |
| Night active-lot downgrade | `engine/livestock-tick.ts#advanceHerdForTick:1107+` | source-verified | pass |
| Named hazard notice | `engine/livestock-depth.ts#feedHazardLotNotice:116-139` | source-verified | partial: generic only (F4) |

## Complete trace
- **Public tool/schema**: `manage_livestock action=feed`; read via `get_herd_status`.
- **Registration/availability**: As stage 2.
- **Handler**: Feed handler + Night tick.
- **Engine mutation**: `healthPct -= hazard.healthPenalty`; dairy `productUnits` zeroed on MYCOTOXIN_RISK.
- **Scheduler/Night caller**: `advanceHerdForTick` downgrades persisted lot and posts notice.
- **Persisted state/invariants**: `feedQuality` / `feedLot` persisted truth drives outcome.
- **Observation/alert**: Notice surfaced through generic notices (F4).
- **Ledger/NAV settlement**: Lost product value reflected in NAV/ledger.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective pass for persisted Night downgrade; feed-time refusal absent (F1).

## Findings
F1 (High), F2 (High), F4 (Low). Source-verified.
