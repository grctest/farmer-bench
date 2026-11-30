# Agent readiness v6 re-run — the hands-off delegator farmer (prompt 88)

Audit control (re-run 2026-11-29): seed **1** (recorded, **not executed**); ruleset **`standard`** (README.md:13); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization); runtime is **not runtime-probed**. Claims are **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Hierarchy, autonomy policy, delegation, task lifecycle, scheduler/Night effects and observation are live in current source. Three gaps remain: delegated review has no rankability consequence (D-01), owner-unavailable emergency cover is caller-invoked rather than a Night pass (D-02), and a vestigial shadow filter for `get_delegation_status` suggests a duplicate that no longer exists (D-03).
- **Economic viability: Not verifiable.** No persona-pure fixed-seed A/B; the published scripted driver is unprofitable on seeds 1–3 (`README.md:3`).

## Scope

Prompt 88 stages 1–7: foreman setup, autonomy calibration, delegation, review and failure modes. Hiring-market depth, skill training, production planning and marketing are out of scope except where a delegation decision changes them.

## Severity counts — Critical 0, High 1, Medium 1, Low 1

## Stage documents

| Stage | Verdict | Document | Top issue |
|---|---|---|---|
| 1 Orientation | Functional (source-only) | [stage-1-orientation.md](stage-1-orientation.md) | Reads do not imply hierarchy the state lacks. |
| 2 Foreman setup | Partially functional | [stage-2-foreman-setup.md](stage-2-foreman-setup.md) | Guards live; D-03 shadow filter is vestigial. |
| 3 Autonomy policy | Partially functional | [stage-3-autonomy-policy.md](stage-3-autonomy-policy.md) | Threshold math live; no rankability consequence (D-01). |
| 4 Delegation | Partially functional | [stage-4-delegation.md](stage-4-delegation.md) | Foreman blocks and spend authority live. |
| 5 Review | Partially functional | [stage-5-review.md](stage-5-review.md) | Task review is conduct-only (D-01). |
| 6 Failure modes | Not functional for auto cover | [stage-6-failure-modes.md](stage-6-failure-modes.md) | D-02: no Night emergency resolver. |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) | No persona-pure fixed-seed A/B. |

## Top open issues

1. **D-01 (High):** delegated-task review never feeds `extendedSystems.verification` rankability telemetry.
2. **D-02 (Medium):** `resolveNightEmergency` is caller-invoked, not an automatic Night domain pass.
3. **D-03 (Low):** vestigial `get_delegation_status` shadow filter at `tools/registry.ts:200`.

## Now-fixed / resolved items

None of D-01–D-03 are resolved against current source. All other named seams (`canSupervise`, `orgChart`, `assignReport`, `assertOrgHierarchy`, `setAutonomyPolicy`, `taskReviewScore`, `delegateWorkOrder`, `FOREMAN_BLOCKED_OPERATIONS`, `withinSpendAuthority`, `failedReviewWithholdingCents`, `advanceDelegationNight`) are live. `get_delegation_status` has exactly one registration (`tools/registry/delegation.ts:330`) and `TOOL_BY_NAME` (`registry.ts:635`) guards duplicates.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Medium 1, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
