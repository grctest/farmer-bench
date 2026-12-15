# Paused TTL and overdue bump - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Work Orders desk renders a Paused/Overdue rail with a TTL bar, overdue badge, bump count against its cap, machine-hold days and resume-window state from the engine's carry-over projection, but the cards carry no repair/assign/resume verbs, no base-plus-bump priority chip, and the Night recap never receipts a bump or an auto-cancel.

## What the prompt asks for

- Paused and overdue status, days used and days left, visible before acting.
- A paused order cancels at its day bound and not before.
- An overdue order's nightly priority rise is capped.
- An overdue order cancels at its own horizon with a receipt.
- The resume decision follows the bounded rules, not a generic cancel.
- A repaired machine or a free operator lets a still-in-TTL order resume as documented.
- The Night recap announces every auto-cancel and bump.
- Rescue previews weigh cost against the work's value and the days left; every outcome ends in a receipt.
- The student learns that waiting has a cost and a limit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused/overdue rail with counters | yes | partial | partial | Rail renders from `desks.carryover` (`work-orders-desk.tsx:384-456`); rows parsed at `:26-57`; engine projection `observe.ts:3638-3652,3763-3795` |
| TTL bar and days remaining | yes | partial | partial | `progress` with "auto-cancels in Nd" (`work-orders-desk.tsx:428-444`); TTL constants `carry-over.ts:93-123` |
| Bump count against cap | partial | partial | partial | "bumps 1/7" (`work-orders-desk.tsx:410-415`); cap published at `observe.ts:3785-3787` from `OVERDUE_BUMP_CAP` (`carry-over.ts:123`) |
| Base priority plus bump | no | no | no | Order line shows one merged "priority N" (`work-orders-desk.tsx:126,314`); no decomposition anywhere |
| Repair/assign/resume/cancel on the card | partial | partial | partial | No per-card verbs; a generic six-action slice sits below the board (`:254-261,480-494`); `rest_worker` exists in the labour registry (`labor.ts:830`) but is not on a crew card |
| Auto decisions in the Night recap | partial | partial | partial | `OVERDUE_ORDER` notices are produced (`scheduler/index.ts:2474-2508`) and appear in the notices tab (`journal-panel.tsx:647-725`); the recap lists paused orders only (`day-recap-dialog.tsx:206-218`); `cancelledWorkOrders` is projected (`protocol.ts:3828-3833`) but unrendered |
| Receipt after rescue or cancel | no | no | no | No card-level receipt; the generic action dialog receipt is not tied to the decision |
| Honest unavailable counter | partial | partial | partial | "Auto-cancel window not published" (`work-orders-desk.tsx:428-431`), but missing `pausedDays`, `overdueDays` and `overdueBumps` are coerced to 0 (`:36-41`) |
| Empty state | no | no | no | The rail is hidden entirely when empty (`:384`); only the header badge disappears |
| Player cancel versus auto-cancel distinct | partial | partial | partial | Status and bump badges exist, but there is no attribution or priority history |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- The paused card has no rescue verbs. Repair lives in the machine-care wizard, assign in the crew board, and resume/cancel only in the generic action list below the board, so the rail diagnoses without letting the player act from it.
- `pausedOrderRows` defaults every missing counter to zero (`work-orders-desk.tsx:36-41`), and `pausedDays` itself returns 0 when `pausedDay` is unset (`carry-over.ts:376-389`). A missing stamp therefore reads as "paused 0 days, TTL fresh" - the exact false-freshness the prompt forbids.
- The priority chip is missing: the card shows the bump count but not the base priority, so a student cannot see what waiting earned or that the cap was reached.
- The Night recap does not show bumps or auto-cancels. `cancelledWorkOrders` is already in `NightCloseView` (`protocol.ts:3828-3833`) and `OVERDUE_ORDER` notices already carry the message, yet the recap (`day-recap-dialog.tsx:206-218`) renders only paused orders.
- Paused auto-cancel uses `>= AUTO_CANCEL_PAUSED_DAYS` (`carry-over.ts:105-106`) while overdue auto-cancel uses `> OVERDUE_AUTO_CANCEL_DAYS` (`:564-572`), so the two horizons differ by a day. That is engine nuance the UI must quote rather than re-derive.
- There is no rescue preview weighing repair cost and crew hours against remaining work value and days left; the service/assign dialogs show cost alone.
- The rail does not show the overdue horizon for overdue orders, only the pause TTL, so "auto-cancelled after 7 paused days" has no counterpart for overdue work.
- The resume-window line is a bare "open/closed" (`work-orders-desk.tsx:416-426`) with no explanation of what closes it or when it reopens.

## Proposed UX

- **Paused card.** Title by field and operation, the reason ("seeder broken"), "Paused 3 of 7 days" with the TTL bar and its text equivalent, a priority chip "5 + 1 (max +7)", machine hold, resume window, and inline Repair / Assign / Resume / Cancel buttons with the blocker named when one is disabled.
- **Overdue card.** "Overdue 2 days - priority +1 of +7 - auto-cancels after 21 days" with a next-bump preview and the overdue horizon.
- **Priority chip.** Base, bump and cap in one chip, with "cap reached" when the bump equals the cap; tapping it opens a short history ("base 5, +1 on day 14, +1 on day 15").
- **Night recap section.** "Priority bumped +1 for order #44 (cap reached)" and "Auto-cancelled #31 after 7 paused days - partial work and costs in the journal", read from the notices and `cancelledWorkOrders`, each linking to the record.
- **Rescue preview.** "Repair the seeder: $420 and 2 crew hours. 4 days left on the TTL. The order is worth about $1,800 of work." before confirm.
- **Receipt.** After repair or cancel, the card keeps the settled line ("Repaired - $420 settled, 2 h used. Resumes next phase.") or the lost partial work and costs.
- **Empty state.** "No paused or overdue work. The rail is clear."
- **Honest unavailable.** "Paused since day 12 - countdown not published" instead of a zero counter.

## Data and server needs

- Extend the carry-over projection (`observe.ts:3638-3652`) with `basePriority`, `priorityBump`, `overdueAutoCancelDays`, `resumeBlockers` (machine, operator, weather, window) and a per-order `lastDecision` (bumped, cap reached, auto-cancelled, day).
- Surface `cancelledWorkOrders` and bump notices as structured recap entries rather than free-text notices.
- Expose the enabling tool per blocker so the card's Repair and Assign buttons open the right action with the order pre-filled.
- Keep the engine's TTL, bump cap and horizon as authority (`carry-over.ts:93-123`; `scheduler/index.ts:2460-2530`); the UI quotes days and never subtracts its own countdown.

## Accessibility

- Paused, overdue and bumped are icon plus text; the TTL bar has a text equivalent ("3 of 7 days").
- Day counts and priorities use tabular figures with units.
- The rail is a list; Tab moves card to card, Enter opens a card, the verbs are reachable in order, and Escape returns focus to the same card.
- Bump and overdue badges never rely on colour alone.
- Reduced motion: counters update as text; no ticking animation is required.
- Sound is opt-in: a soft warning at one day left and a calm receipt tone on auto-cancel.

## Player mental model and learnability

- **Prerequisites:** the student knows a broken machine or missing crew stops work.
- **Likely misconception:** "Paused work waits forever" or "Overdue work eventually jumps to the front." The TTL and the bump cap correct both.
- **First success:** repairing a machine and resuming a job before its TTL.
- **Teaching order:** pause reason -> TTL counter -> repair/resume -> overdue bump -> cap -> auto-cancel receipt.
- **Safe practice:** Practice mode; a cancelled job's record stays and the field can be replanned.

## Usability risks

- **The TTL is invisible until it fires** - prevention: the counter is on the card from the first paused day; recovery: the recap explains the cancel and the journal keeps the record.
- **The bump is unbounded in the player's mind** - prevention: the chip shows base, bump and cap and the recap says "cap reached"; recovery: the priority history is inspectable.
- **A generic cancel bypasses the rules** - prevention: player cancel and auto-cancel are visually distinct and attributed; recovery: the history names who cancelled and why.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: when unavailable, show the pause day only, never zero.
- **Resume is disabled with no visible reason** - prevention: the button names the blocker ("machine still broken", "no operator") inline with repair and assign; recovery: fixing the blocker re-enables it.

## Emotional experience and pacing

- **Before:** mild pressure - a clock is running.
- **During:** agency while weighing repair against release.
- **After:** relief on a rescue; acceptance on a fair cancel.
- **Peak and ending:** the peak is the last-day rescue; the ending is a clear rail. Remove guilt from letting a low-value job go.

## Juice and feedback moments

- **One day left** (level 1): the TTL chip turns urgent with a text warning; reduced motion: static warning; sound: one soft tick, opt-in.
- **Priority bump** (level 1): the chip increments once and stops at the cap; reduced motion: instant value; sound: none.
- **Rescue** (level 2): the pause reason clears and the job returns to the queue; reduced motion: instant return; sound: a short relief chime, opt-in.

## Open questions

- Should the player be able to extend a TTL, and what would that teach about deadlines?
- Is the bump cap best shown as a number or as a "no more push" message?
- Should auto-cancel keep partial work on the field?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A paused order cancels at its TTL bound and not before.
- [ ] The nightly priority bump never exceeds its cap.
- [ ] An overdue order cancels at its horizon with a receipt.
- [ ] A still-in-TTL order resumes after repair or assignment.
- [ ] Counters and bumps come from the engine or show an honest unavailable state.
- [ ] No raw order id, tool name or JSON appears on a player surface; the job reads by field and reason, with its id only in a details disclosure.
- [ ] The TTL bar, priority chip and bump cap each have a unit-labelled text equivalent ("3 of 7 days", "5 + 1 (max +7)").
- [ ] Repair, assign, resume and cancel each preview cost and status change and end in a receipt; auto decisions are receipted in the Night recap.

## Core dependencies (out of scope)

- The engine owns the paused TTL, the bump cap, the overdue horizon and the auto decision (`carry-over.ts:93-123`); the UI displays them.
- Night-pass scheduling of bumps and cancels is engine behaviour (`scheduler/index.ts:2460-2530`); the recap attributes it.
- Repair and operator assignment are other systems; the card only shows their result.
