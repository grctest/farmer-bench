# 107 — Owner-injury hired-cover farmer: audit index

## Verdict (separate axes, per prompt §3)

- **Technical support: PARTIAL.** Injury risk, Night wellbeing, hiring,
  pooled crew capacity, payroll accrual/penalty, and the death freeze are
  all live in source. But the coverage obligation itself is dead code:
  `requiredHiredCoverageShare` has zero non-test callers (F107-01, High) —
  injury is *broadcast* (a binary hint in observation) but never converted
  into a quantified obligation with a deadline or an enabling tool, and the
  solo-owner guidance pointedly omits `hire_worker`.
- **Economic viability: CONDITIONAL / not proven.** Cover is priced and
  bounded (catalog hire cost + surge, 5,000c urgency premium, wage bands,
  onboarding ramp; payroll counted once in NAV). Whether a given injuring
  season stays solvent depends on seed/cash/credit — not re-probed here, so
  no profitability claim is made in either direction.
- **Runtime: NOT re-probed.** No tests/provider/lint/typecheck/`lat check`
  run (hard constraint). Claims are **source-verified** unless labelled.

## Persona parameters (fixed, hypothetical — not executed)

| Parameter | Value |
|---|---|
| Seed | `107-owner-injury-v6` (proposed regressions only) |
| Ruleset | Single shipped ruleset (no `--ruleset` flag) |
| Opening scenario | Standard opening; owner injury rolled at Night via `rollOwnerInjury`, or lifecycle illness via severe-injury escalation |
| Horizon | 365 days; owner death treated only as terminal run condition (succession/home life out of scope per prompt) |

## Stage documents

1. [01-risk-accrual.md](01-risk-accrual.md) — `ownerInjuryProbability`, `advanceOwnerWellbeing`.
2. [02-coverage-requirement.md](02-coverage-requirement.md) — `requiredHiredCoverageShare` (dead helper, F107-01).
3. [03-hired-capacity.md](03-hired-capacity.md) — `hire_worker`, urgency premium, scheduler capacity.
4. [04-payroll.md](04-payroll.md) — Night accrual, `pay_payroll`, penalties, distress.
5. [05-boundary.md](05-boundary.md) — recovery; death terminality.

## Findings

[findings-and-fixes.md](findings-and-fixes.md): F107-01 (High, still-open
confirmed), F107-02/F107-03 (Medium), F107-04 (Low). Resolved items
(wellbeing/injury Night pass wired, death consumed by facade/operations,
payroll Night order + insolvency path) were re-verified and not re-reported
as open; F107-03 is the *residual* dispatcher/scoring gap, not the resolved
freeze.

## Method

[verification.md](verification.md): §1 inventory (57 files; four named map
files absent), common dispatcher chain, grep caller checks.
