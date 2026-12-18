# Foreman - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-02-foreman.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — strong supervision telemetry, weak policy decision.** The People desk treats the foreman as a distinct supervisor: `WorkerCard` adds a `Foreman` badge and shows span, morale, no-show, certifications, "Blocked: ... · try ..." capabilities and duty counts (`src/_astro/src/components/game/people-desk.tsx:300-441`), and a `DelegationPolicyCard` shows a review threshold with plain meaning, auto-verify on/off, spend authority, projected auto-verified vs fail-closed critical tasks and outcomes (`people-desk.tsx:560-676`). `DelegationBoard` has four lanes plus a "critical unreviewed — review these first" banner (`people-desk.tsx:1264-1310`), and `workerReadiness`/`delegationPolicy` are honest projections (`src/_astro/src/game/crew-plan.ts:954-1060`). What is missing is the *grant* decision: an autonomy dialog that states exactly what the threshold and auto-verify authorise before `Grant`, a five-person span visibly enforced, an explicit allowlist/blocked list with spray and harvest locked, and an "auto-verify off by default" floor explained. The policy today is a numeric threshold in a generic form, not a trust dial.

## What the prompt asks for

- Make the foreman a distinct supervisor: hired or promoted, span of five, defined allowed tasks.
- Show blocked operations: spray and harvest are not the foreman's to run.
- Make review authority explicit and revocable: policy with review threshold and auto-verify switch.
- Teach fail-closed review: critical work without review does not quietly complete.
- Keep the human side: wages, morale, no-show, injury and resignation affect the plan.
- Guided Farm foreman card with span and `Review authority: not granted` chip, delegation board, suggestion cards, journal/inbox.
- Manual Foreman detail tabs and `Labour`/`Delegation` tools for hire/promote, policy, verify, coach.
- AI Crew job view with assignments, policy, reviews and `not authorised` refusals.
- Autonomy dialog: bounded 0-100% threshold slider with a sentence per stop, auto-verify toggle with floor stated and off by default, `Grant` disabled until the summary is shown; pickers over ids.
- Deal line before `Grant` and in-dialog receipts for policy and reviews.
- Accessibility: span/policy as text + icons, slider announces each stop, units, reduced motion, tooltips, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Foreman distinct role card with span | partial | yes | no | `Foreman` badge + `Span N / M` (`people-desk.tsx:300-316,354-358`) |
| `Review authority: not granted` chip | partial | yes | no | "No threshold set" / "Auto-verify off" badges (`people-desk.tsx:595-605`); no explicit "not granted" state |
| Allowed vs blocked task list with locks | no | partial | no | Generic "Blocked: ... · try ..." line (`people-desk.tsx:407-414`); no allowlist panel for spray/harvest |
| Autonomy dialog with threshold + auto-verify | no | partial | no | `set_autonomy_policy` opens generic form (`people-desk.tsx:569-571,643-653`) |
| Summary of what policy authorises before Grant | no | no | no | Threshold shown after grant only; explainer text at `people-desk.tsx:667-672` is static |
| Fail-closed critical work visible | partial | yes | no | "critical unreviewed — review these first" banner (`people-desk.tsx:1296-1309`); projection labeled `estimate` (`:619-621`) |
| Review queue with Approve/Reject | partial | yes | no | In-review lane with verify prefill (`people-desk.tsx:1366-1370,1283-1289`) |
| Span of five enforced with next action | no | partial | no | `spanUsed/spanLimit` shown (`crew-plan.ts:1037-1038`); no 6th-report refusal UI |
| Wage, morale, no-show, injury, resignation | partial | yes | partial | Badges for morale/no-show/injured/ill/off (`people-desk.tsx:317-368`); resignation copy absent |
| Policy grant / review receipt in dialog | no | no | no | Shared receipt stage unused here (`game-flows.tsx:216,295`) |
| Unscored work reads `Not scored`, never auto-approved | no | partial | no | No explicit unscored state; threshold is a floor (`people-desk.tsx:667-672`) |
| AI view of granted policy and approvals | no | no | no | Decision trace only groups tool calls (`decision-trace-panel.tsx:230-232`) |

## Gaps

- **No grant dialog.** `set_autonomy_policy` is opened as a generic action (`people-desk.tsx:643-653`); the prompt's "state in plain sentences what the threshold and auto-verify authorise before Grant" is not met. The static explainer (`:667-672`) is not tied to a proposed value.
- **No sentence-per-stop slider.** The threshold is displayed as a number `0.xx` plus `thresholdMeaning` (`people-desk.tsx:598-601`); there is no bounded 0-100 slider with a sentence at each stop and an accessible announce per stop.
- **No explicit allowlist/blocklist panel.** Spray and harvest blocking is not shown as a locked list with reasons before assignment; the generic "Blocked" line (`people-desk.tsx:407-414`) depends on engine-published `blockedCapabilities`, so nothing guarantees spray/harvest are named.
- **Span not enforced visibly.** `spanUsed/spanLimit` (`crew-plan.ts:1037-1038`) is a badge, not a gate with "Release a report / Hire another foreman."
- **"Not scored" is absent.** The policy explainer says the threshold is a floor (`people-desk.tsx:667-672`) but an unscored task has no explicit state, so it could be mistaken for auto-approvable.
- **Raw ids everywhere.** `policy.managerId` (`people-desk.tsx:594`), auto-verified task ids (`:633-636`) and delegation board ids (`:1331`) are in mono on the player surface.
- **No policy/review receipt.** No `Do another`/`Done` receipt stage for a granted policy or a passed/failed review (`game-flows.tsx:295`).
- **No promotion flow detail.** The foreman card distinguishes role by regex `/foreman/i` (`people-desk.tsx:300`) rather than a player-visible promote control with confirmation.

## Proposed UX

- **Foreman card** with a `Foreman` badge, span `3 / 5`, wage, morale band, fatigue, availability, and a policy chip (`No review authority`, `Review from 60%`, `Auto-verify on`). Make "No review authority" a first-class chip rather than "No threshold set" (`people-desk.tsx:595-605`).
- **Task allowlist panel:** allowed chips (water rounds, records filing, parts run, forage check, feeding assist, fence patrol, ditch mowing, lane/culvert check) and a blocked list (spray, harvest) with a lock icon and reason; shown before assignment. Use the same remedy pattern as `SaleGateBanner` (`sale-gate-banner.tsx:70-132`) for blocked rows.
- **Autonomy dialog** on `ChoreWizard` (`game-flows.tsx:216-295`): 0-100% threshold slider with a sentence per stop, auto-verify toggle with its floor explained and **off by default**, and a live summary — "Your foreman may routine-verify work scoring at or above 60%; spray, harvest and quarantine release stay owner-only; work below 60% waits for you." `Grant` stays disabled until that summary has been shown, then ends on a receipt with the new policy chip and `Review another`/`Done`.
- **Delegation board** keep the four lanes and critical banner (`people-desk.tsx:1264-1310`), but replace mono ids with human task/worker names and add `Not scored` as an explicit state that never satisfies auto-verify.
- **Span gate:** on the 6th report, `Assign` reads "Span full (5 of 5) — Release a report / Hire another foreman" on its face, with a visible reason and next action.
- **Human side:** coach/warn and no-show/resignation states appear on the card with plain copy ("Did not show up today — queue reassigned") and a `Reassign the queue` action; keep morale/no-show/injury badges (`people-desk.tsx:317-368`).
- **Per mode:** Guided Farm suggests granting authority when the review backlog grows (`SuggestionsPanel` at `suggestions-panel.tsx:29-49`); Manual keeps the full delegate/policy/verify tools; the AI cockpit shows whether the model granted a policy, what it approved and what it rejected, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`) and no celebration.

## Data and server needs

- Publish a foreman-specific `taskAllowlist[]` and `blockedTasks[]` with plain reasons (spray/harvest explicitly included) so the UI does not depend on a generic blocked-capabilities string.
- Publish `reviewThresholdMin/Max/Step`, `autoVerifyDefault: false`, `autoVerifyFloor` and a pre-grant summary string from the engine/catalog, so the dialog can describe authority before `Grant`.
- Publish `unscored` as a distinct review state and guarantee it never satisfies auto-verify; publish `spanLimit` and `spanBlockedReason`.
- Return policy-grant and review receipts (policy chip, score, task, worker, next state) into inbox/journal. Privacy: farm labour data; AI cockpit tool calls keep autonomy labels.

## Accessibility

- Keyboard path from Crew panel to policy dialog and queue; span and policy states use text + icons; the slider announces each stop as a sentence and its accessible name/value matches the visible stop.
- Units on wages and hours with tabular figures; reduced motion disables queue animation (`global.css:216-218,263-264`); tooltips for "span of control", "review threshold", "auto-verify", "fail closed" (reuse `glossary.ts`).
- At 360 px allowlist/blocked chips and review queue reflow to one column with no horizontal overflow; slider, toggle and queue buttons keep 44 px targets; axe serious/critical clean; Escape closes the autonomy dialog with a discard guard and returns focus to the policy chip with the old value intact (`action-dialog.tsx:166,264`).

## Player mental model and learnability

- **Prerequisites:** the student knows tasks can be delegated and reviewed and has hired at least two workers.
- **Likely misconception:** a foreman can approve anything. The foreman has a five-person span, a task allowlist and no review authority until a policy is granted.
- **First success:** promote or hire a foreman, assign a routine task, grant a review threshold and watch the review backlog clear.
- **Teaching order:** foreman card and span → allowed vs blocked tasks → autonomy policy → review queue.
- **Safe practice:** the first policy is granted on routine chores with the owner able to override, so a wrong threshold costs little.

## Usability risks

- **Assigning spray or harvest** - prevention: blocked list shows both with a lock and reason; recovery: `Reassign` to owner or operator.
- **Expecting a review without a policy** - prevention: policy chip reads `No review authority`; recovery: refusal links to `Grant review authority`.
- **Setting auto-verify without understanding the floor** - prevention: dialog explains each slider stop and the floor in a sentence; recovery: change policy any time.
- **Assuming unreviewed critical work will finish** - prevention: critical tasks show as failing closed (`people-desk.tsx:1296-1309`); recovery: review queue lists them first.
- **Missing review score read as 0 and auto-approved** - prevention: unscored work reads `Not scored` and never satisfies auto-verify; recovery: queues for a human first.
- **Autonomy dialog traps focus with unsaved changes** - prevention: Escape closes with a discard guard; recovery: focus returns to the policy chip with old value intact.

## Emotional experience and pacing

- **Before:** relief at the idea of a right hand. **During:** the tension of deciding how much trust to hand over.
- **After:** satisfaction when the backlog clears; a sharp lesson when a review fails.
- **Peak and ending:** granting the policy and clearing the first backlog is the peak; the payroll card is the ending. Remove the feeling that delegation is a loss of control.

## Juice and feedback moments

- **Policy granted** (level 1): chip changes from `No review authority` to the threshold text; reduced motion: same; sound: none.
- **Review passed** (level 2): task leaves the queue and worker status updates; reduced motion: instant queue change; sound: none.
- **Review failed** (level 1): task returns to worker with reason and Reassign link; reduced motion: same; sound: none. Keep the queue calm — it is a decision surface.

## Open questions

- Is a 0-100% review threshold meaningful to a student, or should it be a plain risk level?
- Do students trust auto-verify once they understand the floor?
- Should blocked tasks be visible on the assignment sheet before the player tries?
- Does a projected fail-closed count (`people-desk.tsx:616-621`) read as a warning or as noise?

## Acceptance criteria

- [ ] A student can hire or promote a foreman without reading JSON or a tool name.
- [ ] The span of five is visible and enforced with a named next action.
- [ ] Allowed and blocked task lists are shown before assignment, with spray/harvest locked.
- [ ] Review authority is granted only through the policy dialog, with effects explained before `Grant`.
- [ ] Without a policy, a review attempt is refused with the enabling action.
- [ ] Critical unreviewed work fails closed and is visible.
- [ ] Auto-verify only approves work above the configured score; unscored reads `Not scored`.
- [ ] Wages post once and morale/no-show effects are visible.
- [ ] No raw tool name, JSON, manager id or task id appears on a player surface.
- [ ] The autonomy dialog states, before `Grant`, what threshold and auto-verify authorise and what remains owner-only; a grant ends in a receipt.
- [ ] At 360 px the foreman card and autonomy dialog have no horizontal overflow, 44 px targets and axe-clean.
- [ ] A test names the behaviour: no policy means the review is refused with the grant action, and spray/harvest cannot be assigned.

## Core dependencies (out of scope)

- Span limits, allowlist/blocklist, review scoring and the override floor are engine rules (`src/farmbench/engine/...`); the UI displays the published state.
- Wage bands, payroll penalties and workers' comp are engine and catalog values.
- Morale, resignation and no-show probabilities are engine calibration; injury seeding is engine-owned.
- A pre-grant policy summary and an explicit allowlist/span refusal must be published before the UI can promise the dialog and gate described here; this report does not design that engine change.
