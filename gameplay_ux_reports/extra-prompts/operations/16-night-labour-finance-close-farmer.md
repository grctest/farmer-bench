# Night labour and finance close - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Day recap now renders a four-row Night Close checklist in a fixed order with per-step state words (`done / waiting / blocked / not published`), a blocked banner, and a settled ledger block (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71`, `:142-247`). The People desk has a delegation board with an aggregate "critical unreviewed" badge and Approve/Reject buttons (`src/_astro/src/components/game/people-desk.tsx:1296-1309`, `:1366-1387`), and the engine fails closed on unreviewed critical work (`src/farmbench/engine/delegation.ts:579-638`). Two of the four checklist steps, however, are hard-coded to `'not published'` (`day-recap-dialog.tsx:43-51`, `:62-69`), so they can never show a real outcome; there is no payroll preview marked as an estimate, no "Close night - N reviews needed" control, no fail-closed receipt with a jump to the first item, and no score reason per ledger line.

## What the prompt asks for

- The night-close steps and their sequence are shown, not discovered.
- Unreviewed critical delegation blocks payroll and scoring instead of silently changing them.
- Payroll consumes reviewed delegation outputs and settles once per night.
- The fixed order is displayed as fixed and cannot be reordered in the UI.
- Payroll and score deltas are labelled estimates until settled, then reasoned.
- A delegation inbox with critical badges, a payroll preview and a final night ledger.
- A blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first).
- Reviewing a delegation is an Approve/Reject choice with an optional saved note.
- A Night ledger whose posted lines name the reviewed input, the amount and the score reason.
- No raw step name, pass id, tool name or JSON on a player surface.
- Empty state, tabular money with units, keyboard checklist and inbox, 360 px without overflow.
- A test that an unreviewed critical delegation posts no payroll line and leaves the night open.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-step ordered checklist | yes | partial | no | `nightCloseRows`, `day-recap-dialog.tsx:26-71`; order note `:176-179` |
| Fixed order stated as fixed | partial | partial | no | "labour, then performance, then finance; it cannot be reordered" `:176-179`; payroll is a fourth row but not in the note |
| Step state words | yes | yes | no | `NightCloseState`/`STATE_WORD`, `:13-20`, `:73-85` |
| Delegation review step outcome | yes | yes | no | Blocked with critical count, `:34-42`, `:152-157` |
| Worker performance step outcome | no | no | no | Hard-coded `'not published'`, `:44-51` |
| Payroll step outcome | no | no | no | Hard-coded `'not published'`, `:62-69` |
| Fail-closed engine behaviour | yes (engine) | partial | partial | `advanceDelegationNight`, `engine/delegation.ts:579-638` |
| Blocked banner with count and jump | partial | no | no | Step labels joined into one line, `day-recap-dialog.tsx:152-157`; no jump |
| Delegation inbox with critical badge | partial | partial | no | Aggregate badge + task ids, `people-desk.tsx:1296-1309`; no per-item badge or owner name |
| Approve / Reject review | partial | partial | no | In-review lane buttons, `people-desk.tsx:1366-1387`; no note field |
| Reviewed state readback | partial | partial | no | "review {state}" text, `people-desk.tsx:1359-1361` |
| Payroll preview labelled estimate | no | partial | no | "a payroll preview is not published - open pay_payroll", `day-recap-dialog.tsx:62-69`; board at `people-desk.tsx:994-1090` |
| Settled day ledger in recap | yes | yes | no | Net/revenue/expenses/postings, `:53-60`, `:181-244` |
| Score reason per ledger line | no | no | no | No score delta or reason in `NightCloseView`, `protocol.ts:4278-4328` |
| Close-night primary control | no | no | no | Only "Start day N", `day-recap-dialog.tsx:331-335` |
| Empty state | no | no | no | No "Nothing to close tonight" copy |

## Gaps

- **Two steps can never complete.** `nightCloseRows` sets Worker performance (`:44-51`) and Payroll (`:62-69`) to `'not published'`. The checklist is honest about its own limits but structurally incomplete: even a perfectly reviewed night shows two "not published" rows.
- **No close control and no fail-closed receipt.** `DayRecapDialog` ends with "Start day N" (`day-recap-dialog.tsx:331-335`). The blocked banner lists step labels and one detail (`:152-157`) but not "Nothing was settled - N critical delegations unreviewed", no count-to-review, and no jump to the first item.
- **The checklist is a recap, not a ceremony.** It appears only after the night has already run; there is no pre-close view of what will block and no step that advances on review.
- **No payroll preview with inputs.** The recap tells the player to open `pay_payroll` (`:66-67`). The Payroll board (`people-desk.tsx:994-1090`) shows rate, hours, accrued pay, a due-date chip (`:1027-1032`) and a "Pay payroll" button (`:1057`), but nothing marks which inputs are reviewed or labels the figures as estimates before settlement.
- **Aggregate critical badge only.** `reviewBacklog` carries `criticalUnreviewed` and `taskIds` (`protocol.ts:4756-4759`); the board renders a count plus monospace task ids (`people-desk.tsx:1296-1309`), so the player cannot see which worker or task is blocking.
- **Review has no note field.** Approve and Reject are both present (`people-desk.tsx:1366-1387`) but Reject is styled destructive and neither collects the optional note the prompt requires; the choice is not presented with equal weight.
- **No score reasoning.** The settled block shows completed, failed, paused, due and harvest lines (`day-recap-dialog.tsx:181-244`) and the finance row shows net/revenue/expenses/postings (`:53-60`), but no score delta with a per-line reason.
- **Raw tool names on the checklist.** Each step with a tool renders `<code>{row.tool}</code>` (`day-recap-dialog.tsx:168-172`), printing `get_task_queue`, `get_worker_performance` and `pay_payroll` on a player surface.
- **Order note is inaccurate about the fourth step.** It says the close runs "labour, then performance, then finance" (`:176-179`) while the checklist has a fourth Payroll row; players cannot reconcile the two.

## Proposed UX

- **Night Close panel in the Day recap.** Keep the four ordered rows (`day-recap-dialog.tsx:26-71`) with icon plus word states, but move the order note above the list and name all four steps: "Delegation review, Worker performance, Finance close, Payroll - in that order, and it cannot be reordered." Give each row a "jump" action into the relevant desk. Replace raw tool codes with plain labels; keep the code in a details disclosure.
- **Fail-closed banner and control.** When `reviewBacklog.criticalUnreviewed > 0`, show "Nothing was settled. 2 critical delegations are unreviewed. Review them to close the night." with a primary "Review first item" jump and a secondary button reading "Close night - 2 reviews needed" that opens the same banner rather than doing nothing. This is the receipt stage; it never half-closes.
- **Delegation inbox, itemised.** Extend `DelegationBoard` (`people-desk.tsx:1264-1390`) so each critical item carries its own badge, the delegating worker's name, the task and "Review" / "Reviewed by you - approved/rejected" in place. Approve and Reject get equal visual weight and an optional note field that is saved with the review. Raw task ids move into a details disclosure.
- **Payroll preview as an estimate.** Add a panel before close: "Estimate - not settled", with worker, hours, rate and amount lines, the inputs each depends on, and an "unreviewed" mark on any line whose delegation is not reviewed. Reuse `PreviewPanel` (`src/_astro/src/components/common/game-flows.tsx:39-94`) for the dashed frame and estimate chip; keep the existing Payroll board as the detailed view.
- **Night ledger with reasons.** When the engine publishes settled lines, show posted amounts with the reviewed input and, for score, a reason ("+4 quality, +2 stewardship") beside the number. Until a value is published, say "not available" rather than `$0`.
- **Empty and mode variants.** "Nothing to close tonight. The ledger is already settled." Manual keeps the delegation review and payroll tool forms; the AI cockpit shows the night pass trace with step order, inputs, blocked state and settled outputs. No new desk is needed - reuse the Day recap, People desk, journal and action dialog.

## Data and server needs

- Replace the hard-coded step states (`day-recap-dialog.tsx:44-51`, `:62-69`) with engine-published per-step outcomes, or keep "not published" but make it explicit that this is a projection gap, not a step that never happens.
- Extend `reviewBacklog` (`protocol.ts:4756-4759`) from a count and task ids to per-item worker name, task kind, critical flag and current review state, so the banner and inbox can name what blocks.
- Publish a payroll preview projection (estimated lines, their inputs, reviewed/unreviewed state) in `TurnContext`, so the estimate can be shown before `pay_payroll` settles.
- Publish a score delta and reason per night ledger posting, tied to the reviewed task that caused it; `NightCloseView` currently has neither (`protocol.ts:4278-4328`).
- Surface a close-night action (or expose the existing day-advance flow as the checklist's primary verb) so the UI can present the fail-closed state before settlement. The engine remains the authority (`engine/delegation.ts:579-638`).
- Redaction: task ids, tool names and pass ids are operator diagnostics; player copy uses worker and task names with ids in a details disclosure.

## Accessibility

- Step states are icon plus text ("waiting", "blocked", "done", "not published"), never colour alone; critical badges are a word plus a shape.
- Money uses tabular figures with a currency unit; the estimate carries a visible "estimate" label until the ledger posts.
- The checklist is a list with headings; Enter opens the active step, the inbox is a list with per-item Review buttons, Escape leaves an item and returns focus to it, and the close control is reachable without the inbox.
- Reduced motion: rows check off instantly and the ledger appears without rolling numbers. Sound is opt-in: a soft check on review and a quiet ledger stamp on close.
- At 360 px checklist, payroll and ledger lines wrap labels above amounts with no horizontal overflow; Review buttons and the close control meet 44 px targets. Axe must be clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows delegated work still belongs to the farm.
- **Likely misconception:** "Delegation means I don't have to look at it." The critical badge and fail-closed banner correct it; today the aggregate badge plus raw ids does not name the work, weakening the lesson.
- **First success:** reviewing one critical item and seeing the next step unblock. Not currently reachable from the checklist, only from the People desk.
- **Teaching order:** checklist order -> critical badge -> review -> unblock -> payroll preview -> settled ledger.
- **Safe practice:** Practice mode; rejecting a delegation is reversible before the close.

## Usability risks

- **Unreviewed critical work settles silently** - prevention: the step blocks and the banner names the count; recovery: the reviews are one click away. The engine already fails closed (`delegation.ts:638`); the UI does not show it clearly.
- **The pass order is reorderable in the UI** - prevention: the checklist is read-only and states the fixed order; recovery: a reorder attempt explains why. No reorder control exists, but the order note omits Payroll.
- **Payroll consumes unreviewed output** - prevention: the preview marks its inputs and the ledger names the review; recovery: a line traces back to its delegation.
- **Trust risk - an estimate is read as settled** - prevention: distinct styling and wording until the ledger posts; recovery: the ledger shows the final value with the reason. Today there is no estimate at all.
- **A blocked close looks like a disabled button** - prevention: the banner names the count and first item, and the button reads "Close night - 2 reviews needed"; recovery: the jump opens the item.
- **A missing payroll line reads as zero pay** - prevention: "not available", never $0, and the ledger does not post until known; recovery: the line links to its input.
- **Trust risk - the checklist's step states contradict reality** - prevention: two steps are hard-coded `'not published'`; make this a labelled projection gap rather than an apparent failed step; recovery: the AI cockpit trace shows the real outcome.

## Emotional experience and pacing

- **Before:** winding down with a small to-do list; the checklist currently appears only after the night, so this beat is missing.
- **During:** responsible review - short, focused, meaningful; the People desk supports the action but not the ceremony.
- **After:** closure when the ledger posts cleanly; alertness when the night asks for a review.
- **Peak and ending:** the peak is clearing the last critical review; the ending is the settled ledger. Remove the fear of an unseen deduction.
- Raw tool codes and un-named task ids undercut the "closing ceremony" fiction; replacing them is the cheapest emotional fix.

## Juice and feedback moments

- **Review cleared** (level 1): the critical badge retires and the next step unlocks; reduced motion: instant state change; sound: one soft check, opt-in.
- **Payroll settles** (level 2): the preview lines become posted lines and the total stops on the settled value; reduced motion: final lines; sound: a short cash-register chime, opt-in.
- **Night closed** (level 2): the checklist seals and the ledger folds into the receipt; reduced motion: static seal; sound: a quiet closing bell, opt-in.
- Decision and review surfaces stay at level 1; a fail-closed state is a calm knock, not an alarm.

## Open questions

- Who should review critical delegation when the player is absent - an owner, a manager, or nobody? The engine currently allows an employed foreman policy (`delegation.ts:519`).
- Should the score reason be shown per line or only in a night summary?
- How much payroll detail helps a student learn without becoming an accounting lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The night close displays and follows its fixed order: delegation, performance, finance, payroll, and the note names all four.
- [ ] Unreviewed critical delegation blocks payroll and scoring rather than changing them.
- [ ] Payroll consumes reviewed outputs and settles once per night.
- [ ] The UI offers no reorder, and the fixed order cannot change the result.
- [ ] Estimates are labelled until the ledger posts, and every score change has a reason.
- [ ] No raw step name, pass id, tool name or JSON appears on a player surface; ids live in a details disclosure.
- [ ] Money lines carry units and tabular figures, and the payroll preview is labelled an estimate with its inputs.
- [ ] The blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first) rather than a disabled button with no reason.
- [ ] Review offers Approve and Reject with equal weight and an optional saved note.
- [ ] A test names the fail-closed behaviour: with an unreviewed critical delegation, no payroll line posts and the night stays open.
- [ ] At 360 px the checklist and ledger have no horizontal overflow and controls meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns the night pass order, delegation review state and finance settlement (`engine/delegation.ts:579-638`); the UI displays them and never runs a pass.
- Payroll computation and score changes are engine authority; the ledger reports them.
- Owner work capacity determines what can be reviewed; the inbox reflects the engine's state.
- Per-step outcomes for Worker performance and Payroll, a payroll preview and per-line score reasons are not currently projected (`day-recap-dialog.tsx:44-69`, `protocol.ts:4278-4328`); publishing them is a server/engine seam, not a client invention.
