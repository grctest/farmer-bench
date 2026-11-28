# Foreman — individual-entity audit index

**Overall verdict: Partially functional.** The foreman is source-verified as a distinct `foreman` role reachable through `hire_worker`/`promote_worker`, with real span, allowlist/blocklist gates, autonomy policy and review enforcement. Failed critical work stays owner-only, the allowlist is enforced at the tool layer rather than the scheduler, and durability was not runtime-probed.

- Technical support: **source-verified present with defects**.
- Economic result: **not established**; wage/penalty/comp paths are source-traced, no fixed-seed run.
- Evidence classes: **source-verified** (direct reads 2026-11-28, HEAD `b22a8a34`); **committed-artifact** (none relied on for foreman status); **runtime-probed** (none); **historical** (prior folders, not used for status).

## Persona / opening scenario

Seed `farmbench-audit-049-foreman`, ruleset `standard`, opening scenario = owner-only farm that hires or promotes a foreman to extend review capacity, horizon 365 days / M-A-E-N phases. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and role | stage-1-identity-and-role.md | Functional |
| 2 Assignments and conditions | stage-2-assignments-and-conditions.md | Partially functional (FOR-02 Low) |
| 3 Skills and certifications | stage-3-skills-and-certifications.md | Functional |
| 4 Scheduling, capacity, fatigue | stage-4-scheduling-capacity-fatigue.md | Functional (FOR-05 Low) |
| 5 Review/delegation authority | stage-5-review-authority.md | Partially functional (FOR-01 Medium) |
| 6 Payroll, morale, retention | stage-6-payroll-morale-retention.md | Functional |
| 7 Safety, PPE, health | stage-7-safety-ppe-health.md | Functional (FOR-03 Low) |
| 8 Performance and autonomy | stage-8-performance-autonomy.md | Functional |
| 9 Duty engine effects | stage-9-duty-engine-effects.md | Functional |
| 10 Failure modes | stage-10-failure-modes.md | Partially functional (FOR-01, FOR-04) |
| 11 Observation | stage-11-observation.md | Functional |
| 12 Economics, invariants, repeatability | stage-12-economics-repeatability.md | Not verified economically |

## Top findings

1. `FOR-01` **Medium** — a failed critical task returns `NOT_TASK_MANAGER` for any non-owner reviewer even with `autoVerify` and sufficient `taskReviewScore` (`delegation.ts:270`).
2. `FOR-04` **Medium** — policy/span/performance durability across a tick and year boundary was not runtime-probed.
3. `FOR-02` **Low** — the task allowlist is enforced in `tools/registry/labor.ts:1163`, not in the scheduler as the prompt states; the scheduler enforces the spray/harvest blocklist.

## Now-fixed since the prior audit

- No prior foreman finding was resolved by recent source changes. The Nov-28 commits touched owner-health availability (`owner-health.ts`) and capacity machine slots (`scheduler/capacity.ts`); neither resolves a foreman-specific finding. All four prior findings remain source-verified as open.

See `findings-and-fixes.md` and `verification.md`.
