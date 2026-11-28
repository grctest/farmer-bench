# Stage 5: Quarantine and replacement — feed-hazard auditor farmer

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
| Quarantine/dispose implemented | `tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup:1179` | source-verified | pass |
| Sub-action in provider schema | `tools/input-schema-fallbacks.json` | source-verified | fail: omitted (F3) |
| Reformulate / dry / aerate | `tools/registry/inputs.ts#mix_tmr; storage.ts` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `manage_livestock action=manage_feed_safety` (sub-action), `mix_tmr`, `manage_storage action=dry|aerate`.
- **Registration/availability**: Owned lot; `hasDomain livestock`.
- **Handler**: `feedSafetyFollowup` (`registry-livestock-followups.ts:1179`, alias `:1396-1397`).
- **Engine mutation**: Sets quarantine flag/hold state; mitigation dries lot.
- **Scheduler/Night caller**: Night tick respects quarantine.
- **Persisted state/invariants**: Lot quarantine persisted; notice is not a physical hold.
- **Observation/alert**: Tool description omits sub-action (F3).
- **Ledger/NAV settlement**: Disposal cost posts to ledger.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass via permissive dispatch; Exposed/Observable partial (F3).

## Findings
F3 (Medium). Source-verified.
