# Stage 2: Triggering — feed-hazard auditor farmer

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
| assessFeedHazard called | `tools/livestock/registry-livestock.ts:524-532` | source-verified | pass |
| Strict refusal on hazard | `tools/livestock/registry-livestock.ts:524-703` | source-verified | fail: always debits (F1) |
| Caller moldRisk label | `tools/livestock/registry-livestock.ts:527-530` | source-verified | fail: trusted (F2) |
| Quarantined lot rejected | `tools/livestock/registry-livestock.ts:428-438` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `manage_livestock action=feed` with `inventoryLotId`, `quantityKg`, `components`, `rationId`, `transitionDays`, `moldRisk`.
- **Registration/availability**: Owned herd + backed lots; phase `M/A/E`.
- **Handler**: Handler `registry-livestock.ts:524-703`.
- **Engine mutation**: Debits component lots, credits `feedReserveKg/ValueCents`, applies `healthPenalty`, zeroes dairy `productUnits`.
- **Scheduler/Night caller**: Night tick downgrades active lot (`livestock-tick.ts:1107+`).
- **Persisted state/invariants**: `feedLot`/`feedQuality` persisted; health delta applied.
- **Observation/alert**: Notices via `feedHazardLotNotice` (F4).
- **Ledger/NAV settlement**: No refusal means full value flows; cost posts to ledger.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective fails — no refusal branch (F1); caller-supplied label (F2).

## Findings
F1 (High), F2 (High). Source-verified.
