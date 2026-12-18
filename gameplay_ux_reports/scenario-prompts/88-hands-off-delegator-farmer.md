# Hands-off delegator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/88-hands-off-delegator-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported - and the most consequential stale-reference finding in this batch.** The People desk already presents a delegation policy card (threshold with a plain meaning, auto-verify state, a "last night this would have auto-verified" projection, spend authority and outcome counts), a crew hierarchy, and a delegation board with task lanes and a critical-unreviewed backlog. But every control that would change or review that state is keyed to an uncatalogued tool: `set_autonomy_policy` (`:569-571`), `verify_task` (`:1845`), `delegate_work_order`, `reinstruct_task`, `get_org_chart`, `get_task_queue` and `get_delegation_status` have zero Guided Farm catalog entries. The player can read a sophisticated delegation model but cannot set the dial, approve a task or delegate an order from Guided Farm; the buttons silently vanish.

## What the prompt asks for

- See the org: who supervises whom, the task queue, review backlog, worker quality, delegation quality, spend authority and owner hours.
- Build a bounded hierarchy: promote or assign a foreman, with span, cycle and role refusals named.
- Set the autonomy dial: bind a 0-1 review threshold and an auto-verify choice to an employed foreman, with a plain meaning.
- Delegate real work: validate employment, fatigue, qualification, authority, allowlists and spend limits, with an approval path.
- Close the review loop: verify, clarify, refuse or reinstruct, coach or warn, and see rolling scores move.
- Learn from failure: unreviewed failure notice, withheld pay, performance consequence and blame-free recovery.
- Compare calibrated autonomy with blind trust in the season summary.
- Policy preview ("last night this would have auto-verified 6 of 9"), delegation preview and review preview before commitment.
- In-dialog receipts with `Do another` and a task-row state change on the same screen.
- No raw task/worker id as a primary label; threshold bounded 0-1 with a text meaning and keyboard steps.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Org chart with supervisors, reports, spans | partial | no | no | `src/_astro/src/components/game/people-desk.tsx:502-559` crew hierarchy by level |
| Set autonomy policy (threshold + auto-verify) | no | no | partial | card reads policy `:560-674`, but `set_autonomy_policy` has no catalog entry (grep = 0) |
| Threshold plain meaning and projection | yes | no | no | `src/_astro/src/components/game/people-desk.tsx:595-621`, explanation `:667-672` |
| Auto-verify tags and sample review | partial | no | no | auto-verified task ids listed `:628-639`; review action uncatalogued |
| Task queue with state lanes | partial | no | no | `src/_astro/src/components/game/people-desk.tsx:1264-1418` delegation lanes and `src/_astro/src/game/crew-plan.ts` taskQueue |
| Critical-unreviewed backlog | yes | no | no | `src/_astro/src/components/game/people-desk.tsx:1296-1309` |
| Verify / reinstruct / clarify / refuse | no | no | no | `actions.find(toolName === 'verify_task')` `:1845` returns undefined; no catalog entry |
| Delegate a work order | no | no | no | no `delegate_work_order` in `src/_astro/src/game/action-catalog.ts` |
| Spend authority strip with headroom | partial | no | no | policy card prints spend authority `:606-611`; no strip/bar |
| Promotion/unavailability with reasons | partial | no | no | worker option groups at `src/_astro/src/game/entity-options.ts:24-30` |
| Withheld pay tied to failed review | partial | no | no | withheld totals `src/_astro/src/components/game/people-desk.tsx:1040-1044`, not tied to a task |
| Reliability / performance / delegation quality distinct | partial | no | no | worker skill/reliability shown, no delegation-quality number with counts |
| Season calibrated-vs-blind comparison | no | no | no | no such section in `src/_astro/src/components/game/season-recap.tsx` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |

## Gaps

- `DelegationPolicyCard` looks up `set_autonomy_policy` (`src/_astro/src/components/game/people-desk.tsx:569-571`) and renders the button only if found (`:643-654`); with zero catalog entries, a player can read the threshold but cannot change it.
- `DelegationBoard` is passed `verify={actions.find(a => a.toolName === 'verify_task')}` (`src/_astro/src/components/game/people-desk.tsx:1845`), and `verify_task` is absent from the catalog; approve/reject buttons at `:1366-1384` never render. This is a stale reference comparable to the lease wizard's wrong settle tool.
- `delegate_work_order`, `reinstruct_task`, `get_org_chart`, `get_task_queue` and `get_delegation_status` are all absent from `src/_astro/src/game/action-catalog.ts`; the board is effectively read-only.
- `manage_workforce` has one catalog entry (used for spend limits at `src/_astro/src/components/game/people-desk.tsx:572-574, 655-665`) but it is a generic form, not a per-foreman authority strip with today's committed spend and headroom.
- Crew hierarchy is an ordered list by level (`:502-559`), not a tree with span counts and a red badge on a blocked link; cycles are not shown.
- Auto-verified tasks are listed as raw ids (`src/_astro/src/components/game/people-desk.tsx:633-637`), not named by chore and worker, and there is no sample-review action.
- Review outcomes are counted (`:623-627`) but a specific withheld amount is not tied on screen to the failed review that caused it.
- No season summary comparing calibrated autonomy with blind trust.
- Task ids are primary labels in the board (`src/_astro/src/components/game/people-desk.tsx:1331`), contrary to the prompt.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`); no old/new threshold or actual-vs-projected auto-verify count.

## Proposed UX

- **Org chart** on the People desk: a small tree (owner → foremen → workers) with a span count per node and a red badge on a blocked link; clicking a node opens the existing worker card. Render a refused link only if the engine publishes it - never draw a supervisor link the state does not have.
- **Delegation policy card** stays, but wire `Set autonomy policy` to a catalogued action: foreman selector with ineligible foremen disabled and the reason, threshold slider 0-1 with labelled stops and keyboard steps, auto-verify switch naming its scope ("routine tasks above the threshold"), and the "last night would have auto-verified 6 of 9" preview as a live region.
- **Task queue** keeps its lanes and adds state chips (proposed, queued, in progress, awaiting review, blocked, done), a delegated-by tag and a "needs you" filter.
- **Review inbox** card per item with task, worker, foreman note, review score and four outcome buttons (verify, clarify, refuse, reinstruct) routed through a catalogued `verify_task`/`reinstruct_task`.
- **Spend authority strip**: each foreman's limit, today's committed spend and a headroom bar; an over-limit delegation returns "approval required" with the limit shown and an Approve action in the same card.
- **Delegation-quality panel**: one number per foreman with a band, trend line and expandable counts (verified, reworked, refused, failed).
- **Policy/delegation/review receipts**: old/new threshold with the night's projection, delegated order with hours and spend, or review outcome and score effect, plus `Do another` and an in-place row state change.
- **Season summary** section comparing calibrated autonomy with blind trust.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `set_autonomy_policy`, `verify_task`, `reinstruct_task`, `delegate_work_order`, `get_org_chart`, `get_task_queue` and `get_delegation_status` in the Guided Farm catalog; this is the single highest-value fix for this prompt.
- Publish a per-night auto-verify projection ("would have verified 6 of 9") and the actual count separately, so the preview can say "would have" and the receipt can report what happened.
- Publish withheld-pay amounts tied to the failing task and review score; publish reliability, performance and delegation quality as distinct numbers with their counts.
- Publish org links with span counts, cycle flags and role checks, and spend authority with committed spend and headroom.
- Keep review-score math, criticality interaction and Night failure ordering engine-owned; show the decision and its reason (`src/_elysia/app/src/redact.ts:47-95`).
- Worker and task ids are secondary text only.

## Accessibility

- Keyboard: People desk → Org chart → policy card → threshold slider (arrow keys, Home/End, step announcements) → confirm; focus trapped and restored.
- The threshold slider has a numeric value, a text meaning and keyboard increments; it is never colour-only.
- Units and tabular figures: "0.7", "2.4 hours", "$34 withheld", "$250 authority".
- Delegation-quality trend has a text summary and a table toggle; the preview text is a live region.
- Reduced motion stops tree and bar animations (`src/_astro/src/styles/global.css:216`); Escape closes dialogs with a discard guard and returns focus.
- 360 px: org chart, policy card and review inbox stack to one column; the tree scrolls vertically only; 44 px targets; axe clean.

## Player mental model and learnability

- **Prerequisites:** a boss can hand work to someone else; that person may get it right or wrong; trust must be earned; a worker has hours and limits.
- **Likely misconception:** auto-verify means "no one checked". Correct with a visible "auto-verified by policy 0.7" tag and a sample-review action.
- **First success:** set one conservative policy, watch the backlog shrink and verify one auto-verified task yourself.
- **Teaching order:** manual review → promote a foreman → assign one report → low threshold → auto-verify routine work → coaching after failure.
- **Safe practice:** practice mode with a forgiving crew; policy changes reversible; tasks reinstructed rather than abandoned.

## Usability risks

- **The threshold is read as a quality score** - prevention: slider labels say what it does, not "quality"; recovery: preview shows the night's outcome at the new value.
- **Auto-verified work is mistaken for unreviewed** - prevention: tag and link to the policy that passed it; recovery: sample-review action.
- **Withheld pay is blamed on the worker** - prevention: tie withholding to the failed review and score; recovery: coaching and reinstruction.
- **A delegation number is trusted without its basis** - prevention: expand the quality panel to counts; recovery: the trend table.
- **The threshold preview is read as a guarantee** - prevention: "would have" wording; recovery: receipt reports the actual count.
- **Auto-verify is switched on with no visible scope** - prevention: the switch names scope and links sample review; recovery: the policy receipt lists tasks passed.
- **A spend refusal is silent** - prevention: "approval required" with limit and amount; recovery: raise the limit or approve in the same card.

## Emotional experience and pacing

- **Before:** cautious ownership - I want this to run without me, and I am not sure it will.
- **During:** calm watchful tension as the backlog moves; decision surfaces at level 1.
- **After:** quiet pride on a clean auto-verified night; a sober beat on failure with a clear recovery.
- **Peak and ending:** the peak is a fully auto-verified night with zero rework; the ending is the season summary showing what calibrated trust earned. Remove anxiety without information: every silent skip becomes a named notice.

## Juice and feedback moments

- **Policy applied** (level 1): the threshold notch snaps and the "last night" preview updates in place; reduced motion: instant value; sound: none.
- **Night review settles** (level 2): auto-verified count ticks up while review inbox count ticks down, ending on settled numbers; reduced motion: final counts; sound: soft stamp, opt-in.
- **Failed review** (level 2): an amber card holds the task and withheld amount with both numbers visible; reduced motion: static card; sound: one low note, opt-in.
- **Foreman promoted** (level 3): the org chart grows a node and the desk unlocks with a short summary; reduced motion: static tree; sound: warm chord, opt-in.

## Open questions

- Does a 0-1 threshold mean anything to a student, or does it need three named trust levels mapping to numbers?
- How many tasks should a night auto-verify before the player stops believing they were checked - does a mandatory sample review help?
- Should delegated work ever be completely invisible, or is there always a line in the daily digest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Delegation controls are locked until a real hire exists, and the lock states why.
- [ ] A threshold change previews how many last-night tasks would have been auto-verified.
- [ ] Every auto-verified task is labelled and openable for sample review.
- [ ] A blocked delegation states the specific guard and next valid action.
- [ ] Withheld pay is tied on screen to the failed review.
- [ ] Reliability, performance and delegation quality are distinct numbers with counts.
- [ ] The org chart cannot show a supervisor link the state does not have.
- [ ] No raw tool name, JSON, task id or worker id is a primary label.
- [ ] The threshold is bounded 0-1 with step, default and text meaning; hours and spend bounded.
- [ ] The desk and policy dialog render at 360 px without overflow and pass axe clean.
- [ ] A test names the behaviour: a threshold change previews projected auto-verifies, the receipt reports actual, and an over-limit delegation returns "approval required" with the limit.

## Core dependencies (out of scope)

- Review-score math, threshold interaction with criticality, span limits, spend caps and Night failure ordering are engine rules.
- Whether auto-verification can run without an owner present, and how a critical override is decided, are engine authority.
- Withheld-pay amounts and coaching bounds are engine/settlement truth.
- Exposing the seven delegation tools in the Guided Farm catalog is a frontend/server action-surface change; the engine tools already exist.
