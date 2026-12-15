# Hands-off delegator farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/88-hands-off-delegator-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the People desk already renders a crew hierarchy with spans, an autonomy-policy card with a Night projection, a four-lane delegation board and a guided task wizard, but the threshold is a text badge instead of a slider with a live preview, the review inbox offers only approve/reject, and there is no delegation-quality panel, spend-authority strip or coaching surface.

## What the prompt asks for

- An org view showing who supervises whom, spans, the task queue, the review backlog, each worker's quality and reliability, delegation quality, spend authority and the owner's hours.
- Bounded hierarchy actions: promote or hire a foreman, assign reports, and a clean refusal when a span, cycle or role check blocks the move.
- A deliberate autonomy dial: a review threshold from 0 to 1 and an auto-verify switch bound to an employed foreman, each explained in practice.
- Delegation of real work with employment, fatigue, qualification, manager authority, task allowlists and spend limits validated, and an approval path when the foreman must ask.
- A review loop with four outcomes - verify, request clarification, refuse, reinstruct - plus coaching and warnings that move rolling scores.
- Failure learning: an unreviewed failure shows its notice, withheld pay and performance consequence, and a recovery path without blame.
- A season summary comparing calibrated autonomy with blind trust.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Org view with supervisors, reports, spans, quality | partial | partial | no | `CrewHierarchyCard` lists levels (Owner → Manager → Foreman → Specialist → Crew) with a `Span used / limit` badge per worker (`people-desk.tsx:501-555`, `:353-357`); no tree links, no quality column |
| Promote/assign with span, cycle and role refusals | partial | yes | no | `assign_report` and `promote_worker` are engine tools (`delegation.ts:29`, `labor.ts:778-800`); the desk exposes them only as generic worker verbs (`people-desk.tsx:157-168`) |
| Threshold and auto-verify bound to a foreman | partial | partial | no | `DelegationPolicyCard` shows the threshold badge with plain meaning, the auto-verify badge, spend authority and the Night projection (`people-desk.tsx:559-675`); `set_autonomy_policy` is a generic form (`labor-performance.ts:69-107`) |
| Delegation with authority, spend and approval path | partial | partial | no | `delegate_work_order` exists (`delegation.ts:276`); the desk has no delegation button, and spend authority is only a number in the policy row |
| Review with four outcomes, note and score | partial | partial | no | The board offers only Approve/Reject, prefilling `verify_task` with ok/bad (`people-desk.tsx:1367-1384`, `:1846-1847`); `verify_task` is `delegation.ts:69` |
| Delegation-quality number with counts | partial | no | no | Three outcome counts sit inside a policy row (`people-desk.tsx:625-628`); no band, trend or per-foreman quality panel |
| Spend authority with committed spend | partial | partial | no | The policy row prints spend authority (`people-desk.tsx:606-612`); `manage_workforce` opens a form (`action-fields.ts:644-657`), but nothing shows today's committed spend or headroom |
| Coaching and warnings | no | yes | no | `coach_worker` and `warn_worker` exist (`labor-performance.ts:23-51`); no desk surface stages them |
| Withheld pay tied to a failed review | partial | partial | no | The payroll board shows withheld cents (`people-desk.tsx:1112-1136`); the causing review is not shown |
| Season comparison of trust levels | no | no | no | The season recap has no delegation or trust section (`season-recap.tsx:51-130`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **The threshold is not a dial.** It is a badge; the only preview is the "Tonight … → N auto-verified, M fail closed" line, and there is no "last night at the new value" comparison before a change.
- **Auto-verify is a label, not a scoped switch.** The card shows on/off but the scope ("routine tasks above the threshold") is only in a footnote (`people-desk.tsx:669-672`).
- **The org chart is a level list, not a tree.** Reporting links are not drawn, so a cycle or a span breach is only visible as a number.
- **The review inbox is two buttons.** There is no note, no review score, no clarify/refuse/reinstruct, and no effect preview.
- **No delegation-quality panel.** The outcomes are three counts inside a policy row (`people-desk.tsx:625-628`); there is no band, trend or verified/reworked/refused/failed breakdown per foreman.
- **No spend-authority strip.** Spend is a per-policy number with no committed-today or headroom bar, so a limit is discovered only when a delegation is refused.
- **No coaching or warning surface.** `coach_worker` and `warn_worker` exist (`labor-performance.ts:23-51`) but are not staged anywhere in the desk.
- **No failure-to-pay linkage.** Withheld pay appears on the payroll board (`people-desk.tsx:1112-1136`) but not tied to the failed review that caused it.
- **No season comparison of trust levels.** The season recap has no delegation section (`season-recap.tsx:51-130`).
- **No policy preview at all for the slider value.** `set_autonomy_policy` has no front-end field definition, so the form renders a raw number input without labeled stops.

## Proposed UX

- **People desk keeps one hierarchy card but adds a visual spine:** owner node, foreman nodes, hand nodes, each with span `2/4`, a quality chip and a red badge on a blocked link; clicking a node opens a worker card.
- **Delegation policy card gets three controls:** a foreman select (employed foremen only, others disabled with "not employed"), a threshold slider with labeled stops ("review almost everything" at low values, "balanced", "auto-verify only near-certain work" at high values), and an auto-verify switch whose on state reads "covers routine tasks above the threshold".
- **Live preview under the slider:** "At 0.7, last night's 9 tasks would auto-verify 6 and review 3" beside the current saved policy; a `would have` qualifier, not a guarantee.
- **Delegation-quality panel:** one row per foreman with a number, a band, a sparkline, and expandable counts (verified, reworked, refused, failed), so the number never stands alone.
- **Spend authority strip:** per foreman, the limit, committed today and a headroom bar; a delegation over the limit opens an **Approve this order** action in the same card.
- **Review inbox card:** task, worker, foreman note, review score and four buttons - **Verify**, **Clarify**, **Refuse**, **Reinstruct** - with a short preview of what each does to the rolling score.
- **Coaching row on the worker card:** a bounded message field and a Coach or Warn choice, with the count of each shown.
- **Auto-verified tag:** every auto-verified task carries "auto-verified by policy 0.7" and a **Sample review** link that opens the same review card.
- **Primary flow:** People -> read the org and queue -> set one conservative policy with the preview -> delegate one order within authority -> review the items that come back -> sample-review one auto-verified task -> read the quality trend.

## Data and server needs

- Publish the full `delegationPolicies` row the desk already reads (`crew-plan.ts:1091-1130`) plus committed spend, quality counts and a trend series per foreman; `readiness.delegationPolicies` is the current carrier (`people-desk.tsx:1480`).
- Publish the org links (managerId, reports, span) from `get_org_chart` (`delegation.ts:125`) so the tree can draw a real edge, and keep the current level list as a fallback.
- Add a projection for "last night at the candidate threshold" so the slider preview is engine-sourced; if the engine cannot project, the UI says "no projection available" (`crew-plan.ts:1117-1128` shows the current projection only).
- Expose the four review outcomes and the rolling-score effect from `verify_task` (`delegation.ts:69`) and `reinstruct_task` (`delegation.ts:248`), with the review score on the task row.
- Project the withheld-pay link: task id, failed review id, withheld cents, from the settlement path (`labor-payroll.ts:156-215`).
- Add `coach_worker` and `warn_worker` (`labor-performance.ts:23-51`) to the worker-card action set with bounded message inputs.
- Add a delegation section to the season recap input (`game/season-recap.ts:48-66`).

## Accessibility

- Full keyboard path: People desk -> org chart -> policy card -> threshold slider (arrow keys with step announcements, Home/End to stops) -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- The slider exposes a numeric value, a text meaning and keyboard increments; it is never colour-only.
- The preview text is a live region so a keyboard user hears the projected count.
- Units and tabular figures: "0.7", "2.4 hours", "$34 withheld", "$250 authority".
- The quality trend has a text summary and a table toggle; reduced motion stops tree and bar animation.
- 360 px: org chart, policy card and review inbox stack to one column with no horizontal overflow, the tree scrolling vertically only; 44 px outcome buttons and slider handle.
- Axe must be clean on the People desk and with the policy dialog open; 8th-grade copy with autonomy, threshold, auto-verify and withheld pay explained on first use.

## Player mental model and learnability

- **Prerequisites:** a boss can hand work to someone else; that person may get it right or wrong; trust has to be earned; a worker has hours and limits.
- **Likely misconception:** that auto-verify means "no one checked"; the correction is a visible "auto-verified by policy 0.7" tag on every such task and a sample review the player can always open.
- **First success:** set one conservative policy, see the backlog shrink, and verify one auto-verified task to confirm it was right.
- **Teaching order:** manual review first, then promote a foreman, then assign one report, then a low threshold, then auto-verify on routine work only, then coaching after a failure.
- **Safe practice:** practice mode with a forgiving crew; policy changes are reversible; a task can be reinstruced rather than abandoned.

## Usability risks

- **The threshold is read as a quality score** - prevention: the slider labels say what it does ("auto-verify above this confidence"), not "quality"; recovery: the preview shows the night's outcome at the new value.
- **Auto-verified work is mistaken for unreviewed work** - prevention: every auto-verified task carries a tag and a link to the policy that passed it; recovery: the sample-review action.
- **A withheld paycheck is blamed on the worker** - prevention: the task card ties the withholding to the failed review and shows the review score; recovery: coaching and reinstruction.
- **A delegation number is trusted without its basis** - prevention: the quality panel always expands to the counts behind it; recovery: the trend table.
- **The threshold preview is read as a guarantee** - prevention: it says "would have" and the receipt reports what actually happened; recovery: the quality counts reconcile the difference.
- **Auto-verify is switched on with no visible scope** - prevention: the switch states what it covers and links the sample review; recovery: the policy receipt lists the tasks it passed.
- **A spend refusal is silent** - prevention: "approval required" appears with the limit and the amount; recovery: raise the limit or approve in the same card.
- **The org chart shows a link the state does not have** - prevention: draw edges from published manager ids only; recovery: the worker card's manager line is the source of truth.

## Emotional experience and pacing

- **Before:** cautious ownership - I want this to run without me, and I am not sure it will.
- **During:** a calm, watchful tension while the backlog moves and the foreman's decisions come in.
- **After:** quiet pride when a night auto-verifies cleanly; a sober beat when one fails, followed by a clear recovery.
- **Peak and ending:** the peak is a fully auto-verified night with zero rework; the ending is the season summary showing what calibrated trust earned against blind trust. Remove anxiety without information: every silent skip becomes a named notice.

## Juice and feedback moments

- **Policy applied** (level 1): the threshold notch snaps and the "last night" preview updates in place; reduced motion: instant value; sound: none.
- **Night review settles** (level 2): the auto-verified count ticks up while the inbox count ticks down, ending on the settled numbers; reduced motion: final counts; sound: a soft stamp, opt-in.
- **Failed review** (level 2): an amber card holds the task and the withheld amount with both numbers visible; reduced motion: static card; sound: one low note, opt-in.
- **Foreman promoted** (level 3): the org chart grows a node and the delegation desk unlocks with a short summary of what changed; reduced motion: static tree; sound: a warm short chord, opt-in.

## Open questions

- Does a 0-1 threshold mean anything to a student, or does it need three named trust levels (cautious, balanced, trusting) that map to numbers underneath?
- How many tasks should a night auto-verify before the player stops believing they were checked - and does a mandatory sample review help?
- Should delegated work ever be completely invisible to the player, or is there always a line in the daily digest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Delegation controls are locked until a real hire exists, and the lock states why.
- [ ] A threshold change previews how many of last night's tasks would have been auto-verified at the new value.
- [ ] Every auto-verified task is labeled as such and can be opened for a sample review.
- [ ] A blocked delegation states the specific guard (span, cycle, role, spend, qualification) and the next valid action.
- [ ] Withheld pay is tied on screen to the failed review that caused it.
- [ ] Reliability, performance and delegation quality are shown as distinct numbers with their counts.
- [ ] The org chart cannot show a supervisor link the state does not have.
- [ ] Each stage (org, policy, delegation, review, failure recovery) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON, task id or worker id appears on the desk; tasks read by chore and workers by name, with an id only as secondary text.
- [ ] The threshold is bounded 0-1 with a step, default and text meaning; hours are bounded by capacity; spend by authority; each number is unit-labelled.
- [ ] The policy preview shows last night's outcome at the candidate value and the current policy beside it before the change is confirmed.
- [ ] Policy, delegation and review each end in an in-dialog receipt with `Do another`, and the queue row updates on the same screen.
- [ ] An unavailable worker is listed with its reason; the auto-verify switch names its scope.
- [ ] The desk and policy dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a threshold change previews the projected auto-verify count and the receipt reports the actual count, and a delegation over the spend limit returns "approval required" with the limit shown.

## Core dependencies (out of scope)

- Review-score math, threshold interaction with criticality, span limits, spend-authority caps and Night failure ordering are engine rules; the UI displays their outcome and never recomputes them.
- Whether auto-verification can run without an owner present, and how a critical override is decided, are engine authority; the UX shows the decision and its reason.
- Withheld-pay amounts and coaching bounds are engine/settlement truth.
- If the engine does not publish a per-night auto-verify projection, the preview shows "no projection available" instead of an invented count.
