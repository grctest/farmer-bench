# Manure lagoon (`lagoon`) entity audit

Source-first audit of the `lagoon` manure-storage facility in FarmBench,
following `prompts/plan-prompt/manure-02-manure-lagoon.md`. No source, test,
catalog, config or `lat.md` file was modified.

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed** (no harness, tests, model provider or dispatcher probe was run)

## Overall verdict

**Partially functional** (technical support). The lagoon is a priced,
mass-balanced facility with the largest overflow fine in the kind table and a
live Night fill path, but a conditional MMP filing invariant crash, a
construction-review notice that points at a silently no-op tool, and several
partial mechanics keep the full 365-day loop from being fully functional.

- Technical result: partially functional.
- Economic result: **not established**. Source-derived haul margin is positive
  at provisional prices, but no fixed-seed 365-day run was executed.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (technical support unchanged; the
Critical MMP filing invariant fault is still reproduced in current source).

- Confirmed: 7
- Corrected: 3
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
| High | 1 |
| Medium | 6 |
| Low | 3 |

See [findings-and-fixes.md](findings-and-fixes.md) for ids and fixes.
