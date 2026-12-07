# Livestock worker audit

Entity: role string `livestock` ("Livestock worker"), with the `milker` and `stockperson`
production specialties attached to it. Output of a source-first audit of
`/workspace/farmer-bench`. No source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Partially functional.**

- **Technical result:** The livestock role, per-role wage band, specialty floor, standing-duty
  roster, attendance statuses, bedding/welfare penalty, injury/quit paths, payroll settlement and
  workers-comp posting all exist in current source and are wired into the Night pass. Two real
  defects remain: night-work exposure is never cleared after recovery, and a blocked standing duty
  is logged as done and silently skipped for a whole interval. A herd-less standing duty also pays
  hours without touching any herd's care ledger.
- **Economic result:** **Not verifiable** in this audit. Cost/revenue paths are source-verified but
  no fixed-seed 365-day run was executed (the audit brief forbids running the harness). Neither
  profitability nor loss can be claimed from one seed or the scripted reference.

## Evidence setup

Seed `42`, current ruleset, opening scenario `standard diversified farm`, horizon `365` days.
Runtime behavior is **not re-probed**; every claim below is **source-verified** unless labelled
otherwise.

## Files

- [stage-1-identity-and-qualification.md](stage-1-identity-and-qualification.md) - stages 1-3
  (identity/hire, best/worst assignment, skills and certifications).
- [stage-2-scheduling-and-authority.md](stage-2-scheduling-and-authority.md) - stages 4-6
  (scheduling/capacity/night work, task assignment and review, payroll/morale).
- [stage-3-safety-and-performance.md](stage-3-safety-and-performance.md) - stages 7-8
  (safety/PPE/health, performance/coaching/autonomy).
- [stage-4-effectiveness-and-economics.md](stage-4-effectiveness-and-economics.md) - stages 9-12
  (herd interactions, failure modes, observation, economics/durability).
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with fixes and regression
  scenarios.
- [verification.md](verification.md) - what was verified, what was not, and the queries used.
