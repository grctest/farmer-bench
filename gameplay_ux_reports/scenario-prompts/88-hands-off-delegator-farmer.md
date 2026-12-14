# Hands-off delegator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/88-hands-off-delegator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the People desk shows generic task records and a hierarchy sorted by role words, but the whole calibration loop - autonomy policy, real supervisor authority, review outcomes, spend limits, auto-verify labels and delegation quality - has no player-facing surface, even though the engine already computes all of it.

## What the prompt asks for

- See the org before delegating: who supervises whom, the task queue, the review backlog, worker quality and reliability, delegation quality, spend authority and the owner's hours.
- Build a bounded hierarchy: promote or hire a foreman, assign reports, and be refused cleanly on span, cycle or role limits.
- Set the autonomy dial deliberately: bind a review threshold (0-1) and an auto-verify choice to an employed foreman, explaining each in practice.
- Delegate real work with employment, fatigue, qualification, manager authority, allowlists and spend limits validated, and a clear approval path.
- Close the review loop: verify, clarify, refuse or reinstruct, coach or warn, and watch each outcome move rolling scores.
- Learn from failure: a notice, withheld pay and a performance consequence, recoverable without blame.
- Compare trust levels in a season summary: calibrated autonomy next to blind trust.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Org chart from real supervisor links with spans and owner capacity | partial | no | no | `CrewHierarchyCard` groups workers by role words (`people-desk.tsx:284-340`, `crew-plan.ts:417-465`); the engine returns a supervisor tree from `get_org_chart` (`delegation.ts:120-135`) and readiness carries `managerId`, `directReports`, `spanUsed`, `spanLimit` (`observe.ts:1526-1535`), none of it surfaced |
| Promote or assign a report, with clean refusal on span, cycle or role | partial | partial | no | `assign_report` (`delegation.ts:29`) and `promote_worker` (`labor.ts:773`) exist only as raw tools; hiring is `action-catalog.ts:425-431`; no org-chart action surface |
| Autonomy policy card: threshold slider, auto-verify switch, foreman selector | no | no | no | `set_autonomy_policy` (`labor-performance.ts:69-108`); no catalog entry, no card; readiness `reviewThreshold`/`autoVerify` (`observe.ts:1532-1534`) are unread |
| "At 0.7, last night's 9 tasks would auto-verify 6" preview | no | no | no | `get_worker_performance` reports the current threshold and auto-verify (`labor-performance.ts:111-140`) but no per-night projection is published or shown |
| Task queue with review states, delegated-by tag and a "needs you" filter | partial | partial | no | `people-desk.tsx:890-955` renders `taskQueue` (`crew-plan.ts:277-319`) with id, kind, status, worker, due, days left and priority; `get_task_queue` (`delegation.ts:136-160`) also has manager, progress and review outcome, which the desk drops; no filter |
| Review inbox with four outcomes | partial | partial | no | `verify_task` supports ok/bad only (`delegation.ts:69-118`); `refuse_task`, `request_task_clarification` and `reinstruct_task` exist (`delegation.ts:190-248`); the desk offers two generic duty buttons (`people-desk.tsx:133-143`, `595`) |
| Auto-verified task labelled and open to sample review | no | no | no | Nothing labels an auto-verified task; `taskReviewScore` (`observe.ts:1535`) is unread; `verify_task` can always review but there is no entry point from the label |
| Spend authority strip with limit, committed spend and headroom | no | no | no | Readiness `spendLimitCents` (`observe.ts:1485`) is unread; `manage_workforce action=spend_limit` (`workforce.ts:201-218`) has no UI; `delegate_work_order` returns `APPROVAL_REQUIRED` over the limit (`delegation.ts:276-300`) |
| Delegation-quality panel with the counts behind it | no | no | no | `delegationQuality` is computed (`worker-performance.ts:62`) and returned by `get_worker_performance` (`labor-performance.ts:111-140`); no panel, no trend |
| Withheld pay tied to the failed review that caused it | no | no | no | `withheldPayCents` is published in readiness (`observe.ts:1498`) and `reviewWithheldCents` by the performance tool; no UI shows either |
| Coaching and warnings with their limits | partial | no | no | `coach_worker` and `warn_worker` (`labor-performance.ts:23-66`) are raw tools; no catalog entry or bounded-use explanation |
| Season summary comparing calibrated trust with blind trust | partial | no | no | `season-recap.tsx:50-165` is a generic money/score recap with no delegation comparison |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- No policy card: the threshold, auto-verify switch and foreman binding exist only in `set_autonomy_policy` (`labor-performance.ts:69-108`) and have no frontend entry.
- The org chart is a role sort, not an org tree: `crewHierarchy` buckets by `/foreman/`, `/manager/` and similar words (`crew-plan.ts:417-465`), so a worker can appear under Foreman without actually reporting to one; `get_org_chart` (`delegation.ts:120-135`) already returns the real tree.
- `readiness.crew` carries `managerId`, `directReports`, `spanUsed`, `spanLimit`, `reviewThreshold`, `autoVerify`, `taskReviewScore`, `spendLimitCents`, `withheldPayCents` and `performance` (`observe.ts:1474-1560`); the desk reads only certification and exam fields (`people-desk.tsx:545-572`).
- No review inbox: `verify_task`'s outcome is a journal line, and the destructive/constructive alternatives (`refuse_task`, `request_task_clarification`, `reinstruct_task`) are buried in the tool index.
- No auto-verified label anywhere, so the prompt's central misconception ("auto-verify means no one checked") cannot even arise as a visible state, let alone be corrected.
- No delegation-quality number or trend, and no counts (verified, reworked, refused, failed) behind it.
- No spend authority strip, no approval path when a foreman hits the limit, and no way to raise the limit from the same card.
- No withheld-pay reconciliation: the amount exists in readiness but is not tied to the failed review on screen.
- `suggestions.ts` has no delegation suggestion (only crew rest at `suggestions.ts:290-298`), so a growing review backlog produces no card.
- `worker-task-wizard.tsx:29-235` stages a chore, worker and hours into `assign_task`, but has no delegation, review or policy step.

## Proposed UX

- **People desk, delegation section (progressive disclosure: one summary card, three drawers):** an Org chart card with an autonomy summary; expanding it reveals Delegation policy, Review inbox and Delegation quality, one at a time.
- **Org chart:** a small tree - owner at top, foremen, workers - each node with a name, role, span count ("3 of 5 reports") and a red badge on a blocked link; clicking a node opens its worker card with Manager, Reports, Spend limit and Policy. A "Promote foreman" and "Assign report" action live on the node, and a refusal names the guard ("Cycle: Ana cannot report to Maya, who reports to Ana.").
- **Delegation policy card:** a foreman selector, a threshold slider with labelled stops ("review almost everything" at low values, "auto-verify only near-certain work" at high values), an auto-verify switch, and a live line: "At 0.7, last night's 9 tasks would auto-verify 6, review 3." Preview before apply; the value is shown numerically and as a word.
- **Task queue:** rows with state chips (proposed, queued, in progress, awaiting review, blocked, done), a delegated-by tag, an "auto-verified 0.7" tag where true, and a "Needs you" filter; each row opens its review card.
- **Review inbox:** one card per item with the task, worker, foreman's note, review score and four outcomes - Verify, Needs clarification, Refuse, Reinstruct - each previewing its effect on the worker's rolling score and the withheld pay.
- **Spend authority strip:** each foreman's limit, today's committed spend and a headroom bar; an approve-for-this-order action appears when a delegation returns `APPROVAL_REQUIRED`.
- **Delegation-quality panel:** one number per foreman with a band and a small trend line, expandable to the counts behind it (verified, reworked, refused, failed) and a "what moved it" list.
- **Failure recovery card:** "Task T-118 failed review after auto-verify. Pay withheld $34. Coaching suggested." with the failed review, the withheld amount and the recovery actions together.
- **Season recap delegation section:** calibrated-autonomy path next to blind-trust path with the same numbers - rework, withheld pay, failed reviews, final delegation quality.

## Data and server needs

- Add a `DelegationDeskView` to `protocol.ts`/`DeskViews`: org nodes (workerId, managerId, reports, spanUsed, spanLimit), policy (foremanId, threshold, autoVerify, lastNightProjection), review items (taskId, workerId, managerId, score, autoVerified, withheldCents, outcomes), spend (foremanId, limitCents, committedCents), quality (foremanId, value, band, trend, counts).
- Project `readiness.crew` (`observe.ts:1474-1560`) into the desk instead of filtering it through `trainingProgress`.
- Expose `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `set_autonomy_policy`, `delegate_work_order`, `verify_task`, `reinstruct_task`, `coach_worker`, `warn_worker` and `manage_workforce action=spend_limit` as structured desk data.
- Publish a per-night auto-verify projection for a hypothetical threshold, or return an explicit "no projection available".
- Return the cause of each withheld amount and the review that caused it, so the card is not assembled from two unrelated numbers.

## Accessibility

- Full keyboard path: People desk -> Org chart -> policy card -> threshold slider (arrow keys, announced steps) -> preview -> apply; focus is trapped and restored.
- The threshold slider exposes a numeric value, a text meaning and keyboard increments; it is never colour-only.
- Units and tabular figures: "0.7", "2.4 hours", "$34 withheld", "$250 authority".
- The delegation-quality trend has a text summary and a table toggle; the org chart has a list view with explicit "reports to" rows.
- Reduced motion stops the tree and bar animations; the settled state appears immediately.
- Eighth-grade copy; "autonomy", "threshold", "auto-verify" and "withheld pay" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** a boss can hand work to someone else; that person may get it right or wrong; trust has to be earned; a worker has hours and limits.
- **Likely misconception:** that auto-verify means "no one checked". The correction is a visible "auto-verified by policy 0.7" tag on every such task plus a sample review the player can always open.
- **First success:** set one conservative policy, see the backlog shrink, then verify one auto-verified task yourself and confirm it was right.
- **Teaching order:** manual review first, then promote a foreman, then assign one report, then a low threshold, then auto-verify on routine work only, then coaching after a failure.
- **Safe practice:** practice mode with a forgiving crew; policy changes are reversible; a task can be reinstructed rather than abandoned.

## Usability risks

- **The threshold is read as a quality score** - prevention: labels say what it does ("auto-verify above this confidence"), never "quality"; recovery: the preview shows the night's outcome at the new value.
- **Auto-verified work is mistaken for unreviewed work** - prevention: every auto-verified task carries a tag and a link to the policy that passed it; recovery: the sample-review action.
- **A withheld paycheck is blamed on the worker** - prevention: the task card ties the withholding to the failed review and shows the review score; recovery: coaching and reinstruction.
- **A delegation number is trusted without its basis** - prevention: the quality panel always expands to the counts behind it; recovery: the trend table.
- **The org chart shows a link the state does not have** - prevention: render only `get_org_chart`/`managerId` links, never role guesses; recovery: a refresh from the server tree.

## Emotional experience and pacing

- **Before:** cautious ownership - I want this to run without me, and I am not sure it will.
- **During:** calm, watchful tension while the backlog moves and the foreman's decisions arrive.
- **After:** quiet pride when a night auto-verifies cleanly; a sober beat when one fails, followed by a clear recovery.
- **Peak and ending:** the peak is a fully auto-verified night with zero rework; the ending is the recap that shows what calibrated trust earned against blind trust. Remove anxiety without information: every silent skip becomes a named notice.

## Juice and feedback moments

- **Policy applied** (level 1): the threshold notch snaps and the "last night" preview updates in place; reduced motion: instant value; sound: none.
- **Night review settles** (level 2): the auto-verified count ticks up while the review-inbox count ticks down, ending on the settled numbers; reduced motion: final counts; sound: a soft stamp, opt-in.
- **Failed review** (level 2): an amber card holds the task and the withheld amount with both numbers visible; reduced motion: static card; sound: one low note, opt-in.
- **Foreman promoted** (level 3): the org chart grows a node and the delegation desk unlocks with a short summary of what changed; reduced motion: static tree; sound: a warm short chord, opt-in.

## Open questions

- Does a 0-1 threshold mean anything to a student, or does it need three named trust levels (cautious, balanced, trusting) mapped to numbers underneath?
- How many tasks should a night auto-verify before the player stops believing they were checked - and does a mandatory sample review help?
- Should delegated work ever be completely invisible to the player, or is there always a line in the daily digest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Delegation controls are locked until a real hire exists, and the lock states why.
- [ ] A threshold change previews how many of last night's tasks would have been auto-verified at the new value.
- [ ] Every auto-verified task is labelled as such and can be opened for a sample review.
- [ ] A blocked delegation states the specific guard (span, cycle, role, spend, qualification) and the next valid action.
- [ ] Withheld pay is tied on screen to the failed review that caused it.
- [ ] Reliability, performance and delegation quality are shown as distinct numbers with their counts.
- [ ] The org chart cannot show a supervisor link the state does not have.
- [ ] Each stage (org, policy, delegation, review, failure recovery) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Review-score math, threshold interaction with criticality, span limits, spend-authority caps and Night failure ordering are engine rules; the UI displays their outcome and never recomputes them.
- Whether auto-verification can run without an owner present, and how a critical override is decided, are engine authority; the UX shows the decision and its reason.
- Withheld-pay amounts and coaching bounds are engine/settlement truth.
- If the engine does not publish a per-night auto-verify projection, the preview shows "no projection available" instead of an invented count.

## Progress (2026-12-13)

- **Ledger:** Needs core work - core-deferred (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No policy card: the threshold, auto-verify switch and foreman binding exist only in `set_autonomy_policy` (`labor-performance.ts:69-108`) and have no frontend entry. - core-blocked (partial plan marks this Needs core work)
  - The org chart is a role sort, not an org tree: `crewHierarchy` buckets by `/foreman/`, `/manager/` and similar words (`crew-plan.ts:417-465`), so a worker can appear under Foreman without actually reporting to one; `get_org_chart` (`delegation.ts:120-135`) already returns the real tree.
  - `readiness.crew` carries `managerId`, `directReports`, `spanUsed`, `spanLimit`, `reviewThreshold`, `autoVerify`, `taskReviewScore`, `spendLimitCents`, `withheldPayCents` and `performance` (`observe.ts:1474-1560`); the desk reads only certification and exam fields (`people-desk.tsx:545-572`). - core-blocked (partial plan marks this Needs core work)
  - No review inbox: `verify_task`'s outcome is a journal line, and the destructive/constructive alternatives (`refuse_task`, `request_task_clarification`, `reinstruct_task`) are buried in the tool index. - core-blocked (partial plan marks this Needs core work)
  - No auto-verified label anywhere, so the prompt's central misconception ("auto-verify means no one checked") cannot even arise as a visible state, let alone be corrected. - core-blocked (partial plan marks this Needs core work)
  - No delegation-quality number or trend, and no counts (verified, reworked, refused, failed) behind it.
  - No spend authority strip, no approval path when a foreman hits the limit, and no way to raise the limit from the same card. - core-blocked (partial plan marks this Needs core work)
  - No withheld-pay reconciliation: the amount exists in readiness but is not tied to the failed review on screen. - core-blocked (partial plan marks this Needs core work)
  - `suggestions.ts` has no delegation suggestion (only crew rest at `suggestions.ts:290-298`), so a growing review backlog produces no card. - core-blocked (partial plan marks this Needs core work)
  - `worker-task-wizard.tsx:29-235` stages a chore, worker and hours into `assign_task`, but has no delegation, review or policy step.
- **Verification:** spot-checked in source: `people-desk.tsx:1158` uses `delegationLanes`; the policy card, review inbox, auto-verify label and spend authority remain absent.
