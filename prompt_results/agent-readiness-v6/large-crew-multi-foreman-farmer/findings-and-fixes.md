# Findings and fixes - large crew with multiple foremen

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money
mint), High (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent friction),
Low (localized schema/document/helper drift).

## F-CRE-01 - A foreman can delegate work to any hand, not just their own team

- **Severity:** Medium (hierarchy is advisory at the point of authority)
- **Location:** `src/farmbench/engine/delegation.ts:686-779` (`delegateWorkOrder`),
  `:184-230` (`assignReport`), `:109-129` (`orgChart`).
- **Why it matters:** the handler checks that the *manager* is a supervisor, that the worker is employed/rested/qualified and that both have spend authority - but never that `managerFor(workerId) === managerId`. A foreman can command another foreman's hands (or another foreman), so the two-team structure the persona is built around is not enforced. There is also no delegation-depth limit.
- **Fix:** require the hand to be a direct report of the delegating manager (owner exempt), and refuse delegating to a foreman (or cap depth).
- **Regression scenarios:**
  - Positive: a foreman delegates a feeding chore to their own hand; the order queues and completes.
  - Negative: a foreman delegating to another team's hand returns a specific refusal (e.g. `NOT_YOUR_REPORT`).

## F-CRE-02 - `verify_task` silently defaults the reviewer to the task's foreman

- **Severity:** Medium (owner review can be wrongly refused)
- **Location:** `src/farmbench/tools/registry/delegation.ts:69-118`
  (`managerReviewer` / `reviewerId` resolution), `src/farmbench/engine/delegation.ts:225-360`
  (`verifyTask`).
- **Why it matters:** when `reviewerId` is omitted, a task managed by a foreman is reviewed *as that foreman*, so an owner call can return `AUTONOMY_POLICY_BLOCKED` or `MANAGER_EXHAUSTED` even though the owner is unconditionally allowed to review. The caller must discover and pass an explicit owner id.
- **Fix:** default the reviewer to the calling role (owner), or require `reviewerId`; never silently substitute the manager.
- **Regression scenarios:**
  - Positive: an owner verifies a foreman-managed task with no policy and no explicit id.
  - Negative: a foreman without an autonomy grant is still refused.

## F-CRE-03 - `verify_task` treats any outcome string other than "bad" as "ok"

- **Severity:** Low (typo verifies work)
- **Location:** `src/farmbench/tools/registry/delegation.ts:80-82`.
- **Why it matters:** `outcome` is not validated against the advertised enum, so `"baad"`, `"fail"` or a missing value silently approves.
- **Fix:** reject anything outside `{ok, bad}` with `VALIDATION_ERROR`.
- **Regression scenarios:**
  - Positive: `ok` and `bad` record their outcomes.
  - Negative: an unknown outcome is refused and changes nothing.

## Prior finding disposition

- **CRE-02** (worker-specific `rest_worker` recovery on `OPERATOR_EXHAUSTED`): **confirmed
  fixed** - `src/farmbench/tools/registry/delegation.ts:317` returns `rest_worker`, and the
  tool is registered at `src/farmbench/tools/registry/labor.ts:830`.
- **CRE-03** (`spanLimit`/`foremanAllowlist` published): **confirmed** - span constants and
  allowlist are exported (`delegation.ts:35-42`, `:524-550`).
- **CRE-04** (unfiled penalty markers not surfaced): **invalidated by current source** -
  the markers are published in `get_labour_compliance_status`
  (`src/farmbench/tools/registry/compliance.ts:1006-1012`) and in the labour observation
  (`src/farmbench/engine/observe-alerts.ts:3784-3786`).
- **CRE-01** (crew economics unproven): **confirmed open** - no fixed-seed crew margin
  exists; the reference economies are unprofitable.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-CRE-01 | Medium | cross-team delegation |
| F-CRE-02 | Medium | reviewer default |
| F-CRE-03 | Low | lenient outcome parse |

Counts: Critical 0 · High 0 · Medium 2 · Low 1. Prior CRE-04 invalidated.

## Technical vs economic result

- **Technical support:** the hierarchy, workforce levers, delegation gates, Night fail-closed, payroll penalties and capacity effects are real and persisted. The defects are the unenforced team boundary and the reviewer default.
- **Economic viability:** **not established**. Crew economics remain unproven (CRE-01): wages are real cash while no run shows the added output covers them.
