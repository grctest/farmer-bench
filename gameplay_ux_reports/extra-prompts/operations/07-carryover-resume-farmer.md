# Carryover-resume - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/07-carryover-resume-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. There is now a real Paused / overdue rail in Work Orders with a pause counter, an auto-cancel countdown bar, bump count against a cap, a machine-hold note and a resume-window state (`src/_astro/src/components/game/work-orders-desk.tsx:382-454`), plus a Night-close section that lists paused orders with their reason (`src/_astro/src/components/game/day-recap-dialog.tsx:207-218`). What is absent is every decision and receipt: no resume condition is published or settable, no resume/cancel action lives on the card, no crew or cost preview exists, and the night section does not attribute auto-resume or auto-cancel to a named pass. The rail is a read-out of engine state, not a decision surface.

## What the prompt asks for

- Every paused order shows why it paused, what would resume it and how long it has waited.
- A resume condition the player sets is recorded and can be read back.
- Auto-resume happens only when the condition is met and the day bounds allow.
- A machine hold is honoured before a held order resumes.
- An overdue order cancels only at its day bound, with a receipt.
- No generic cancel or night pass silently skips the resume decision.
- A Paused rail with reason, conditions, days paused, machine-hold chip and overdue countdown.
- A condition picker with "no condition - wait for me" as the default.
- Resume/cancel previews naming crew, machine, cost and released days, each ending in an in-card receipt.
- Auto decisions announced in the Night recap with a link to the record.
- Empty state, honest unavailable counters and a readable history of pauses and changes.
- Keyboard card-by-card path, tabular day counters, 44 px targets and no horizontal overflow at 360 px.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paused/overdue rail exists | yes | partial | no | `work-orders-desk.tsx:382-454`; `pausedOrderRows` `:27-57` |
| Pause reason on the order | partial | partial | no | `orderLine` shows `pausedReason`, `work-orders-desk.tsx:137-139`; rail row has no reason |
| Days paused / overdue counters | partial | partial | no | `pausedDays`, `overdueDays` `:36-41`; missing values default to 0 |
| Auto-cancel countdown with bar | partial | partial | no | `autoCancelDays` bar `:426-442`; honest "not published" `:426-430` |
| Bump count and cap | partial | partial | no | `overdueBumps` / `bumpCap` `:408-413` |
| Machine hold note | partial | partial | no | "machine held for Nd more" `:443-448` |
| Resume window state | partial | partial | no | `windowOpen` chip `:414-424` |
| Resume condition set / read back | no | no | no | No `resumeConditions` in `WorkOrderView` (`protocol.ts:4623-4673`); `carryover?: unknown` (`:2813`) |
| Condition picker with default | no | no | no | No picker; zone/entity tools only |
| Resume now / cancel actions | no | no | no | Rail is read-only; catalog buttons at `:478-492` are generic |
| Resume/cancel preview and receipt | no | no | no | Action dialog is generic (`action-dialog.tsx:492-560`) |
| Night recap of auto decisions | partial | partial | no | Paused orders listed with reason, `day-recap-dialog.tsx:207-218`; no auto-resume/cancel attribution |
| History of condition changes | no | no | no | No history surface; `carryoverRows` is finance-only, `carryover-plan.ts:168-214` |
| Empty state | partial | partial | no | "No open work orders", `work-orders-desk.tsx:272-275` |

## Gaps

- **The rail has no reason on its own cards.** `pausedOrderRows` (`work-orders-desk.tsx:27-57`) reads only id, status, counters and flags; the reason lives on a different list (`orderLine`, `:137-139`). A player scanning the rail cannot see why a job is held.
- **Missing counters silently become zero.** `pausedDays`, `overdueDays` and `overdueBumps` are set to `0` when the field is absent (`work-orders-desk.tsx:36-41`). This violates "missing is not zero": an unknown wait reads as a fresh pause.
- **No resume condition survives anywhere player-facing.** The protocol publishes `carryover` as `unknown` (`protocol.ts:2813`) and `WorkOrderView` has `pausedReason`/`pausedDay` but no condition list (`protocol.ts:4633-4634`). The prompt's central verb has no data seam and no picker.
- **Resume and cancel are not on the card.** The rail ends at chips and a bar (`:382-454`); the available actions are a generic catalog strip at `:478-492`. There is no crew, machine, cost or released-days preview and no in-card receipt.
- **No honest fallback for an unpublished countdown.** When `autoCancelDays` is missing the card says "Auto-cancel window not published" (`:426-430`), which is honest but loses the safe fallback "paused since day 12" that the prompt asks for.
- **Auto decisions are not attributed.** The Night-close section lists paused orders with status and reason (`day-recap-dialog.tsx:207-218`) but never says "auto-resumed" or "auto-cancelled" or names the pass that did it; there is no link to a record.
- **No history and no "no condition" readback.** The only carryover module is a generic finance flattener (`carryover-plan.ts:168-214`) used in `finance-desk.tsx:892-895`; it says nothing about work-order resume conditions.
- **Raw ids are shown.** Order ids are printed in monospace on the rail and in Night close (`work-orders-desk.tsx:399-401`, `day-recap-dialog.tsx:187-190`, `:211-216`).

## Proposed UX

- **Paused card, completed.** Add the engine's pause reason to each rail row as text plus icon; show "Paused 3 days", "Machine seeder held 2 more days", "Overdue 2 days - bumps 1/2" and "Resume window open/closed" as wrapping chips, never colour alone. Keep the existing countdown bar but, when `autoCancelDays` is absent, show "paused since day 12" rather than a blank or a zero.
- **Condition control.** Where the engine publishes a condition list, render a picker with only supported conditions, defaulting to "no condition - wait for me". The card reads the recorded condition back verbatim; clearing it returns to the default. Until the engine publishes conditions, the card says "Resume conditions are not published for this order" instead of showing a fake control.
- **Resume / cancel on the card.** Two buttons, each opening the shared action dialog in its preview stage (`action-dialog.tsx:492-560`). The preview repeats the crew, machine, cost and the days that will be released, and names what will be re-bound. Each ends in a receipt inside the card: "Back to the rail" rather than a toast.
- **Night recap attribution.** Extend the existing Night-close section (`day-recap-dialog.tsx:142-247`) with an "Auto decisions" block: "Auto-resumed order 31 - condition met" or "Auto-cancelled order 44 - overdue 7 days", each with the pass name, the day and a link to the record. A generic cancel never appears in this block.
- **History drawer.** On the card, a "History" disclosure lists pause, condition change, hold change and auto decisions with days. Reuse the journal/inbox as the long-term record; the drawer is the short view.
- **Disabled reasons.** A resume button disabled by a hold reads "Machine held 2 more days" with a link to the machine card, and re-enables the moment the hold clears. A missing counter reads "not available", never "0 days left".
- **Empty and mode views.** Manual keeps the carry-over tool form with the same counters; the AI cockpit shows each paused order's condition evaluation and last auto decision beside the raw call. No new desk is needed in Guided Farm.

## Data and server needs

- Publish a bounded paused-order projection on `CarryoverDeskView` (`protocol.ts:2813`): id, field label, pause reason, paused day, days paused, overdue days, bumps and cap, machine-hold days, resume window, and the recorded condition plus its evaluated state.
- Replace the `0` fallbacks in `pausedOrderRows` (`work-orders-desk.tsx:36-41`) with absent fields so the UI can render "not available"; the server should omit unknown counters rather than default them.
- Publish per-order auto decisions from the night pass: kind (resume/cancel), order id, pass name, day and reason, so the Night recap can attribute them without reconstructing them client-side.
- Expose the supported resume-condition list from the engine for the picker; the UI must never invent conditions.
- Redaction/privacy: ids may be needed for linking but should live in a details disclosure; show field label and reason on the card. Keep internal condition codes off the wire or translate them server-side.

## Accessibility

- Pause, hold and overdue are icon plus text; the countdown bar has a text equivalent (`aria-valuetext` already used for progress bars in `work-orders-desk.tsx:96-106`).
- Day counters and conditions use tabular figures and units ("3 days", "day 12").
- Tab moves card by card in the rail, Enter opens a card, the condition picker is a native listbox with the current condition announced, Escape closes and returns focus to the same card.
- Reduced motion: countdowns update as text and the card leaves the rail without sliding. Sound is opt-in: a soft return chime on resume and a low, calm tone on auto-cancel.
- At 360 px the chips wrap instead of overflowing and every chip/action meets the 44 px target. Axe must report no serious/critical violations with a paused card open.

## Player mental model and learnability

- **Prerequisites:** the student knows a job can be interrupted by a broken machine or missing crew.
- **Likely misconception:** "Paused means gone" or "Resume is instant." The rail's held place and machine-hold chip correct the first; the preview and hold reason correct the second.
- **First success:** setting a condition and watching the order resume in the Night recap when it is met.
- **Teaching order:** pause reason -> days paused -> condition -> machine hold -> resume preview -> auto decision in the Night recap.
- **Safe practice:** Practice mode; conditions can be cleared and a cancelled order's record stays readable.

## Usability risks

- **A paused order quietly disappears** - prevention: the rail always lists it with its clock; recovery: Night recap and history show where it went.
- **Resume ignores the hold** - prevention: the resume button is disabled with the hold reason and a link to the machine card; recovery: the card re-enables when the hold clears.
- **A generic cancel bypasses the decision** - prevention: cancel shows its consequence and the auto path is logged; recovery: history distinguishes player cancel from auto cancel.
- **Trust risk - the countdown is UI arithmetic** - prevention: counters come from engine days; recovery: if unavailable, show only the pause day. Today the `0` fallback (`work-orders-desk.tsx:36-41`) is the opposite of this rule.
- **Resume is disabled by an invisible hold** - prevention: the button carries the hold reason and remaining days in text; recovery: the machine card is one link away.
- **A missing counter reads as zero days** - prevention: an unpublished count shows "paused since day 12"; recovery: the history lists the real days.

## Emotional experience and pacing

- **Before:** mild worry - something stopped.
- **During:** reassurance while reading the reason and the clock; the player feels in control of the decision.
- **After:** relief on a clean resume; acceptance on an announced cancel.
- **Peak and ending:** the peak is the condition being met and the job returning; the ending is a quiet rail. Remove the feeling that paused work is punished unpredictably.
- The current rail gives the worry and the clock but none of the agency, so the arc stops at "during".

## Juice and feedback moments

- **Order pauses** (level 1): the card moves to the rail with the reason chip; reduced motion: instant move; sound: a soft pause note, opt-in.
- **Condition met** (level 2): the chip flips to "met" and the resume button lights; reduced motion: static chip change; sound: a two-note ready cue, opt-in.
- **Auto-cancel** (level 2): a calm receipt rather than a punishment flash; reduced motion: static receipt; sound: one low tone, opt-in.
- Decision surfaces (resume/cancel previews) stay at level 1; no celebration for an auto decision.

## Open questions

- Should the player be able to extend a hold or an overdue bound, or only resume sooner?
- Which resume conditions are worth teaching first, and should they be hidden until a first breakdown?
- Should auto-cancel keep partial work on the field or only in the record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A resume condition can be set, read back and cleared.
- [ ] Auto-resume happens only when the condition is met and the day bounds allow.
- [ ] The machine hold is honored before resume and the overdue bound before cancel.
- [ ] No generic cancel or night pass skips the resume decision without an announced reason.
- [ ] Day counters come from the engine or show an honest unavailable state, never a `0` fallback.
- [ ] No raw order id, tool name or JSON appears on a player surface; the order reads by field and reason, with its id in the details disclosure.
- [ ] Resume and cancel each show the deal first (re-bound crew and machine, cost, days released) and end in a receipt inside the card.
- [ ] A test names the auto-decision announcement: an auto-resume or auto-cancel appears in the Night recap attributed to the pass that did it.
- [ ] At 360 px the paused cards wrap with no horizontal overflow and meet 44 px targets.

## Core dependencies (out of scope)

- The engine owns resume conditions, the auto decision and the hold/overdue bounds; the UI displays them and never decides on its own.
- Night passes and generic cancel paths are engine behaviour; the UI can only report and attribute them.
- Setting or clearing a resume condition needs an engine tool and a protocol projection; neither exists in the current observation (`protocol.ts:2813`, `:4623-4673`).
- Work-order state lives in the engine's run state; the rail is a view of it, not an editor.
