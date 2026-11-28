# Stage 6: Predation interplay — species-chore steward farmer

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
| manage_predation opt-in registry | `tools/registry/predation.ts#predationToolEntries:23` | source-verified | pass |
| advancePredationNight live caller | `engine/labor-system.ts#runNightDomainPasses` | source-verified | pass |
| assignedGuardianReduction consumes walks | `engine/predation.ts:268-290` | source-verified | pass |
| Own-herd guardian_dog control risk | `engine/predation.ts#predationRisk:399-401` | source-verified | partial: filtered (F1) |

## Complete trace
- **Public tool/schema**: `manage_predation` (domain livestock, `M/A/E`) in `predationToolEntries:23`; registration/install/assign/guard actions.
- **Registration/availability**: Requires owned herd; predator-control permit for lethal controls.
- **Handler**: Handler calls `registerPredation`/`installPredatorControl`/`assignGuardian`.
- **Engine mutation**: Persists `herd.predation.controls`, `guardianWalk*`, assigned guardian ids.
- **Scheduler/Night caller**: `advancePredationNight` runs in `runNightDomainPasses` on owner and crew farms.
- **Persisted state/invariants**: Invariants reject invalid guardian state; `predationRisk` filters legacy guardian_dog controls (F1).
- **Observation/alert**: `predationAlerts` / `predationRiskView` disclose risk and walk efficacy.
- **Ledger/NAV settlement**: Predation kills reduce head/value; no separate NAV bucket.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial (F1); the opt-in predation seam is otherwise live.

## Findings
F1 (High). Evidence: source-verified.
