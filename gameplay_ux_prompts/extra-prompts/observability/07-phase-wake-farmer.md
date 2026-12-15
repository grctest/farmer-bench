# Phase-wake farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/observability/07-phase-wake-farmer.md`. Focus: the Sleep and Wake experience - a multi-day sleep that wakes early only for configured critical alerts, and a morning quiet-day hint that never lies.

## Player fantasy

You have finished the day's work and want to skip ahead - but not blindly. You set a multi-day sleep with a critical interrupt, close your eyes, and trust that the farm will shake you awake only if a zone, pen or withdrawal really needs you. In the morning, when the game says "quiet day", you want that to be true: no warning buried under a peaceful label.

## Goals

- **Sleep with a safety net**: a multi-day sleep can be interrupted by genuinely critical alerts.
- **Wake only for critical**: warn-level noise never shortens a sleep; a critical zone, pen or withdrawal alert does.
- **Respect the setting**: interrupt mode `critical` wakes for critical alerts, `none` never wakes, and single-phase sleeps behave exactly as before.
- **Tell the truth in the morning**: the quiet-day hint is absent whenever a warning or worse alert, or a near deadline, exists.
- **Explain the wake**: a wake card says what woke the player, from where, and what to do.
- **Resolve after waking**: the player can act on the alert that woke them and settle it.

## Where it appears

- **Guided Farm:** the Sleep dialog, the interrupt setting, the wake card, the morning briefing with its quiet-day hint, and the day-recap line for interrupted sleeps.
- **Guided Farm:** a "slept through" summary when a multi-day sleep completes without interruption.
- **Manual:** the sleep form with day count, interrupt mode picker, and a preview of what is currently wake-worthy.
- **AI cockpit:** the job view shows the requested sleep, the interrupt mode, the alerts checked, the wake decision and the reason, and whether the quiet-day hint was suppressed.

## Core loop

1. **Notice** the evening state and the "Sleep until..." verb.
2. **Choose** a day count and an interrupt mode.
3. **Confirm** after a preview: how many days, what would wake you now, and what will settle while you sleep.
4. **Sleep** - the clock advances in a calm sequence.
5. **Wake** either at the end or early, with a card that names the alert.
6. **Act** on the waking alert or dismiss it and return to sleep.
7. **Read** the morning briefing and its quiet-day hint.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sleep | Evening desk | Days, interrupt mode | Advances the clock, stopping early only on a critical alert |
| Set interrupt | Sleep dialog | Critical / none | Chooses whether critical alerts may wake the player |
| Inspect wake-worthiness | Sleep dialog | - | Lists what would interrupt a sleep right now |
| Act on wake | Wake card | - | Opens the resolving tool for the waking alert |
| Return to sleep | Wake card | Days | Continues the sleep after the alert is handled |
| Dismiss hint | Morning briefing | - | Collapses the quiet hint, never the alerts behind it |
| Set sleep length | Sleep dialog | Whole days, 1 to the days left in the season (default 1) | Clamps at season end; the preview names the landing day and phase |

## Screens and panels

- **Sleep dialog:** day stepper, interrupt mode with a one-line explanation, and a "what could wake you" preview.
- **Sleep sequence:** a calm day-by-day tick with the current day and phase, and a visible "watching for critical alerts" line when the interrupt is on.
- **Wake card:** the alert that woke the player, its source, severity, day and the enabling action, plus "sleep remaining: 3 days".
- **Morning briefing:** date, weather, money, alerts by severity, and the quiet-day hint - only when the day is genuinely quiet.
- **Interrupted-sleep recap:** "Slept 2 of 5 days. Woke for: withdrawal, dairy pen 2."
- **Empty state:** "Nothing is wake-worthy right now. You can sleep safely." when the preview is empty.

## Feedback and consequences

- **Before commitment:** the preview lists the current wake-worthy alerts and the days that will pass; it labels what will settle while sleeping.
- **After commitment:** the sequence shows each day, and an early wake stops it with the reason.
- **Quiet hint:** shown only when no warning-or-worse alert and no near deadline exists; otherwise the briefing shows the alert or deadline that suppressed it.
- **Warn-level alerts:** they wait in the morning briefing and never interrupt; the briefing says "2 warnings waited for you".
- **Never hide:** a suppressed critical wake, a quiet hint over a warning, a withdrawal, or a deadline that passed while sleeping.
- **Trust:** the wake decision is the engine's, and the card always names the alert id and source that caused it.
- **Deal above the button:** the confirm reads "Sleep 5 days (20 phases) - can wake you: 2 critical" so the day count and the wake-worthiness are decided together.
- **Receipt:** the morning briefing opens with a sleep receipt - "Slept 5 days: day 128 to 132, all phases settled" or "Woke on day 130 of 5 - withdrawal, dairy pen 2" - linking to the wake card and the settled days.

## Progression and unlocks

- **New player:** single-phase advance only.
- **First quiet week:** multi-day sleep unlocks with the interrupt defaulting to critical.
- **Mid season:** the interrupt setting and the wake-worthiness preview unlock.
- **Later:** the player can compare interrupted and uninterrupted sleeps in the season recap.

## Failure and recovery

- "You slept through a critical alert." -> the wake card is shown retroactively with the missed alert and its consequence; the interrupt setting is offered.
- "The quiet hint said quiet but a warning existed." -> the briefing shows the warning and the hint is corrected; the mismatch is reported.
- "The sleep was interrupted but no alert is visible." -> the card lists the triggering ids and the nearest matching alert.
- "You have nothing to do after the wake." -> the card offers "return to sleep" with the remaining days.
- Every interrupted sleep stays in the journal with its reason.

## Workers and automation

Crew and automation keep working while the player sleeps; the sleep recap shows what the crew completed and what it skipped. A crew-raised critical alert can wake the player exactly like a player-raised one, and the wake card says who or what raised it.

## Accessibility and comfort

- The sleep dialog is keyboard operable; the day stepper supports arrow keys and typed numbers.
- Interrupt modes are radio options with plain descriptions, not toggle mystery.
- The sleep sequence respects reduced motion: day-by-day text instead of a moving clock.
- Severity on the wake card is icon plus text.
- The quiet-day hint is text, never a sound-only cue.
- At 360 px the sleep dialog and the wake card stack in one column with no horizontal scroll, and the stepper, radios and primary button keep 44 px targets.
- Axe is clean (no serious/critical) with the sleep dialog open; the stepper's accessible name reads "Days to sleep, 3 of 5" and matches the visible count.

## Player mental model and learnability

- **Prerequisites:** the student knows time advances in days and phases and that alerts have severity.
- **Likely misconception:** "Sleeping is safe because I asked for it." The preview and the wake card teach that sleep is a filter, not a pause: critical alerts still reach the player.
- **First success:** being woken by a real withdrawal alert, resolving it, and returning to sleep.
- **Teaching order:** single-phase advance -> multi-day sleep -> interrupt modes -> wake card -> quiet hint -> interrupted recap.
- **Safe practice:** practice mode with a seeded critical event; the interrupt can be toggled freely before sleeping.

## Usability risks

- **The quiet hint claims quiet over a warning** - prevention: the hint is suppressed by any warn-or-worse alert or near deadline; recovery: the briefing shows what suppressed it.
- **A critical wake is suppressed** - prevention: the wake preview and the interrupt setting are visible before sleeping; recovery: the retroactive wake card and the missed-alert report.
- **Warn-level noise interrupts sleep** - prevention: only critical ids are wake-worthy and the preview says so; recovery: the alert waits in the morning briefing.
- **Trust risk: the player believes `none` still protects them** - prevention: the setting explains "no early wake"; recovery: the recap names what passed while sleeping.
- **A deadline falls inside the sleep and nobody says so** - prevention: the preview pins every deadline and the season end that the day range would cross; recovery: the interrupted recap names it and the wake card offers the resolving tool.
- **Dismissing the quiet hint also hides the alerts** - prevention: dismiss collapses only the hint while the alert section keeps its own heading and counts; recovery: "show hint" restores it and the alerts stay listed.

## Emotional experience and pacing

- **Before:** the relief of ending the day and the small trust fall of sleeping.
- **During:** calm - the clock moves without demanding attention.
- **After:** either a clean morning or a focused jolt when the wake card appears.
- **Peak and ending:** the peak is the early wake that saves a pen; the ending is the morning briefing. Remove the feeling of having missed something while away.

## Juice and feedback moments

- **Sleep begins** (level 1): the day counter steps quietly and the "watching" line appears; reduced motion: static line; sound: none.
- **Early wake** (level 2): the wake card slides in with the alert's source and a single pulse; reduced motion: static card; sound: one alert tone, opt-in.
- **Quiet morning** (level 3): the briefing shows a calm hint and the day summary; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Should the player be able to choose which alert types are wake-worthy, or is critical the only honest setting?
- How long can a multi-day sleep be before the recap becomes a wall of events?
- Does a quiet-day hint build trust or encourage the player to stop reading the briefing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`.
- [ ] Interrupt mode `none` never wakes early, and single-phase sleeps are unchanged.
- [ ] The quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.
- [ ] The wake card names the alert, its source and the enabling action.
- [ ] Handling the waking alert and returning to sleep continues the remaining days.
- [ ] An interrupted sleep is recorded in the journal with its reason.
- [ ] The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.
- [ ] The confirm button states the day count, the phase commits and what could wake the player.
- [ ] The morning briefing opens with a receipt that reconciles the days slept, and a wake names the alert and source that cut it short.
- [ ] At 360 px the sleep dialog and wake card have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe is clean with the sleep dialog open, and no raw alert id, phase code or JSON appears outside a technical-details disclosure.

## Core dependencies (out of scope)

- Which alert ids are critical, and the wake filter for zones, pens and withdrawals, are engine-owned.
- The sleep and clock advancement logic lives in the runner; the UI displays the decision.
- Whether the quiet-day hint is suppressed is engine logic; the UI must not compute its own quiet state.
- If the wake helper is never consulted by the sleep path, that is an engine wiring fix, not a UI toggle.
