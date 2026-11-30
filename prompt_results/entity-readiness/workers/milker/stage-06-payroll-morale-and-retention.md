# Stage 6: Payroll, morale and retention — Milker

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Payroll & comp settlement | `src/farmbench/engine/labor-system.ts:1057-1061,1100-1226` Night accrues `wagesPayableCents`, quotes `payrollPenaltyCents`/`workersCompPremiumCents`, posts injury comp claims to insurance/cash; `src/farmbench/tools/registry/labor-payroll.ts:19` `pay_payroll` debits cash once. | source-verified | partially fixed |
| Hired band only | `src/farmbench/engine/labour-management.ts:776,792` quotes penalty and comp premium from the payroll base; no milker band exists in `WORKER_SPECIALTIES`. | source-verified | pass |
| Morale, performance & autonomy | `src/farmbench/engine/crew-morale.ts:6-15` `moraleBand`/`resignationRisk`; `src/farmbench/engine/worker-performance.ts:41-191` tiers/coach/warn/autonomy; `src/farmbench/engine/delegation.ts:30` `ORG_OWNER_ID`; `src/farmbench/engine/workforce.ts:1114-1132` `workerSkillFactor` consumes performance and fatigue. | source-verified | pass |
| Quit recoverability | `src/farmbench/engine/labor-system.ts:984-1012` Night quit lottery at low morale; `scheduler/index.ts:1119-1138` reassigns queued orders to another qualified hand. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Night accrues, `pay_payroll` debits; the penalty/premium are quoted, not posted except injury comp claims. A quit leaves the parlour reassignable rather than zeroing production.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
