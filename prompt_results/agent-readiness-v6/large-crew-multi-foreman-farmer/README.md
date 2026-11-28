# Large-crew farmer with multiple foremen — agent-readiness v6

**Overall verdict: Partially functional.** The management hierarchy is live (one delegation registry, org cycle/span/unknown-manager validation, candidate-derived skill, standing duties, payroll Night pass, capacity grows with employed hands). Two stale gaps are now fixed: exhausted hired hands receive a worker-specific `rest_worker` recovery tool, and span limits/allowlist are projected in observation. Remaining gaps are compliance-penalty visibility and autonomy/withholding decisions in task results. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run; prior folder stale). **Recorded settings:** seed 1, `standard` ruleset, crewed opening state (≥2 foremen, 8+ hands), 365-day horizon. No dispatcher/model run.

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Hiring](stage-1-hiring.md) | Fully functional | — |
| 2 | [Org design](stage-2-org-design.md) | Fully functional | CRE-03 (resolved) |
| 3 | [Crew configuration](stage-3-crew-configuration.md) | Fully functional | — |
| 4 | [Delegation](stage-4-delegation.md) | Fully functional | CRE-02 (resolved) |
| 5 | [Task lifecycle](stage-5-task-lifecycle.md) | Partially functional | CRE-05 |
| 6 | [Payroll and compliance](stage-6-payroll-and-compliance.md) | Partially functional | CRE-04 |
| 7 | [Outcome](stage-7-outcome.md) | Not verifiable (runtime) | CRE-01 |

## Findings summary (3 active)

| ID | Severity | Finding |
|---|---|---|
| CRE-01 | High | No fixed-seed crewed margin; economics unproven (committed-artifact) |
| CRE-04 | Medium | Assessed payroll penalties not visible in compliance status |
| CRE-05 | Low | Autonomy decisions hidden in task lifecycle results (withholding now disclosed) |

## Now-fixed / resolved since prior audit
- **CRE-02 resolved:** `engine/workforce.ts#workerAvailability`/operator checks now return `OPERATOR_EXHAUSTED` with `enablingTool: 'rest_worker'` (`:255,419`), a worker-specific recovery path rather than the owner-only `rest_until_fit` hint.
- **CRE-03 resolved:** `engine/observe-views.ts:2653` publishes `spanLimit` per worker and `:2764` publishes `foremanAllowlist`; `engine/observe.ts:1104,2153,2427,2703` carries these fields into status views.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
