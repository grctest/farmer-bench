# Phase-wake and multi-day sleep - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/07-phase-wake-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - multi-day sleep with a critical interrupt exists end to end and the engine stops early with a recorded reason, but the dashboard never previews what could wake the player, never shows a wake card or the quiet-day hint, and throws away the sleep outcome it receives.

## What the prompt asks for

- A multi-day sleep can be interrupted by genuinely critical alerts.
- Warn-level noise never shortens a sleep; a critical zone, pen or withdrawal alert does.
- Interrupt `critical` wakes for criticals, `none` never wakes, and single-phase sleeps behave exactly as before.
- The morning quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.
- A wake card says what woke the player, from where, and what to do.
- The player can act on the waking alert and settle it, then return to sleep for the remaining days.
- The Sleep dialog previews the day count, the landing day and phase, and what would wake the player right now.
- The sleep sequence shows each day and stops with a reason.
- An interrupted-sleep recap reads "Slept 2 of 5 days. Woke for: withdrawal, dairy pen 2."
- Warn-level alerts wait in the morning briefing with "2 warnings waited for you".
- The confirm states days, phases committed and what could wake the player in one line.
- The morning briefing opens with a receipt that reconciles the days slept.
- Dismissing the quiet hint never hides the alerts behind it.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Multi-day sleep | yes | yes | no | Sleep dialog sends `end_phase` with `wake_in_days` and `interrupt` (`day-clock.tsx:127-266`, `GameScreen.tsx:694-722`); engine loop in `phase-advance.ts:294-382` |
| Critical-only early wake | partial | partial | no | Engine filters to critical zone/pen and any withdrawal (`zone-observation.ts:75-104`) and stops in `phase-advance.ts:338-355`; the UI shows no preview of it |
| Interrupt setting respected | yes | partial | no | Radios `critical` / `none` default to critical (`day-clock.tsx:145,228-250`); the description of `none` is only "Never interrupt - sleep the full span" with no consequence |
| Single-phase sleep unchanged | yes | yes | no | Next phase / Next morning buttons use the normal advance path (`day-clock.tsx:168-185`, `GameScreen.tsx:684-692`) |
| Truthful quiet-day hint | no | no | no | The engine computes `quiet_day_hint` in the morning (`clock.ts:99-104`, `zone-observation.ts:106-136`), but no dashboard surface renders it |
| Wake card | no | no | no | The early-wake reason lives only in the tool envelope (`dispatcher.ts:1668-1674`); no card exists |
| Act on the waking alert | partial | partial | no | The alert appears in the journal Alerts tab after refresh (`journal-panel.tsx:485-542`); nothing ties it to the wake |
| Return to sleep | no | no | no | The dialog closes before the sleep and there is no "sleep the rest" action on a wake |
| Wake-worthiness preview | no | no | no | `end_phase` returns `wouldWakeNow` and `wakeTriggers` (`clock.ts:71-98`) but the dialog never reads a preview |
| Interrupted-sleep recap | no | no | no | The result is recorded as "Slept up to N days" (`GameScreen.tsx:714-718`); `simulatedDays` and `wakeReason` are dropped in `recordTurnResult` (`:519-601`) |
| Warn alerts wait in briefing | no | no | no | No briefing groups alerts; the day recap has no alert section (`day-recap-dialog.tsx:248-337`) |
| Confirm states the deal | partial | partial | no | The button reads only "Sleep N days" (`day-clock.tsx:251-257`); the phase count and wake risk are not on it |
| Sleep receipt | partial | partial | no | The boundary receipt lists cash/alert/deadline deltas (`day-clock.tsx:84-120`, rendered `farm-summary.tsx:381-392`), not days slept versus requested |
| Clamp is explained | yes | yes | no | "Pinned to the season end" with the remaining days (`day-clock.tsx:222-227`) |
| Empty preview state | no | no | no | Nothing says "Nothing is wake-worthy right now" |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/components/game/day-clock.tsx:127-266` never calls a preview: the dialog shows only the day stepper, the landing day (`:218-220`) and two radios. It cannot say "can wake you: 2 critical" because it never asks.
- `src/_astro/src/islands/GameScreen.tsx:714-718` records the sleep as a generic turn and `recordTurnResult` (`:519-601`) keeps only name/code/message; the envelope's `simulatedDays`, `wakeReason`, `quietDay` and `clampedToDays` (`src/farmbench/runner/dispatcher.ts:1652-1680`) never reach the journal or a card.
- `src/farmbench/runner/phase-advance.ts:338-355` wakes at the next morning only after the critical is detected; the immediate case (`:299-312`) returns zero simulated days, which the UI also discards.
- `src/_astro/src/components/game/day-recap-dialog.tsx:248-337` shows Night close and suggestions but no "warnings waited for you", no quiet hint and no sleep receipt.
- `src/_astro/src/components/game/farm-summary.tsx:224-249` shows the next-boundary sentence, but a quiet day is never asserted - the player cannot tell "nothing happened" from "not published".
- No wake card, no return-to-sleep, and no link from a wake to the alert that caused it.
- The AI cockpit has no view of the requested sleep, the interrupt mode, the alerts checked or the wake decision.

## Proposed UX

- **Sleep dialog** gains a preview block under the stepper: "Sleep 5 days: day 128 morning -> day 132 morning (20 phases). Would wake you now: 2 critical (withdrawal - dairy pen 2, zone stress - B4)." The line is engine-fed, not computed in the client.
- **Interrupt radios** carry one plain sentence each: "Critical only - withdrawal, pen health or zone stress can wake you." and "Never - you will not wake early, even for a critical."
- **Confirm button** becomes the deal: "Sleep 5 days (20 phases) - can wake you: 2 critical". With `none` it reads "Sleep 5 days - no early wake".
- **Sleep sequence** is a calm day-by-day line ("Day 128 settled · Day 129 settled ..."), with a visible "watching for critical alerts" line when the interrupt is on; reduced motion shows the same text without a moving clock.
- **Wake card** replaces the generic toast when `wakeReason.reason === 'critical_alert'`: the alert message, source (withdrawal / pen / zone), severity icon plus word, day, the enabling action, and "sleep remaining: 3 days" with Act now and Sleep the rest.
- **Morning briefing** opens with the sleep receipt: "Slept 5 days: day 128 to 132, all phases settled" or "Woke on day 130 of 5 - withdrawal, dairy pen 2", linking to the wake card and the settled days, and ending with the quiet-day hint only when the engine published it.
- **Warn queue** in the briefing: "2 warnings waited for you" with the rows, so the player learns that warnings never interrupt.
- **Quiet hint** is a text line with a dismiss that collapses only the hint; the alert section keeps its heading and counts and a "show hint" restores it.
- **Primary flow:** choose days -> read preview -> confirm the deal -> watch days settle or get the wake card -> resolve the alert -> sleep the rest -> read the receipt.
- **Manual:** keep the form; add the preview payload, a typed day field and an interrupt explainer.
- **AI cockpit:** the job view shows requested days, interrupt mode, wake-worthy ids checked, wake decision and reason, simulated days and whether the quiet hint was suppressed.

## Data and server needs

- Surface the `end_phase` preview (`wouldWakeNow`, `wakeTriggers` - `clock.ts:71-98`) through a read-only preview route or the existing preview endpoint before the sleep commits.
- Return the executed sleep block (`requestedDays`, `simulatedDays`, `wakeReason`, `quietDay`, `clampedToDays` - `dispatcher.ts:1652-1680`) in a typed `TurnResultView` field rather than free-form data.
- Type the wake reason: `{ reason: 'critical_alert', alertIds } | { reason: 'bankrupt' } | { reason: 'completed' }` (`phase-advance.ts:273-279`).
- Publish the quiet-day hint with its suppression reason (which alert or deadline suppressed it) so the briefing can explain an absent hint.
- Expose the interrupt default and the season horizon in the sleep dialog from the session, not a client constant.

## Accessibility

- The stepper is a real spinbutton with arrow keys, typed digits and an accessible name "Days to sleep, 3 of 5" matching the visible count.
- Interrupt modes are a radio group with descriptions, not a mystery toggle; focus order is stepper -> radios -> confirm.
- The wake card is `role="alertdialog"` or a focus-trapped dialog with Escape returning focus to the Rest button.
- The sleep sequence uses text, not motion, for progress; reduced motion swaps the clock animation for a static day list.
- Severity is icon plus word; the quiet hint is text, never a sound-only cue.
- At 360 px the dialog and wake card stack in one column with no horizontal scroll, and stepper, radios and primary button keep 44 px targets.
- With the dialog open, axe should be clean and no raw alert id, phase code or JSON should appear outside a technical-details disclosure.

## Player mental model and learnability

- **Prerequisites:** the player knows time moves in days and phases and that alerts have severity.
- **Likely misconception:** "Sleeping is safe because I asked for it." The preview and the wake card must teach that sleep is a filter, not a pause.
- **First success:** being woken by a real withdrawal alert, resolving it, and sleeping the remaining days.
- **Teaching order:** single phase -> next day -> multi-day sleep -> interrupt modes -> wake card -> quiet hint -> interrupted recap.
- **Safe practice:** practice mode with a seeded critical event; the interrupt can be toggled freely before sleeping and a sleep in practice never changes standings.

## Usability risks

- **The quiet hint claims quiet over a warning** - prevention: the hint is engine-computed and suppressed by any warn-or-worse alert or near deadline; recovery: the briefing names what suppressed it.
- **A critical wake is suppressed** - prevention: the preview and interrupt setting are visible before sleeping; recovery: the retroactive wake card and a missed-alert report.
- **Warn-level noise interrupts sleep** - prevention: only critical ids are wake-worthy and the preview says so; recovery: the alert waits in the briefing.
- **Trust risk: the player believes `none` still protects them** - prevention: the setting says "no early wake"; recovery: the recap names what passed while sleeping.
- **A deadline falls inside the sleep silently** - prevention: the preview pins every deadline and the season end the range would cross; recovery: the receipt names it and offers the resolving tool.
- **Dismissing the quiet hint hides the alerts** - prevention: dismiss collapses only the hint; recovery: "show hint" restores it while alerts keep their own section.

## Emotional experience and pacing

- **Before:** the relief of ending the day and the small trust fall of sleeping.
- **During:** calm - the clock moves without demanding attention, but the "watching" line says someone is on guard.
- **After:** either a clean morning or a focused jolt when the wake card appears.
- **Peak and ending:** the peak is the early wake that saves a pen; the ending is the morning briefing with its receipt. Remove the feeling of having missed something while away.

## Juice and feedback moments

- **Sleep begins** (level 1): the day counter steps quietly and the "watching" line appears; reduced motion: static line; sound: none.
- **Early wake** (level 2): the wake card slides in with the source and one pulse; reduced motion: static card; sound: one alert tone, opt-in.
- **Quiet morning** (level 3): the briefing shows the calm hint and the day summary; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Should the player choose which alert types are wake-worthy, or is critical the only honest setting?
- How long can a multi-day sleep be before the receipt becomes a wall of events?
- Does a quiet-day hint build trust or train the player to stop reading the briefing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`.
- [ ] Interrupt `none` never wakes early, and single-phase sleeps are unchanged.
- [ ] The quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.
- [ ] The wake card names the alert, its source and the enabling action.
- [ ] Handling the waking alert and returning to sleep continues the remaining days.
- [ ] An interrupted sleep is recorded in the journal with its reason.
- [ ] The day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.
- [ ] The confirm button states the day count, the phases committed and what could wake the player.
- [ ] The morning briefing opens with a receipt that reconciles the days slept, and a wake names the alert and source that cut it short.
- [ ] At 360 px the sleep dialog and wake card have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe is clean with the sleep dialog open, and no raw alert id, phase code or JSON appears outside a technical-details disclosure.

## Core dependencies (out of scope)

- Which alert ids are critical, and the wake filter for zones, pens and withdrawals, are engine-owned.
- Sleep and clock advancement live in the runner; the UI displays the decision.
- Whether the quiet-day hint is suppressed is engine logic; the UI must not compute its own quiet state.
- If the wake helper is never consulted by the sleep path, that is an engine wiring fix, not a UI toggle.
