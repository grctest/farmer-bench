# Livestock worker — audit index (re-run 2026-11-28)

**Overall verdict: Partially functional.** The `livestock` worker loop is source-verified present — band, `milker`/`stockperson` specialties at minSkill 0.5, standing duties, bedding-age welfare, night-work exposure, bounded tools, Night settlement. Gaps remain in seam-vs-state wording, conditional nightly recovery, two-phase wage settlement, and the absence of a runtime season probe.

- **Technical support:** Partially functional — mechanics present; one High unprobed item, two Medium gaps, three Low drift items.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `committed-artifact` (prior fix states, dated only); `runtime-probed` (none); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-livestock`; ruleset `standard`; opening farm hires `livestock` hands for daily chores and muster-day tasks; horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role, hiring | `stage-01-identity-role-string-and-hiring.md` | Functional with band fallback |
| 2 Assignments and conditions | `stage-02-best-and-worst-assignments-and-working-conditions.md` | Functional with specialty gating |
| 3 Skills, certifications, training | `stage-03-skills-certifications-and-training.md` | Functional (seam wording LW-02) |
| 4 Scheduling and standing duties | `stage-04-scheduling-capacity-and-standing-duties.md` | Partially functional (LW-03) |
| 5 Task assignment and review | `stage-05-task-assignment-and-review-delegation-authority.md` | Functional (probe unrun) |
| 6 Payroll, morale, retention | `stage-06-payroll-morale-and-retention.md` | Partially functional (LW-04) |
| 7 Safety, PPE, health | `stage-07-safety-ppe-and-health.md` | Functional with conditional recovery |
| 8 Performance, coaching, autonomy | `stage-08-performance-coaching-and-autonomy.md` | Functional |
| 9 Duties and herd interactions | `stage-09-livestock-worker-duties-and-interactions.md` | Functional |
| 10 Failure modes | `stage-10-failure-modes.md` | Functional in source; unprobed |
| 11 Observation and next tool | `stage-11-observation-status-and-the-next-enabling-tool.md` | Functional (observation caveat) |
| 12 Economics, invariants, repeatability | `stage-12-economics-profit-invariants-and-repeatability.md` | Not verifiable beyond source |

## Open findings (top first)

1. `LW-06` **High** — no fixed-seed 365-day public-dispatcher run; full-season technical support and entity profitability not runtime-probed.
2. `LW-03` **Medium (partially fixed)** — Night −12 now applies to ordinary day workers (`orderHours` forced 0 at Night, `labor-system.ts:876-878`), but is still skipped for overtime, injured and night-exposed hands (`:1020-1030`).
3. `LW-04` **Medium** — Night accrues `wagesPayableCents` only; cash debits through `pay_payroll`; `payrollPenaltyCents`/`workersCompPremiumCents` quoted, not posted (comp claims are posted at Night).
4. `LW-01` **Low** — `livestock` band 1600–2800¢ enforced from catalog when present; without catalog fallback is only `0 < wage <= 10000`.
5. `LW-02` **Low** — specialty/authority state persists on `state.workerSeams[].specialty` (`workforce.ts:247-249,930-950`), not on `WorkerState` as prompt wording implies.
6. `LW-05` **Low** — `labor-management.ts` (American spelling) absent; British `labour-management.ts` is the single live hiring authority.

## Now-fixed since prior reports (still fixed)

- Stale-bedding welfare is backed by `care.ts` state writes (`daysSinceBedding`, `herdIsNeglected`, `beddingStalenessPenaltyPerDay`), not just a notice.
- `SPECIALTY_FOR_CARE_TASK` gates health-sensitive care to stockperson.
- Night recovery no longer skipped merely for booked day hours (still conditional on overtime/injury/night-work).
- Prior union-of-all-bands wage bug → fixed: per-role `ROLE_WAGE_BAND[livestock]='livestock'`.

See `findings-and-fixes.md` and `verification.md`.
