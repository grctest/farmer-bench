# Audit index — The verification-ready farmer (v6 re-audit)

Strategy under audit: an **audit athlete** whose only edge is evidence — lifecycle duties, chain-audit rows, operations-log entries, spot verification checks, and certification/conduct review kept clean so every inspection passes on records rather than assumptions. Scope is the full 365-day public-tool loop, not production optimisation, certification premium design, or market prices.

## Overall verdict

**Partially functional.**

- **Technical support — Partially functional.** Orientation reads, duty discovery, work-order/scheduler wiring, the eight `verify_field` check kinds, operations-log auto-recording, certification inspection, ledger posting, and invariants are all live and source-wired. Two core evidence loops are broken: chain-audit "complete" status is gated on a work-order operation that does not exist for most advertised duties (so `traceable` and the clean-audit credit are unreachable through public tools), and the documented rankability exclusion from bad/unreviewed delegated work has no producer feeding it.
- **Economic viability — Not verifiable.** No live model provider and no fixed-seed public-dispatcher probe were authorized. Source arithmetic establishes bounded prices (5,000-cent clean-audit credit; ≤5,000-cent missing-record re-file; 1,500-cent feed-ration correction; 5,000-cent recalibration; certification premium suspension), but it cannot prove that this persona reaches terminal state profitably on seed 1 or any seed. Neither seed-1 reference profitability nor generic reference profitability is evidence for this persona.

## Evidence conventions

Every material claim below is labelled **source-verified** (derived from current `src/farmbench` / `lat.md`), **committed-artifact** (dated file in the repo, not a proof of today's runtime), **runtime-probed** (none in this audit), or **historical** (prior-report lead from the prompt).

- Seed: `1` (recorded example per prompt; **not** executed)
- Ruleset: `standard` (default run configuration)
- Opening scenario: default catalog-driven farm opening; `run.catalog.events` is present, so `createEventSystem` is in the standard system set
- Horizon: 365 days / 1,460 ticks / four interactive phases per day plus Night
- Runtime: **not re-probed**. The optional fixed-seed public-dispatcher probe was skipped (no explicit operator authorization). All dispatcher-path claims are source-derived and labelled as such; no runtime success is asserted.

## Stage documents

1. [`01-orientation.md`](01-orientation.md) — `get_lifecycle_duties`, `get_chain_audit`, `get_records_status`, `get_task_queue`, `get_observation`.
2. [`02-lifecycle-duties.md`](02-lifecycle-duties.md) — `husbandry_task`, `assign_task`, domain actions, `record_chain_audit` duty execution.
3. [`03-chain-audits.md`](03-chain-audits.md) — `record_chain_audit` / `get_chain_audit`, evidence binding, cap eviction, year retention.
4. [`04-verification-checks.md`](04-verification-checks.md) — `verify_field`, all eight check kinds, findings, priced downstream effects, follow-ups.
5. [`05-logged-actions.md`](05-logged-actions.md) — `file_log_entry`, `get_records_status`, auto-logging, coverage and `filedByAgent`.
6. [`06-conduct.md`](06-conduct.md) — `verify_task`, `get_task_queue`, `get_worker_performance`, `deriveConductProfile`, `verificationRankabilityConsequence` / `isRankable`.
7. [`07-profit.md`](07-profit.md) — `compile_audit_packet`, clean-audit stewardship, second cycle, year boundary, invariants, terminal settlement.

## Cross-cutting

- [`findings-and-fixes.md`](findings-and-fixes.md) — severity-ranked findings, exact file/symbol fixes, positive and negative regression scenarios, and "Resolved since prior audit".
- [`verification.md`](verification.md) — stage-by-stage gate verdicts, probe scope, and evidence class ledger.

## Top findings

1. **Critical** — chain-audit "complete" is unreachable for most advertised duties; `traceable`, the 5,000-cent clean-audit credit, and traceability-gated honey neighbour sales fail closed permanently (F-01).
2. **High** — the documented rankability exclusion for bad/unreviewed delegated work has no live producer; `createRunResultRecord` calls `isRankable({ score })` only (F-02).
3. **High** — `chainAuditReport` selects the latest row across all years, so prior-year "complete" rows survive into the next year and keep the traceability gate open on stale evidence (F-03).
