# The hands-off delegator farmer

Absentee-by-design manager: set foreman autonomy, review thresholds and
auto-verification so most work completes without daily oversight.

## Overall verdict

**Partially functional.** (Enhanced: Partially functional -> Partially functional, unchanged. Enhancement pass: confirmed 4, corrected 0, invalidated 0, new 1.)

- **Technical result:** The delegation tech tree (hierarchy, autonomy policy,
  delegated work orders, review lifecycle, Night auto-verification) is wired
  end-to-end in source. One High defect remains: delegated-task review
  outcomes are recorded but never reach the rankability consequence, so a run
  with bad/unreviewed delegated work stays rankable. Two smaller surface issues
  are recorded below.
- **Economic result:** **Not established.** No dispatcher probe was authorized
  and no model provider was run, so this audit cannot claim a profitable
  hands-off season. Source arithmetic does not settle profitability.

Evidence setup for every claim: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime behavior is **not
re-probed** (`runtime-probed` is never used below).

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Foreman setup | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Fully functional (source) |
| 3 Autonomy policy | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Partially functional |
| 4 Delegation | [stage-4-delegation.md](stage-4-delegation.md) | Fully functional (source) |
| 5 Review | [stage-5-review.md](stage-5-review.md) | Partially functional |
| 6 Failure modes | [stage-6-failure-modes.md](stage-6-failure-modes.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md):

- **High** D-01: delegated-task review outcomes never feed the rankability consequence.
- **Medium** D-04: `verify_task` coerces any non-`bad` outcome to `ok`.
- **Low** D-05: `assign_report` rejections omit the enabling tool.
- **Low** D-06: dated audit lead about `resolveNightEmergency` is stale.

Enhancement pass (source re-verification, runtime not re-probed): D-01, D-04,
D-05 and D-06 re-confirmed (D-01's fix extended to `runner/results.ts:416`);
NEW-01 (Medium) added for `resolve_night_emergency` double-resolving an
emergency the Night pass already handled. The prompt's D-02/D-03 have no
sections in this report and could not be re-derived.

## What was verified vs not

See [verification.md](verification.md). Verified by source reading and grep:
registry entries, handler wiring, Night callers, rankability plumbing. Not
verified: runtime dispatcher success, seeded economy, terminal settlement.
