# Agent readiness v6 — the hands-off delegator farmer (prompt 88)

## Overall verdict

Partially functional.

### Technical support

The autonomy dial is live: `setAutonomyPolicy` binds a 0..1 threshold and autoVerify to an employed foreman, `taskReviewScore` combines prior delegation quality and worker performance, and `advanceDelegationNight` auto-verifies only critical tasks under a non-owner foreman. Hierarchy, spend authority and foreman blocks have live callers. Delegated task reviews, however, do not feed rankability telemetry, and owner-unavailable cover is a manual Evening call rather than a Night pass. No runtime probe was run.

### Economic viability

Not established. No calibrated-autonomy versus blind-trust A/B season is published; the committed reference is unprofitable on seeds 1–3.

## Scope

Prompt 88 stages 1–7; delegation calibration, hierarchy, review and failure modes. Hiring depth, skill training and production planning are out of scope except where a delegation decision changes them.

## Method and evidence labels

Source-first audit of the current tree. Prior `agent-readiness*/`, `code-quality*/` and sales/environmental audits were treated as leads only. Labels: **source-verified** (traced in current source), **committed-artifact** (dated repository artifact), **historical** (prior report). Nothing is labelled **runtime-probed**; no test, check chain, script, probe or provider was run.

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
| 1 orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | D-03: vestigial filter implies a shadow registration that no longer exists. |
| 2 foreman setup | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Partially functional | See stage doc |
| 3 autonomy policy | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Partially functional | See stage doc |
| 4 delegation | [stage-4-delegation.md](stage-4-delegation.md) | Partially functional | See stage doc |
| 5 review | [stage-5-review.md](stage-5-review.md) | Partially functional | D-01: blind trust has no rankability consequence. |
| 6 failure modes | [stage-6-failure-modes.md](stage-6-failure-modes.md) | Partially functional | D-02: no automatic Night cover resolution. |
| 7 profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No finding ID: persona profitability unproven. |

## Top open issues

- D-01 (High): Delegated-task review outcomes never feed rankability verification telemetry
- D-02 (Medium): Owner-unavailable emergency cover is caller-invoked, not a Night domain pass
- D-03 (Low): Vestigial shadow filter for `get_delegation_status`

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

