# Night-mutation-gate farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/02-night-mutation-gate-farmer.md`. Focus: Night as a visible settlement phase - the farm stops changing, but reading, previewing and walking to morning still work.

## Player fantasy

The farm at night is a sleeping house. You can still walk the halls and read every ledger, sketch tomorrow's plan on the table, but you do not move the furniture. Night is a settlement, not a trapdoor, and morning always comes when you ask.

## Goals

- **Honest phase state:** the player sees "Night" before choosing anything, with what is blocked and what still works.
- **Reads survive:** every observation, journal and status card stays available and current through the night.
- **Previews survive:** a dry run at night shows what an action would do without touching live state.
- **Exit survives:** advancing to morning is always available and always settles the night.
- **No side doors:** no shortcut, repeat-last button, alias label or batch step can mutate the farm while Night is active.
- **Learning:** the student learns that a day has a settling phase, not a dead phase.

## Where it appears

- **Guided Farm:** the Night desk replaces the action tray when Night begins - a calm banner ("Night - the farm is settling"), read-only farm and work-order cards, a "Preview tomorrow" button, and the primary "Wake to morning" action. Mutating verbs on the Work Orders board carry a lock chip.
- **Manual:** mutating tool forms disable their submit fields at Night while read and preview forms stay enabled - brief.
- **AI cockpit:** each call row carries "allowed at night" or "blocked at night" with the engine's code - brief.

## Core loop

1. **Notice** the Night banner and the short list of what is blocked versus what still works.
2. **Choose** a read (journal, work order, field) or a preview of tomorrow's action.
3. **Preview** in the dry-run panel, which is stamped "Preview - nothing has changed".
4. **Wake** to morning with the primary action and read the night receipt.
5. **Act** on the queued intent or the morning plan, now that mutations are allowed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the farm | Night desk cards | Card | Live state, unchanged and current |
| Preview an action | Night desk > Preview tomorrow | Action + target | Dry-run result with a no-change stamp |
| Inspect a blocked action | Lock chip on a verb | Verb | Plain reason, blocking phase and what unlocks |
| Wake to morning | Night desk primary button | - | Night settles, the morning receipt appears, mutations unlock |
| Review a batch before sending | Batch tray | Steps | Per-step night check; blocked steps are named before anything is sent |
| Repeat last action | Action tray shortcut | - | Obeys the same gate; at Night it opens the blocked explanation instead of running |

## Screens and panels

- **Night banner:** "Night - the farm is settling. You can read and preview; changes wait until morning." with the phase name written out.
- **Read-only cards:** farm summary, queue and crew cards keep their numbers but lose their edit verbs; each locked verb has a tooltip with the reason.
- **Preview panel:** the would-be result, cost and affected entities, framed in a dashed border with the no-change stamp; closing it returns to the identical Night desk.
- **Blocked-action sheet:** the action name, the phase that blocks it, when it unlocks, and the still-available alternatives.
- **Morning receipt:** what settled overnight, what the night passes changed, and the first legal action of the new phase.
- **Empty state:** "Nothing queued for tonight. Wake to morning when you are ready."

## Feedback and consequences

- **Before commitment:** the Night desk states what is blocked before the player tries; the batch preview names any mutating step that Night would refuse.
- **After commitment:** waking shows the night receipt; a refused mutation shows "Nothing changed" and re-reads the card so the player sees the same numbers.
- **No false success:** a blocked action never shows a success toast, a changed number, or a queued-but-applied state.
- **Never hide:** the refusal code in plain language, the phase that unlocks the action, or an item the engine could not read during Night - it says "not available" rather than showing stale data.

## Progression and unlocks

- **New player:** sees only the Night banner and "Wake to morning"; reads are already open.
- **First nights:** the preview button appears once the student has used a dry run in daylight.
- **Mid game:** the blocked-action sheet, batch preflight and the night receipt's settled-work detail.
- **Later:** planning a full morning from the Night desk becomes the efficient routine.

## Failure and recovery

- "Night is settling. That action is available in the morning." -> the blocked sheet links to the phase and the alternative reads.
- "This batch has a step that changes the farm. Night blocks it - remove the step or send the batch in the morning." -> the step is highlighted in the composer.
- "That shortcut can't run at night either." -> the same reason, never a different or vaguer message.
- Every refusal leaves state untouched and stays in the journal with its plain-language code.

## Workers and automation

Crew cards stay readable at Night: who rested, who is on night duty, and which machines are parked. Night passes and standing rules are shown as settled entries in the morning receipt, grouped by crew and asset. A night with no crew activity says "Quiet night - no crew work" rather than an empty panel.

## Accessibility and comfort

- The Night state is announced on entry ("Night phase begins") and is never conveyed by dimming alone; the banner is text.
- Locked verbs keep their tab order but announce "blocked at night" and open the explanation on Enter.
- The preview panel is dismissible with Escape and returns focus to the verb that opened it.
- Reduced motion: the day-to-night transition is a text and icon change, not a fade; the morning receipt appears without sliding.
- Sound is opt-in: a low three-note night cue and a brighter morning cue, never the only signal.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has phases and that some work settles overnight.
- **Likely misconception:** "Night is a menu I can keep working in" or "Night is a cutscene I must skip". The Night desk shows reads and previews working while mutations are locked, so both ideas are corrected in place.
- **First success:** previewing one action at Night and seeing that nothing changed.
- **Teaching order:** notice Night -> read a card -> preview -> inspect one blocked verb -> wake to morning -> read the receipt.
- **Safe practice:** Practice mode; a preview is free, and a blocked attempt cannot spend anything.

## Usability risks

- **A mutation slips through a shortcut or batch** - prevention: every verb, alias label and batch step re-enters the same gate, and preflight names blocked steps; recovery: the morning receipt reconciles what actually changed and the journal keeps the attempt.
- **A blocked action looks successful** - prevention: no success toast, and the card re-reads after a refusal; recovery: the journal entry says "blocked at night" with the action id.
- **Reads go stale at Night** - prevention: read cards refresh from the engine, not from a cached pre-night copy; recovery: "Refresh" is always available.
- **Trust risk - the phase label disagrees with the gate** - prevention: the banner and the refusal both name the same phase; recovery: a mismatch is reportable with the tick and action id.

## Emotional experience and pacing

- **Before:** winding down - the day's noise should drop away.
- **During:** calm and safe; reading and planning should feel allowed, even encouraged.
- **After:** readiness - morning arrives with a plan already sketched.
- **Peak and ending:** the peak is the quiet moment of previewing tomorrow; the ending is the morning receipt. Remove any feeling of being punished or trapped by the night.

## Juice and feedback moments

- **Night falls** (level 1): the tray dims to read-only and the banner settles in; reduced motion: instant state change; sound: one low soft note, opt-in.
- **Preview at night** (level 1): the dashed preview frame draws once around the result; reduced motion: static frame; sound: none.
- **Morning unlock** (level 2): the lock chips clear together and the primary action switches to the first legal verb; reduced motion: chips disappear in place; sound: a short rising cue, opt-in.

## Open questions

- Should the player be able to queue morning actions at night, or only preview them?
- How much of the night settlement should the receipt expose before it becomes noise?
- Should a blocked attempt count toward the three-strike lock, or should Night refusals be free?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A mutating action at Night is refused with a plain reason that names the blocking phase.
- [ ] Reads stay live and dry-run previews leave state unchanged during Night.
- [ ] Advancing out of Night works while the gate is active and settles the night.
- [ ] No shortcut, alias label or batch step mutates the farm during Night, and the batch preview says so first.

## Core dependencies (out of scope)

- The engine owns the Night phase window and the mutation gate at dispatch; the UI reflects the gate and never re-implements it.
- Dry runs are engine-supported previews; which tools accept them is a tool-registry fact the UI reads.
- The four-phase clock and its phase order are engine authority; the Night desk displays the current phase as published.
