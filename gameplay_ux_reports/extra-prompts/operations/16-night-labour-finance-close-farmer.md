# Night labour, finance close and payroll gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/16-night-labour-finance-close-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Day Recap renders a four-row Night Close checklist in the engine's fixed order with a blocked delegation row, the People desk has a delegation board with critical badges and approve/reject, and the settled day ledger is shown, but there is no payroll preview labelled an estimate with its inputs, no "Close night - 2 reviews needed" control, no fail-closed receipt with a jump, and no score reason per ledger line.

## What the prompt asks for

- The night-close steps and their fixed sequence are shown, not discovered.
- Unreviewed critical delegation blocks payroll and scoring instead of silently changing them.
- Payroll consumes reviewed delegation outputs and settles once per night.
- The fixed order is displayed as fixed; swapping passes cannot change the result.
- Payroll and score deltas are labelled estimates until settled, then reasoned.
- A delegation inbox with critical badges, a payroll preview and the final ledger for the night.
- The blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first), not a disabled button with no reason.
- The student learns that delegation still needs review.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fixed order visible | yes | partial | partial | Four rows in order (`day-recap-dialog.tsx:19-68`) and the order note ("labour, then performance, then finance; it cannot be reordered", `:166-168`) |
| Fail closed on unreviewed critical work | yes (engine) | partial | partial | `advanceDelegationNight` fails critical unreviewed tasks (`delegation.ts:585-650`); backlog alert (`observe-views.ts:5009-5017`); blocked row in the recap (`day-recap-dialog.tsx:29-42`) |
| Payroll consumes reviewed output | yes (engine) | partial | partial | Review state gates the Night delegation pass; the payroll board does not mark which inputs are reviewed (`people-desk.tsx:995-1090`) |
| One settlement per night | partial | partial | partial | Settled day result in the ledger row (`day-recap-dialog.tsx:52-60`); payroll is a separate board (`people-desk.tsx:995-1090`) with no single night receipt |
| No reorder | yes | partial | partial | The order note is stated (`day-recap-dialog.tsx:166-168`); no reorder control exists to explain against |
| Estimates labelled until settled | partial | partial | partial | Payroll row says "a payroll preview is not published" (`:61-67`); no estimate lines to label |
| Delegation inbox with critical badges | yes | partial | partial | Delegation board lanes with critical backlog badge (`people-desk.tsx:1266-1340`, badge `:1298-1305`) and approve/reject via `verify_task` (`:1367-1386`) |
| Payroll preview with inputs | no | partial | partial | The recap defers to `pay_payroll` (`day-recap-dialog.tsx:66-67`); the payroll board lists per-worker rate, hours and accrued pay (`people-desk.tsx:1020-1090`) |
| Blocked banner with jump to first item | partial | no | no | Blocked labels are joined into one line (`day-recap-dialog.tsx:150-156`); no jump action and no close button |
| Ledger with score reason | partial | partial | partial | Net, revenue, expenses and posting count (`:52-60`); no per-line score reason |
| Empty state | no | no | no | No "Nothing to close tonight" state |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `nightCloseRows` hard-codes "Worker performance" and "Payroll" as `'not published'` (`day-recap-dialog.tsx:43-67`), so two of the four ceremony steps can never show done or blocked; the checklist is honest but incomplete.
- The Night Close section is a recap, not a close: there is no primary "Close night" control, no blocked button state, and therefore no "Close night - 2 reviews needed" affordance.
- There is no payroll preview. The player is told to open `pay_payroll`, so estimates, their inputs and which inputs are unreviewed are all invisible before the settlement.
- No fail-closed receipt: the blocked line lists step labels (`day-recap-dialog.tsx:150-156`) but not the count of reviews, the first item, or a jump into it.
- The settled ledger has money lines but no score delta and no reason per line, so a score change cannot be traced to reviewed work.
- The delegation board shows worker ids in mono (`people-desk.tsx:1335-1337`) rather than names, and critical items are not individually badged - only the aggregate backlog badge exists.
- `reviewBacklog` carries only a count and task ids (`protocol.ts:4210-4213`), so the recap cannot name the delegating worker or task kind for each blocking item.
- There is no empty state and no explicit statement that the fixed order cannot be reordered if a player tries (there is no control to try).

## Proposed UX

- **Night Close panel in the Day Recap.** Four ordered rows - Delegation review, Worker performance, Finance close, Payroll - each with an icon and a word ("done", "waiting", "blocked", "not published"), a one-line detail and a jump button. The order note sits above the rows, not below.
- **Blocked banner.** "Payroll is waiting on 2 critical reviews. Review them to close the night." with a primary "Review first item" action and a secondary "Close night - 2 reviews needed" button that opens the same banner instead of doing nothing.
- **Delegation inbox.** Each critical item shows a critical badge, the delegating worker's name, the task and a Review button; after review it reads "Reviewed by you - approved" in place, keeping its position.
- **Payroll preview.** A panel before the close: "Estimate - not settled", lines with worker, hours, rate and amount, the inputs each depends on, and an "unreviewed" mark on any line whose delegation is not reviewed.
- **Night ledger.** Posted lines with the reviewed input, the amount and, for score, the reason ("Harvested 12 ac of corn: +4 quality, +2 stewardship").
- **Fail-closed receipt.** "Nothing was settled. 2 critical delegations are unreviewed." with the first item linked; the night stays open.
- **Empty state.** "Nothing to close tonight. The ledger is already settled."
- Primary flow: read the checklist -> clear critical reviews -> read the estimate -> close -> read the settled ledger.

## Data and server needs

- A payroll preview projection (estimated lines, their inputs, reviewed/unreviewed state) or keeping the `pay_payroll` preview result in the turn context so the panel can quote it with an estimate label.
- Worker-performance results per worker as a structured step output, replacing the hard-coded "not published" row.
- Score delta and reason attached to each night ledger posting, with the reviewed task it came from.
- Extend `reviewBacklog` (`protocol.ts:4210-4213`) from count and ids to per-item worker name, task kind and critical flag.
- A close-night route or the existing sleep/`end_day` flow surfaced as the checklist's primary action; the UI never runs a pass itself.
- Keep pass order, review state and settlement as engine authority (`delegation.ts:585-650`); the UI reports them.

## Accessibility

- Step states are icon plus text ("waiting", "blocked", "done"), never colour alone.
- Critical badges are words plus a shape, and the inbox is keyboard-navigable.
- Money uses tabular figures with a currency unit; estimates carry a visible label.
- The checklist is a list with headings, not a canvas; Enter opens the active step, Escape leaves an item and returns focus to it.
- At 360 px checklist rows, payroll lines and ledger lines wrap labels above amounts with no horizontal overflow; Review buttons meet the 44 px target.
- Reduced motion: rows check off instantly; the ledger appears without rolling numbers.
- Sound is opt-in: a soft check on review and a quiet ledger stamp on close.

## Player mental model and learnability

- **Prerequisites:** the student knows delegated work still belongs to the farm.
- **Likely misconception:** "Delegation means I don't have to look at it." The critical badge and the fail-closed banner correct it.
- **First success:** reviewing one critical item and seeing payroll unblock.
- **Teaching order:** checklist order -> critical badge -> review -> unblock -> payroll preview -> settled ledger.
- **Safe practice:** Practice mode; rejecting a delegation is reversible before the close.

## Usability risks

- **Unreviewed critical work settles silently** - prevention: the step blocks and the banner names the count; recovery: the reviews are one click away.
- **The pass order is reorderable in the UI** - prevention: the checklist is read-only and states the fixed order; recovery: any reorder attempt explains why.
- **Payroll consumes unreviewed output** - prevention: the preview marks its inputs and the ledger names the review; recovery: a line can be traced back to its delegation.
- **Trust risk - an estimate is read as settled** - prevention: distinct styling and wording until the ledger posts; recovery: the ledger shows the final value with the reason.
- **A blocked close looks like a disabled button** - prevention: the banner names the count and the first item, and the button reads "Close night - 2 reviews needed"; recovery: the jump action opens the item.
- **A missing payroll line reads as zero pay** - prevention: an uncomputable line shows "not available", never $0, and the ledger does not post until it is known; recovery: the line links to its input.

## Emotional experience and pacing

- **Before:** winding down with a small to-do list.
- **During:** responsible review - short, focused, meaningful.
- **After:** closure when the ledger posts cleanly; alertness when the night asks for a review.
- **Peak and ending:** the peak is clearing the last critical review; the ending is the settled ledger. Remove the fear of an unseen deduction.

## Juice and feedback moments

- **Review cleared** (level 1): the critical badge retires and the next step unlocks; reduced motion: instant state change; sound: one soft check, opt-in.
- **Payroll settles** (level 2): the preview lines become posted lines and the total stops on the settled value; reduced motion: final lines; sound: a short cash-register chime, opt-in.
- **Night closed** (level 2): the checklist seals and the ledger folds into the receipt; reduced motion: static seal; sound: a quiet closing bell, opt-in.

## Open questions

- Who should review critical delegation when the player is absent - an owner, a manager, or nobody?
- Should the score reason be shown per line or only in a night summary?
- How much payroll detail helps a student learn without becoming an accounting lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The night close displays and follows its fixed order: delegation, performance, finance, payroll.
- [ ] Unreviewed critical delegation blocks payroll and scoring rather than changing them.
- [ ] Payroll consumes reviewed delegation outputs and settles once per night.
- [ ] Reordering the pass order cannot change the result, and the UI does not offer a reorder.
- [ ] Estimates are labelled until the ledger posts, and every score change has a reason.
- [ ] No raw step name, pass id or JSON appears on a player surface; the steps read by name and the order note says they are fixed.
- [ ] Money lines carry a currency unit and tabular figures, and the payroll preview is labelled an estimate with its inputs.
- [ ] The blocked close is a fail-closed receipt (nothing settled, N reviews needed, jump to first) rather than a disabled button with no reason.

## Core dependencies (out of scope)

- The engine owns the night pass order, delegation review state and finance settlement (`delegation.ts:585-650`); the UI displays them and never runs a pass.
- Payroll computation and score changes are engine authority; the ledger reports them.
- Owner work capacity determines what can be reviewed; the inbox reflects the engine's state.
