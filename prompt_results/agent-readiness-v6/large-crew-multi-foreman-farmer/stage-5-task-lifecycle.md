# Stage 5 - Task lifecycle

Goal: verify, report blocker, request clarification, refuse, reinstruct - terminal tasks not re-reviewed, messages bounded and visible, instruction re-scored, autonomy honoured, critical unreviewed work fails closed at Night.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task` in `delegationToolEntries` | committed-artifact |
| Reachable | pass | task id must exist; reviewer must be a supervisor | source-verified (`delegation.ts:266-290`) |
| Executed | pass | `verifyTask` records review and verification outcome; `advanceDelegationNight` fails closed on critical unreviewed work | committed-artifact |
| Effective | **partial** | the tool layer coerces `outcome` with `stringArg(input,'outcome') === 'bad' ? 'bad' : 'ok'`, so any misspelled value ("fail", "reject") becomes `ok`; the reviewer also silently defaults to the task's manager and then the owner | source-verified (`src/farmbench/tools/registry/delegation.ts:81,93`) |
| Observable / recoverable | pass | terminal statuses cannot be re-reviewed; `reinstruct_task` only for non-terminal | committed-artifact |
| Settled / durable | pass | failed critical review withholds pay into `withheldPayCents` with a `verify_task` enabling tool | committed-artifact |

## Trace

- Tools: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`.
- Owner symbols: `src/farmbench/engine/delegation.ts#verifyTask` (266); tool handler `src/farmbench/tools/registry/delegation.ts:80-110`.
- Night caller: `advanceDelegationNight`.
- Invariants: task statuses `accepted|done|verified|failed|refused`; `progressHours` <= `requiredHours`.
- Ledger/NAV: withheld wages, review outcome.

## Findings

- **CRE-03 (Medium)** outcome coercion and reviewer defaulting weaken review integrity. See `findings-and-fixes.md`.
