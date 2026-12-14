# Bankruptcy terminal freeze farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - bankruptcy is detected, terminal tool calls are blocked and the scored outcome is authoritative over any caller-supplied "completed", but the game shows only a generic status and a recap titled "Season complete", with no plain-language reason, no blocked-action explanation and no three-way outcome comparison.

## What the prompt asks for

- The terminal status and the bankruptcy reason in ordinary words, on the day it happens.
- Settlement frozen: no posting, sale or settlement changes cash or ledger after the terminal moment.
- Reads kept open so the player can understand what happened.
- The live run, the persisted snapshot and the scoring outcome saying the same thing.
- A caller-supplied "completed" outcome refused in favour of bankruptcy.
- A terminal report with reason, final cash, final NAV and the blocked calls.
- A terminal banner, a blocked-action card, an outcome consistency table and an override probe.
- An unavailable outcome shown as "unavailable", never "completed".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Terminal banner with plain reason | no | no | no | Game header shows only status/day badges (`GameScreen.tsx:751-765`); Play header shows a status badge (`PlayScreen.tsx:450-455`) |
| Settlement frozen | yes (engine) | yes (engine) | yes (engine) | Calls blocked after bankruptcy (`dispatcher.ts:1207-1217`); tool list empties (`1632-1636`) |
| Reads kept open | yes (engine) | yes (engine) | yes (engine) | `reflect` and `get_*` stay unblocked (`invoke-guards.ts:18-20`) |
| Blocked action explains itself | no | partial | no | Disabled buttons say "Not available in this phase" (`action-catalog.ts:1236-1244`); `BANKRUPT` is not in `language.ts:3-30` |
| Same outcome in live, snapshot, score | partial | partial | partial | Manager resolves `farmOutcome` and scores it (`manager.ts:1015-1085`); `SessionView` carries no outcome (`protocol.ts:572-600`) |
| Override refused | yes (engine) | yes (engine) | yes (engine) | Bankruptcy wins over a caller's "completed" (`scoring.ts:1322-1329`) |
| Terminal report (reason, cash, NAV, blocked) | no | no | no | Season recap shows score and NAV but no reason or blocked list (`season-recap.tsx:100-130`) |
| Outcome consistency table | no | no | no | No component compares snapshot, dispatcher and score |
| Override probe | no | no | no | No probe action |
| Outcome shown in the AI job view | partial | partial | yes | Job run list prints the run outcome (`AIScreen.tsx:991`); Runs list too (`RunsScreen.tsx:143`) |
| Honest unavailable outcome | no | no | no | A run with no record renders as `running` (`RunsScreen.tsx:143`; `RunDetail.tsx:82`) |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- Bankruptcy is displayed as completion. `finalize` sets `status = 'completed'` whenever the outcome is not `interrupted` (`manager.ts:1065-1072`), and the game opens the recap on `status === 'completed'` (`GameScreen.tsx:249-254`). The recap is headed "Season complete" (`season-recap.tsx:76-81`) and the bankruptcy appears only as one outcome row deep in the score section (`game/season-recap.ts:222`).
- The outcome never reaches the client: `session_completed` carries `outcome` (`manager.ts:1081-1085`) but both screens subscribe only to refresh (`GameScreen.tsx:102-112`, `205-214`), and `SessionView` has no outcome field (`protocol.ts:572-600`).
- There is no plain-language reason. `bankruptcyReason` returns codes - `loan_default`, `payment_failure_cascade`, `insolvent`, `persistent_negative_cash` (`scoring.ts:1817-1845`) - and the dispatcher's blocked envelope passes `reason` straight through (`dispatcher.ts:1207-1217`), which the turn summary copies as `message` (`manager.ts:901-915`). `explainCode('BANKRUPT')` falls back to "Bankrupt." (`language.ts:32-38`).
- The blocked action is misleading rather than explained: after bankruptcy `availableTools` is empty (`dispatcher.ts:1632-1636`), so every action renders disabled with the generic reason "Not available in this phase" or "Requires <prerequisite>" (`action-catalog.ts:1227-1244`). Nothing says the season is over.
- Freeze is engine-correct but only partly mirrored in the UI. The Manual screen disables advance and submit on terminal status (`PlayScreen.tsx:250-256`, `598-614`, `947`), while the Guided screen's buttons are gated by `busy` and the empty tool list, not by a terminal state.
- The three views are never compared: live run (session status), snapshot (replay state shows cash, debt, NAV and ledger counts, `protocol.ts:203-214`; `RunDetail.tsx:418-444`) and score (`FarmScoreView`, `protocol.ts:148-154`). A player cannot see that they agree, and a disagreement would be invisible.
- The manager stores the terminal score with `scoreRunAtStop` for `completed` and `bankrupt` alike (`manager.ts:1026-1030`), which is correct, but the recap presents it without naming bankruptcy.
- The forced-liquidation window is engine-aware: `forcedWindowDeadline` emits a deadline with the haircut gap and affected ids (`scoring.ts:1859-1905`), surfaced in the obligations list (`finance-desk.tsx:1020-1045`) - useful, but it is a deadline chip, not a terminal explanation.
- `RunDetail` Summary shows outcome and score (`RunDetail.tsx:147-248`), so the truth exists one navigation away, not at the terminal moment.
- No terminal report export, no empty state, and no override probe exist.

## Proposed UX

- **Terminal banner** at the top of the game on the terminal moment: `Season ended: bankruptcy`, one plain sentence - "Cash was short $12,400 on the spring operating-loan payment" - the day, final cash and final NAV, and a quiet "season over" label. Calm, static, no red flash.
- **Why disclosure** on the banner: the full reason sentence, the loan or covenant involved, and the day the condition began.
- **Blocked action card** replaces the action grid: what was attempted, why it was blocked ("Settlement is closed for this season"), and what still works (read the status, reflect, export the report). Every disabled settlement control explains itself on focus.
- **Outcome consistency table** in the Integrity desk: three rows - Snapshot, Dispatcher, Scoring - each with its outcome word; agreement shows one outcome line, disagreement is a red finding keeping all three values.
- **Override probe** (labelled test): supply "completed" and see `Supplied: completed · Resolved: bankrupt · Winner: bankruptcy`.
- **Terminal report**: outcome at the top, reason, final cash, final NAV, the blocked calls, and a Start a new season button. Reuse the recap dialog but retitle it by outcome.
- **Primary flow:** notice the banner -> read why -> try a settlement and see it blocked -> open the report -> check the three views -> start again.
- **Empty state:** "No terminal season yet. This report appears when a season ends."

## Data and server needs

- An `outcome` field on `SessionView` (or a terminal block in `TurnContext`) so the game can distinguish bankrupt from completed; today only `status` exists (`protocol.ts:572-600`).
- Consume the `session_completed` outcome in the client event handlers (`GameScreen.tsx:205-214`, `PlayScreen.tsx`), or add it to the refreshed session payload.
- A plain-language reason mapping owned by the engine beside `bankruptcyReason` (`scoring.ts:1817-1845`), including the loan id and amount.
- The snapshot's terminal outcome: `ReplayStateView` has no outcome field (`protocol.ts:203-214`); add it from the persisted score.
- The blocked-call list is already in the inbox and turn results (`InboxEntryView`, `protocol.ts:1179-1189`; `ToolEnvelopeSummary`, `1221-1229`); the report needs a filter, not a new source.
- `RunReportView` already carries the score outcome and validity summary (`protocol.ts:262-268`), so the report can be assembled frontend-side.
- An override probe route that resolves an outcome through `terminalScore` and returns both values without mutating the run (`scoring.ts:1322-1329`).

## Accessibility

- The terminal tone is calm and plain: no red flash, no failure sound by default.
- The reason is a full sentence with the loan and amount named, not a code.
- Outcome agreement is icon + word, never colour alone; the table has column and row headers.
- The report is keyboard navigable and the disabled settlement control explains itself on focus.
- Reduced motion: the banner is static; sound is opt-in.
- "Season over" is text, not a colour or a lock glyph alone.

## Player mental model and learnability

- **Prerequisites:** the student knows a season can end in failure and that debts come due.
- **Likely misconception:** "Bankruptcy is just a negative balance and play continues." The banner says the season is over and the disabled controls agree.
- **First success:** reading the reason and knowing exactly what still works.
- **Teaching order:** banner -> reason -> blocked action -> three-way consistency -> override probe.
- **Safe practice:** none - terminal is terminal - but a practice season can be started in one click from the report.

## Usability risks

- **A settlement still moves cash** - prevention: disabled controls with a reason; recovery: file the finding.
- **Different outcomes in different views** - prevention: the consistency table; recovery: keep all three values and report.
- **A caller override wins** - prevention: the override probe shows the resolved outcome; recovery: report the mismatch.
- **Trust risk: a "bankrupt" banner with a score that says completed** - prevention: the three-way compare; recovery: the terminal report keeps every view.

## Emotional experience and pacing

- **Before:** resignation - the season was hard.
- **During:** clarity as the reason and the remaining options are laid out.
- **After:** closure when all three views agree.
- **Peak and ending:** the peak is the three views agreeing; the ending is a clean final report and an offer to start again. Remove shame and ambiguity, not the stakes.

## Juice and feedback moments

- **Terminal banner** (level 1): a quiet static card with the reason sentence; reduced motion: same; sound: none.
- **Settlement blocked** (level 1): a firm "closed" stamp on the control; reduced motion: same; sound: none.
- **Three views agree** (level 2): one outcome line runs across the table; reduced motion: static; sound: one soft tone, opt-in.

## Open questions

- Should bankruptcy be framed to students as failure, a lesson, or both?
- Should final NAV be shown at the terminal moment or only in the report?
- What is the right tone - neutral, supportive, or direct?
- Should the terminal recap replace the season recap or sit above it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bankruptcy reason is shown in plain language at the terminal moment.
- [ ] Settlement calls cannot change cash or ledger after bankruptcy.
- [ ] The snapshot, dispatcher and scoring outcomes agree.
- [ ] A caller-supplied "completed" outcome cannot override bankruptcy.
- [ ] An unavailable outcome says "unavailable", never "completed".

## Core dependencies (out of scope)

- Bankruptcy detection, terminal call guards and scoring are engine authority (`scoring.ts:1071-1074`, `1817-1845`; `dispatcher.ts:1207-1217`); the UI displays one resolved outcome and never decides it.
- The persisted terminal snapshot belongs to the store; the table compares what it says with the live and scored values.
- If the terminal outcome is not published, the report keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - Bankruptcy is displayed as completion. `finalize` sets `status = 'completed'` whenever the outcome is not `interrupted` (`manager.ts:1065-1072`), and the game opens the recap on `status === 'completed'` (`GameScreen.tsx:249-254`). The recap is headed "Season complete" (`season-recap.tsx:76-81`) and the bankruptcy appears only as one outcome row deep in the score section (`game/season-recap.ts:222`).
  - The outcome never reaches the client: `session_completed` carries `outcome` (`manager.ts:1081-1085`) but both screens subscribe only to refresh (`GameScreen.tsx:102-112`, `205-214`), and `SessionView` has no outcome field (`protocol.ts:572-600`).
  - There is no plain-language reason. `bankruptcyReason` returns codes - `loan_default`, `payment_failure_cascade`, `insolvent`, `persistent_negative_cash` (`scoring.ts:1817-1845`) - and the dispatcher's blocked envelope passes `reason` straight through (`dispatcher.ts:1207-1217`), which the turn summary copies as `message` (`manager.ts:901-915`). `explainCode('BANKRUPT')` falls back to "Bankrupt." (`language.ts:32-38`).
  - The blocked action is misleading rather than explained: after bankruptcy `availableTools` is empty (`dispatcher.ts:1632-1636`), so every action renders disabled with the generic reason "Not available in this phase" or "Requires <prerequisite>" (`action-catalog.ts:1227-1244`). Nothing says the season is over.
  - Freeze is engine-correct but only partly mirrored in the UI. The Manual screen disables advance and submit on terminal status (`PlayScreen.tsx:250-256`, `598-614`, `947`), while the Guided screen's buttons are gated by `busy` and the empty tool list, not by a terminal state.
  - The three views are never compared: live run (session status), snapshot (replay state shows cash, debt, NAV and ledger counts, `protocol.ts:203-214`; `RunDetail.tsx:418-444`) and score (`FarmScoreView`, `protocol.ts:148-154`). A player cannot see that they agree, and a disagreement would be invisible.
  - The manager stores the terminal score with `scoreRunAtStop` for `completed` and `bankrupt` alike (`manager.ts:1026-1030`), which is correct, but the recap presents it without naming bankruptcy.
  - The forced-liquidation window is engine-aware: `forcedWindowDeadline` emits a deadline with the haircut gap and affected ids (`scoring.ts:1859-1905`), surfaced in the obligations list (`finance-desk.tsx:1020-1045`) - useful, but it is a deadline chip, not a terminal explanation.
  - `RunDetail` Summary shows outcome and score (`RunDetail.tsx:147-248`), so the truth exists one navigation away, not at the terminal moment.
  - No terminal report export, no empty state, and no override probe exist.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
