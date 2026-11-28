# Agent readiness v6 — the hands-off delegator farmer (prompt 88)

## Overall verdict

Partially functional.

### Technical support

Source-verified: hierarchy (promote/assign-report), autonomy policy, task delegation/review, foreman blocks, scheduler execution and Night auto-verification are live. Two gaps remain: delegated-task review outcomes do not feed rankability verification telemetry, and owner-unavailable emergency cover is caller-invoked rather than a Night domain pass. A vestigial shadow filter for `get_delegation_status` remains (Low). No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`, README) reports seeds 1–3 unprofitable; no calibrated-versus-blind-trust persona A/B exists.

## Scope

Prompt 88 stages 1–7; scope limited to delegation calibration and its guardrails. Hiring-market depth, skill training and production planning are out of scope except where a delegation decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior agent-readiness, code-quality, sales and environmental audits were treated as leads only. Labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled **runtime-probed**.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 1 | 0 | 0 |
| Medium | 1 | 0 | 0 |
| Low | 1 | 0 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | D-01: review outcomes do not feed rankability. |
| 2 foreman setup | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Partially functional | Hierarchy guards live; no new finding. |
| 3 autonomy policy | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Partially functional | Autonomy math live; no new finding. |
| 4 delegation | [stage-4-delegation.md](stage-4-delegation.md) | Partially functional | Foreman blocks and authority live; no new finding. |
| 5 review | [stage-5-review.md](stage-5-review.md) | Partially functional | D-01: delegated reviews are conduct-only, not scoring. |
| 6 failure modes | [stage-6-failure-modes.md](stage-6-failure-modes.md) | Partially functional | D-02: emergency cover caller-invoked only. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No persona-pure fixed-seed A/B. |

## Top open issues

- D-01 (High): delegated-task review outcomes never feed rankability verification telemetry
- D-02 (Medium): owner-unavailable emergency cover is caller-invoked, not a Night domain pass
- D-03 (Low): vestigial shadow filter for `get_delegation_status`

## Now-fixed / resolved items

None of the three v6 findings for this persona were resolved by the recent source commits; all remain open against current source.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
