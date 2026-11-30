# Foreman — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation.

- **Technical support:** source-verified present with one substantive review limitation and citation drift.
- **Economic result:** not established; wage/penalty/comp paths source-traced, no fixed-seed run.
- **Evidence classes:** `source-verified` (direct reads at HEAD `b170effb`, 2026-11-28); `runtime-probed` (none); `committed-artifact` (none relied on for foreman status); `historical` (prior folders, not used for status).

## Persona / opening scenario (recorded, not executed)

Seed `farmbench-audit-049-foreman`; ruleset `standard`; owner-only opening that hires or promotes a foreman to extend review capacity; horizon 365 days / M-A-E-N phases. No runtime probe: dispatcher success is **not** claimed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and role | `stage-1-identity-and-role.md` | Functional |
| 2 Assignments and conditions | `stage-2-assignments-and-conditions.md` | Functional with attribution drift (FOR-02) |
| 3 Skills and certifications | `stage-3-skills-and-certifications.md` | Functional |
| 4 Scheduling, capacity, fatigue | `stage-4-scheduling-capacity-fatigue.md` | Functional (FOR-05) |
| 5 Review/delegation authority | `stage-5-review-authority.md` | Partially functional (FOR-01) |
| 6 Payroll, morale, retention | `stage-6-payroll-morale-retention.md` | Functional |
| 7 Safety, PPE, health | `stage-7-safety-ppe-health.md` | Functional (FOR-03) |
| 8 Performance and autonomy | `stage-8-performance-autonomy.md` | Functional |
| 9 Duty engine effects | `stage-9-duty-engine-effects.md` | Functional |
| 10 Failure modes | `stage-10-failure-modes.md` | Partially functional (FOR-01, FOR-04) |
| 11 Observation | `stage-11-observation.md` | Functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-repeatability.md` | Not economically verified |

## Open findings (top first)

1. `FOR-01` **Medium** — `verifyTask` returns `NOT_TASK_MANAGER` at `delegation.ts:268-272` for a failed critical task when reviewer is not the owner, before the autonomy-policy check (`:296-313`). A foreman with `autoVerify` and sufficient `taskReviewScore` still cannot self-clear it.
2. `FOR-04` **Medium** — policy/span/performance durability across a tick and year boundary was not runtime-probed; source determinism is not runtime proof.
3. `FOR-02` **Low** — allowlist (`FOREMAN_TASK_ALLOWLIST`/`foremanCanAssign`, `delegation.ts:428-443`) is consumed by `assign_task` (`tools/registry/labor.ts:1164`), while the spray/harvest blocklist is enforced in `delegateWorkOrder` (`:622`) and `operatorQualifiedForOperation` (`scheduler/index.ts:309`). Both gates live; prompt attribution is wrong.
4. `FOR-03` **Low** — `rollInjury` is module-private at `labor-system.ts:184` (live caller near `:941`); prompt cites it as a public symbol.
5. `FOR-05` **Low** — `runNightDomainPasses` is module-private at `labor-system.ts:678`; public entry is `createLaborSystem` (`:719`).

## Now-fixed since prior reports

None. The commits between the prior audit HEAD and `b170effb` touched owner-health availability and capacity machine slots; neither resolves a foreman-specific finding. All five findings above still reproduce.

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `FOR-02` — Low — Low — Low — OPEN — allowlist at tool layer, blocklist at scheduler/delegation
- `FOR-03` — Low — Low — Low — OPEN — `rollInjury` is private
- `FOR-04` — Medium — Medium — Medium — OPEN — durability not runtime-probed
- `FOR-05` — Low — Low — Low — OPEN — private Night helper cited as public symbol

Resolved since the prior audit:

- `FOR-01` — **Resolved:** `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:39`) is consulted at `delegation.ts:281`, so a high-scoring foreman can override a failed critical review instead of owner-only
- Per-role wage bands / overtime / Night recovery — **Re-verified fixed:** `ROLE_WAGE_BAND` (`labour-management.ts:139-145`), overtime multiplier in `assign_task`, `orderHours=0` at Night (`labor-system.ts:876-878`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
