# Large-crew multi-foreman farmer — source audit (v6)

**Overall verdict: Partially functional. Technical support: Partially functional (source-verified). Economic viability: Not verifiable.**
Evidence: **source-verified** code paths; **committed-artifact** reference baseline; **historical** CRE-01..05 leads. **Runtime NOT re-probed** (no shell/tests/providers). Proposed probes only: fixed seed `1`, standard ruleset, standard opening, 365-day horizon.

| Stage | Doc | Verdict (source) |
|---|---|---|
| 1 Hiring | [01-hiring.md](01-hiring.md) | Partial — caller `seasonPhase` controls surge/pool (CRE-V6-01), caller reliability (CRE-V6-02) |
| 2 Org design | [02-org-design.md](02-org-design.md) | Pass |
| 3 Crew configuration | [03-crew-configuration.md](03-crew-configuration.md) | Pass w/ chore-reserve caveat (CRE-V6-05) |
| 4 Delegation | [04-delegation.md](04-delegation.md) | Pass; `rest_worker` recovery live (CRE-02 resolved) |
| 5 Task lifecycle | [05-task-lifecycle.md](05-task-lifecycle.md) | Pass w/ reviewer-attestation Low (CRE-V6-06) |
| 6 Payroll and compliance | [06-payroll-and-compliance.md](06-payroll-and-compliance.md) | Partial — CRE-04 still open (CRE-V6-03) |
| 7 Outcome | [07-outcome.md](07-outcome.md) | Technical partial; **economic Not verifiable** (CRE-01/CRE-V6-04) |

Historical re-check: CRE-02 — **resolved source-verified**: `delegate_work_order` `OPERATOR_EXHAUSTED` → `enablingTool:'rest_worker'` (`tools/registry/delegation.ts:317-318`); `rest_worker` books `timeOffDays`, Night sheds 12/night (`labor.ts:792-837`); `rest_until_fit` owner-only guard returns `enablingTool:'rest_worker'` (`labor.ts:867-871`). CRE-03 — **resolved**: `spanLimit` published (`observe-views.ts:3107`), `foremanAllowlist` (`:3229`). CRE-05 — **resolved**: `failedReviewWithholdingCents` in `get_worker_performance` (`labor-performance.ts:142-145`) and Night settlement (`labor-system.ts:1217`). CRE-04 — **still open** (stage 6). CRE-01 — **still open economically**.
