# Manure management plan (MMP) entity audit

Source-first audit of the MMP compliance duty in FarmBench, following
`prompts/plan-prompt/manure-05-manure-management-plan.md`. No source, test,
catalog, config or `lat.md` file was modified.

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed**.

## Overall verdict

**Partially functional** (technical support).

The MMP is a real, state-derived duty: applicability and fees are computed from
design capacity plus herd animal units, `get_mmp_status` publishes
`mmp_required`/`safo_exempt` with filing and cadence status, `file_report
report_type=mmp` records a filing and charges the fee, and the Night sweep posts
a late penalty. It is held back by a Critical invariant fault on the filing path,
a construction-review notice that points at a silently no-op tool, an overdue
alert that clears after the penalty while the fee is unpaid, and hardcoded
retention/cap values.

- Technical result: **partially functional**.
- Economic result: **not established**. Fees are bounded at 1,500-50,000 ¢ plus a
  25,000 ¢ initial fee and a 25,000 ¢ construction permit, but no fixed-seed
  365-day run was executed.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (technical support unchanged; the
Critical MMP filing invariant fault is still reproduced in current source).

- Confirmed: 4
- Corrected: 1
- Invalidated: 0
- New: 1

## Documents

- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md) for ids and fixes.
