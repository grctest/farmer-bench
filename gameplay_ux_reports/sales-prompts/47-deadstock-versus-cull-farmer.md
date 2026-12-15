# Deadstock versus cull - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/47-deadstock-versus-cull-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already separates deadstock from cull: a dead animal cannot be sold, carries a 24-72 hour disposal window, a late fine and a paid compost-or-render path, and the dashboard shows the refusal, the gate chips and a raw `Disposal` slice, but there is no deadstock card, compliance banner, countdown, guided dispose verb or paired inbox contrast.

## What the prompt asks for

- A sharp teaching contrast: deadstock is a cost and a compliance task; a live cull is a sale.
- A disposal deadline as a visible countdown with consequences.
- Compliance status moving from compliant to at-risk to overdue, each with an action.
- A mortality event card in the inbox and a Deadstock card in the Herd screen.
- A Disposal action with methods, costs and turnaround, and an extend option only if the rules allow it.
- A separate cull card for healthy animals with its own gates.
- An explicit refusal when a dead animal is offered for sale, never a silent failure.
- A paired inbox result: `Deadstock: -$150 disposal` beside `Cull sale: +$835`.
- Accessible countdown text, icon-plus-word compliance states, signed costs and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mortality event card in the inbox | no | no | partial | The event exists as an alert message on the herd page (`animals-desk.tsx:1723-1743`) and in the job log (`AIScreen.tsx:234-283`); no inbox card |
| Deadstock card with countdown | no | no | no | Only the raw `Disposal` engine slice: `deathDay`, `deadlineHours`, `disposed`, `daysSinceDeath` (`observe-views.ts:1576-1607`, `market-desk.tsx:1049-1053`) |
| Compliance state (green/amber/red) | no | no | no | No visual state; an overdue notice id is posted (`predation.ts:880-885`, `:1012-1020`) and only its message text can appear |
| Dispose action with method costs | partial | partial | no | `husbandry_task task:dispose` accepts `render` or `compost` (`animal-care.ts:657-670`) and charges $50 or $15 (`:717-732`); no catalog verb exists for it |
| Extend disposal if allowed | no | no | no | No extend path in the dispose handler or the dashboard |
| Separate cull card for healthy animals | partial | partial | partial | `Culls` slice (`observe-views.ts:1541-1573`), sale gate and `cull_livestock` (`animal-care.ts:960-1131`); no dedicated cull card |
| Deadstock sale refused explicitly | yes | yes | partial | The gate returns `DEADSTOCK_NOT_SALEABLE`, and a scoped dead id is rejected with a reason before cash (`registry-livestock.ts:2834-2855`, `livestock-sale-gate.ts:684-686`); the UI renders the code and copy (`language.ts:35`) |
| Deadstock can never post revenue | yes | yes | partial | No sale path accepts a dead id (`registry-livestock.ts:2834-2855`); disposal always posts a cost |
| Paired two-result inbox card | no | no | no | The two slices sit in different places: `Culls` and `Disposal` are adjacent generic records (`market-desk.tsx:1044-1053`) |
| Empty state "All animals accounted for" | no | no | no | Nothing renders it |
| Countdown as text, not only a bar | partial | partial | no | `daysSinceDeath` and `deadlineHours` are separate fields; the remaining hours in the alert (`predation.ts:1142-1155`) are dropped by `herdAlerts` (`herd-plan.ts:701-728`) |
| AI herd-events view | no | no | partial | Decision trace groups `manage_livestock` under animals (`decision-trace.ts:11`, `:28`); no disposal reasoning |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- No deadstock surface. The only readout is the generic `Disposal` slice in the Market desk (`market-desk.tsx:1049-1053`), which shows engine fields rather than a countdown, a compliance state or an action.
- The dispose verb is not in the guided catalog. The alert names `manage_predation action=dispose` (`predation.ts:1142-1155`), but `manage_predation` is absent from `action-catalog.ts`; the only other path is the Manual `husbandry_task` form, whose method costs are not shown before submitting (`action-fields.ts` has no hint for it).
- The countdown is incomplete. `deadlineHours` and `daysSinceDeath` are published, but the remaining hours are computed only inside the alert and then dropped in the frontend projection (`herd-plan.ts:701-728` keeps id, message and tone).
- No compliance banner. The overdue notice exists in the engine (`predation.ts:880-885`), but nothing flips a chip from amber to red or offers `Dispose now`.
- No paired result. A disposal debit and a cull credit on the same day are never shown together; `Culls` and `Disposal` are two unrelated engine slices.
- The deadstock refusal is a code on a generic outcome, not a card that stays in the inbox with the deadline.
- No empty state and no history of past mortality events.
- Method choice has no preview: compost eligibility (fresh bedding within 30 days) is checked only at submit (`animal-care.ts:695-715`).

## Proposed UX

- **Mortality event card** in the inbox: animal tag and species, cause, day, `Dispose within 48 hours` with hours remaining as text and a thin bar, a compliance chip, and one primary `Handle disposal`.
- **Deadstock card** under Animals > Deadstock: header, cause, countdown, compliance chip (`Compliant` / `Disposal due in 12 hours` / `Overdue - a fine applies`) with a one-line action, method cards (`Compost $15 - needs a hot pile`, `Renderer $50 - collects tomorrow`) and a `Cost if late` line with the fine.
- **Disposal dialog**: method group, available day picker, one block showing method, cost, deadline remaining and the fine if the deadline passes, then Confirm.
- **Receipt stage** in the same dialog: animal, cause, method, cost posted and the compliance state after, then `Done`; it never closes into a toast.
- **Paired result card** in the inbox: `Deadstock -$150 disposal` and `Cull sale +$835` on two labelled lines for the same day, each linking to its own detail.
- **Cull card** stays separate: live animal header, cull reason, quote factors and gate chips; a dead animal never appears in it.
- **Refusal card**: offering a dead animal for sale from the herd board produces a card - `This animal is dead. Deadstock cannot be sold - dispose of it by day 214, 18:00` - with `Dispose`.
- **Empty state**: `No deadstock. All animals accounted for.`
- Primary flow: mortality card -> deadstock card -> method -> confirm -> receipt -> paired inbox result; the cull runs in its own dialog.

## Data and server needs

- Add `hoursRemaining` and `clearsDay` to the disposal slice (`observe-views.ts:1576-1607`), or project the alert's `deadlineHoursRemaining` (already on the alert, `predation.ts:1142-1155`).
- Expose the method menu and its costs before Confirm - $50 render, $15 compost, compost eligibility - from the same authority as `animal-care.ts:648-732`.
- Add a guided dispose verb (or expose `manage_predation` and `husbandry_task` in the catalog) so the action is reachable outside Manual.
- Publish the compliance state and the fine amount in the slice (`predation.ts:836-878` already computes the gate).
- Pair the disposal and cull ledger entries for the inbox card; both are already in the journal.
- Keep deadstock out of every cull list; the server refuses a dead id (`registry-livestock.ts:2834-2855`), but the `Culls` slice does not filter herds that contain dead animals (`observe-views.ts:1541-1573`).

## Accessibility

- Keyboard path: inbox card -> deadstock card -> method group -> day picker -> Dispose -> receipt; Escape closes with a discard guard and returns focus to the card; the cull keeps its own dialog.
- The countdown is text as well as a bar (`18 hours remaining`), and the compliance chip announces the word plus the action, not the colour.
- At 360 px the deadstock card stacks countdown, chip and method cards; the paired card keeps cost and revenue on separate labelled lines; no horizontal overflow.
- Costs carry their sign (`-$150`) and are repeated in the journal; money uses tabular figures.
- Reduced motion removes the alert pulse and the truck animation.

## Player mental model and learnability

- **Prerequisites:** the student owns animals and knows a dead animal cannot be sold.
- **Likely misconception:** a dead cow is just a cull with a different label. Deadstock is a disposal cost plus a deadline; a cull is a live sale with gates.
- **First success:** dispose of a dead animal before the deadline, clear the compliance chip, then sell a healthy cull separately and see the paired results.
- **Teaching order:** mortality event -> countdown -> methods and cost -> compliance states -> the separate cull path -> the contrast.
- **Safe practice:** the first mortality event is guided with no fine; attempting a deadstock sale produces an explicit refusal card, not a failure.

## Usability risks

- **Missing the disposal deadline** - prevention: hours remaining on the card and in the banner; recovery: `Dispose now` with the fine explained and kept in the journal.
- **Trying to sell deadstock** - prevention: disposal is the only action on a dead animal; recovery: an explicit refusal card stays in the inbox.
- **Confusing the two inbox results** - prevention: the paired card shows the minus and plus with words; recovery: each line links to its detail.
- **Assuming the fine is avoidable once overdue** - prevention: the amber warning before the deadline; recovery: the fine stays in the journal even after disposal.
- **A method cost hidden until after Confirm** - prevention: each method card shows cost and turnaround; recovery: the receipt repeats the settled cost.
- **Trust risk - the overdue state read as disposed** - prevention: the chip stays `Overdue - a fine applies` until disposal posts; recovery: `Dispose now` clears it and the fine remains visible.

## Emotional experience and pacing

- **Before:** a sober moment - loss on the farm.
- **During:** practical urgency with a clear countdown.
- **After:** relief when compliant; a fair sting from a fine.
- **Peak and ending:** the disposal confirm is the peak; the paired inbox card (cost versus revenue) is the ending. Remove guilt: the card is procedural, not blaming.

## Juice and feedback moments

- **Mortality event card** (level 1): the card appears with animal, cause and day; reduced motion: same; sound: none.
- **Countdown** (level 1): the bar and the text shrink toward the deadline; reduced motion: text only; sound: none.
- **Compliance clears** (level 2): the chip flips from amber to Compliant after disposal; reduced motion: text change; sound: none.
- **Paired results** (level 2): the two-line contrast card stacks a cost and a revenue on the same day; reduced motion: static card; sound: none.

## Open questions

- Does the paired inbox card make the contrast memorable, or is it too clever?
- Should a fine ever happen in the tutorial, or only after a warned miss?
- Is the disposal cost better shown by method up front?

## Acceptance criteria

- [ ] A student can tell deadstock from a cull without reading internal codes.
- [ ] A student can complete the core task without reading a raw tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Disposal is the only action on a dead animal, and attempting a sale gives an explicit refusal.
- [ ] The deadline countdown and compliance state are visible at all times until disposed.
- [ ] An overdue disposal posts a fine and the card explains it.
- [ ] A healthy cull can be sold through the separate cull path and settles cash.
- [ ] The deadstock path never posts revenue in any screen or journal line.
- [ ] The two outcomes are distinguishable in the inbox at a glance.
- [ ] The method shows cost and turnaround before selection, and the deadline and fine are visible before Confirm.
- [ ] Disposal and the cull sale each end on their own in-dialog receipt.
- [ ] A test names the no-revenue rule: no deadstock path posts a positive cash line.

## Core dependencies (out of scope)

- Disposal deadlines, compliance penalties and method costs come from the waste/environmental system (`waste-system.ts:71`, `:341-379`).
- Disease-control movement restrictions come from the herd-health system (`livestock-sale-gate.ts`).
- Cull pricing and gates come from the livestock engine (`animal-care.ts:960-1131`).
- Rendering contracts and biosecurity infrastructure depend on the building/catalog system.
