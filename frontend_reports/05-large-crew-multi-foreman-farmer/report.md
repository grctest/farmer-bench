# The large-crew farmer with multiple foremen

## Verdict
**Playable with manual fallback.** Hiring and org tools exist, but Guided covers only three people actions and the task queue, manager ids and payroll/compliance state have no dedicated UI.

## Player loop
Hire a deep crew including foremen, build an org tree within span limits, assign specialties and certifications, set spend authority and autonomy, delegate work orders, review tasks and messages, coach and pay the crew, keep filings current, and measure delegation quality at the end of the year.

## Required actions
- Hiring: `get_hire_market`, `hire_worker`, `fire_worker`, `promote_worker`, `get_worker_performance`.
- Org design: `assign_report`, `get_org_chart`, `get_delegation_status`, `get_task_queue`.
- Crew configuration: `manage_workforce` (`roster`, `spend_limit`, `specialty`, `certify`, `gaps`, `run_round`), `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`, `buy_ppe`.
- Delegation: `delegate_work_order`.
- Task lifecycle: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`.
- Payroll and compliance: `pay_payroll`, `set_workers_comp`, `file_labour_compliance`, `get_labour_compliance_status`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; entity pickers exist only for the eight `TurnContext` lists (`observation.ts:193-212`). Tasks, org nodes and payroll documents are not among them. The AI cockpit only launches a separate benchmark job.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Hire / fire / promote | Partial - Hire only | Yes - `workerId` picker where declared | Generic job only | No fire/promote in Guided; no market comparison |
| Org tree / assign reports | No | Partial - `managerId` has no picker; read tools output to Inbox | No | No org chart view |
| Roster / specialty / certify / spend limits | Yes - Manage the crew | Yes | No | Gaps list and exam results are raw output |
| Train / coach / warn / autonomy / PP&E | Partial - Train only | Yes | No | No performance trend view |
| Delegate work order | No | Partial - raw key/value form; no worker picker if schema is undeclared | No | No approval or span feedback before submit |
| Task queue / verify / blocker / clarify / refuse / reinstruct | No | Partial - `taskId` must be copied from Inbox output | No | No task card or review queue |
| Payroll / workers' comp / labour filing | No | Yes | No | No payroll card or filing deadline |
| Compliance status | No | Yes - output to Inbox | No | Penalties not surfaced (CRE-04) |
| Delegation quality outcome | No | Yes - conduct and performance reads | Logs only | Not shown in the HUD |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No crew surface: the org chart, roster, task queue, autonomy grants and delegation status are all separate read tools whose output lands as raw text in the Inbox.
- `taskId` and `managerId` are not entity options. Tasks are not in `TurnContext`, so review, re-instruction and blocker flows require copying ids out of the Inbox by hand.
- Guided's People group has only Hire, Manage crew and Train; delegation, task review, payroll and compliance are absent.
- No span-of-control counters or workload badges when assigning reports; over-span errors appear only after submission.
- Payroll and compliance deadlines are not surfaced as dedicated cards; CRE-04's unfiled penalties are not in compliance status.
- The Shop dialog is unreachable even though its people tab duplicates the three Guided actions.
- No seed/opening-scenario selection, so a fixed-seed crew run cannot be reproduced.

## Recommended UX
- Add a **Crew** card: org tree with spans, roster (role, skill, certs, morale, injury), task queue with Verify/Blocker/Clarify/Reinstruct actions, and payroll/compliance summaries with deadlines.
- Add `taskAssignments` and org records to `TurnContext` so `taskId`, `managerId` and `reviewerId` are pickers.
- Add Guided actions: Delegate order, Review task, Pay payroll, File labour compliance.
- Show span limits and workload on the assign-report form, and approval/spend warnings before delegation.
- Surface delegation quality and review backlog in the HUD.
- Add seed/opening-scenario controls.

## Priority
P2 - the tools are all registered, but the management loop is expert-only and invisible in the HUD.

## Acceptance script
1. Start a fixed-seed 365-day session.
2. Hire two foremen and six hands; confirm the 10-hand cap and costs.
3. Assign each hand to a foreman from a manager picker; confirm the span counter.
4. Set specialties, certify one hand, set a spend limit and an autonomy policy.
5. Delegate a queued work order to a qualified hand; confirm approval and fatigue errors are explained.
6. Verify the resulting task from the task queue; re-instruct a refused task.
7. Pay payroll and file labour compliance; confirm deadlines clear and cash posts once.

## Core dependencies (out of scope)
- None: `hire_worker`, `assign_report`, `delegate_work_order`, `verify_task`, `manage_workforce`, `pay_payroll` and `file_labour_compliance` are registered.
- Crew economics (CRE-01) and the unsurfaced filing penalty id (CRE-04) live in `src/farmbench`; CRE-04 also needs a UI surface, noted above.
