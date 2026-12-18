# Phase-wake and multi-day sleep - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/07-phase-wake-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - multi-day sleep with a critical interrupt works end to end: the Sleep dialog offers a bounded day stepper, two interrupt radios and a season-end clamp (`src/_astro/src/components/game/day-clock.tsx:58-76,124-263`), and the game submits it as a timed phase advance and records a generic turn result (`src/_astro/src/islands/GameScreen.tsx:702-730`). But the dashboard never previews what could wake the player, never renders a wake card or the quiet-day hint, and discards the executed sleep block it receives - the journal line is only "Slept up to N days" (`src/_astro/src/islands/GameScreen.tsx:527-600,722-727`). The mechanic is present; the trust-bearing explanation of it is not.

## What the prompt asks for

- A multi-day sleep can be interrupted by genuinely critical alerts.
- Warn-level noise never shortens a sleep; a critical zone, pen or withdrawal alert does.
- Interrupt mode `critical` wakes for criticals, `none` never wakes, and single-phase sleeps behave exactly as before.
- The morning quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.
- A wake card says what woke the player, from where, and what to do.
- The player can act on the waking alert, settle it, and return to sleep for the remaining days.
- The Sleep dialog previews the day count, landing day and phase, and what would wake the player right now.
- The sleep sequence shows each day and stops with a reason.
- An interrupted-sleep recap reads "Slept 2 of 5 days. Woke for: withdrawal, dairy pen 2."
- Warn-level alerts wait in the morning briefing with "2 warnings waited for you".
- The confirm states days, phase commits and what could wake the player in one line.
- The morning briefing opens with a receipt that reconciles the days slept.
- Dismissing the quiet hint never hides the alerts behind it.

## Current UX support

Legend: yes = a working player-facing surface exists for this; partial = a control or generic result exists but not the described experience; no = nothing renders it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Multi-day sleep | yes | yes | no | Day stepper and "Sleep N days" confirm send `end_phase` with a day count (`src/_astro/src/components/game/day-clock.tsx:194-258`; `src/_astro/src/islands/GameScreen.tsx:702-721`) |
| Critical-only early wake | partial | partial | no | The interrupt radio offers `critical` / `none` (`src/_astro/src/components/game/day-clock.tsx:229-251`); the UI shows no preview of what qualifies |
| Interrupt setting respected | yes | partial | no | Radios default to `critical` (`src/_astro/src/components/game/day-clock.tsx:146,233-250`); `none` is described only as "Never interrupt - sleep the full span" with no consequence |
| Single-phase sleep unchanged | yes | yes | no | Separate "Next phase" and "Next morning" buttons use the normal advance path (`src/_astro/src/components/game/day-clock.tsx:169-185`) |
| Truthful quiet-day hint | no | no | no | No quiet-day hint is rendered anywhere; the day recap shows night close and suggestions only (`src/_astro/src/components/game/day-recap-dialog.tsx:142-169`) |
| Wake card | no | no | no | The generic toast reports "Turn resolved" / "Turn had problems" (`src/_astro/src/islands/GameScreen.tsx:596-600`); no card names the waking alert |
| Act on the waking alert | partial | partial | no | Alerts appear in the Journal Alerts tab with a next-step chip (`src/_astro/src/components/game/journal-panel.tsx:741-791`); nothing ties one to a wake |
| Return to sleep | no | no | no | The dialog closes before the sleep (`src/_astro/src/islands/GameScreen.tsx:707`) and no "sleep the rest" action exists after a wake |
| Wake-worthiness preview | no | no | no | The dialog shows only the stepper, wake day and radios (`src/_astro/src/components/game/day-clock.tsx:187-251`); there is no "what could wake you" block |
| Interrupted-sleep recap | no | no | no | The result is recorded as "Slept up to N days" (`src/_astro/src/islands/GameScreen.tsx:722-727`); days actually simulated and the wake reason are not kept |
| Warn alerts wait in briefing | no | no | no | No briefing groups warnings; the day recap has no alert section (`src/_astro/src/components/game/day-recap-dialog.tsx:142-169`) |
| Confirm states the deal | partial | partial | no | The button reads only "Sleep N days" (`src/_astro/src/components/game/day-clock.tsx:252-258`); phase commits and wake risk are absent |
| Sleep receipt | partial | partial | no | The generic turn receipt carries result details (`src/_astro/src/components/game/action-dialog.tsx:984-1022`); it does not reconcile requested versus settled days |
| Clamp is explained | yes | yes | no | "Pinned to the season end: only N days remain" is shown (`src/_astro/src/components/game/day-clock.tsx:223-227`) |
| Empty preview state | no | no | no | Nothing says "Nothing is wake-worthy right now" (`src/_astro/src/components/game/day-clock.tsx:187-251`) |
| AI job view of the sleep decision | no | no | no | `RunDetail` shows day logs and catalog provenance only (`src/_astro/src/islands/RunDetail.tsx:603-632`) |

## Gaps

- `SleepDialog` never calls a preview: it shows the day stepper, the wake day (`:219-221`), the clamp note and two radios (`src/_astro/src/components/game/day-clock.tsx:187-251`). It cannot say "can wake you: 2 critical" because it never asks.
- `sleepDays` submits the sleep and records a generic turn titled "Slept up to N days" (`src/_astro/src/islands/GameScreen.tsx:702-730`). `recordTurnResult` keeps name, code, message and details only (`src/_astro/src/islands/GameScreen.tsx:527-600`), so the executed sleep block - days actually simulated, wake reason, quiet-day state and clamped days - never reaches the journal or a card.
- The confirm button is not the deal: it reads "Sleep N days" (`src/_astro/src/components/game/day-clock.tsx:252-258`) with no phase count and no wake risk.
- No wake card exists: after an early wake the player receives the same generic toast as any other turn (`src/_astro/src/islands/GameScreen.tsx:596-600`), with no alert, source, severity, day or enabling action.
- No return-to-sleep action exists after a wake; the dialog is closed before the advance begins (`src/_astro/src/islands/GameScreen.tsx:707`).
- The day recap has no sleep receipt, no "warnings waited for you" line and no quiet hint (`src/_astro/src/components/game/day-recap-dialog.tsx:142-169`). The farm summary shows only a boundary sentence (`src/_astro/src/components/game/farm-summary.tsx:240`), so a player cannot tell "nothing happened" from "not published".
- The alert list is generic: it orders alerts and exposes severity and enabling-tool chips (`src/_astro/src/components/game/journal-panel.tsx:741-791`), but nothing marks one as the cause of a wake.
- The AI cockpit has no view of the requested sleep, interrupt mode, wake decision or quiet-hint suppression (`src/_astro/src/islands/RunDetail.tsx:603-632`).
- The `none` radio explains the mechanism but not the consequence - "sleep the full span" (`src/_astro/src/components/game/day-clock.tsx:249`) does not say that criticals will not reach the player.

## Proposed UX

Reuse the existing Sleep dialog, day recap, journal/inbox, alerts tab, action dialog and farm summary; no new desk.

- **Sleep dialog preview block** under the stepper: "Sleep 5 days: morning day 128 to morning day 132 (20 phases). Would wake you now: 2 critical - withdrawal, dairy pen 2; zone stress, B4." The line is engine-fed, never computed in the client. With an empty set it reads "Nothing is wake-worthy right now. You can sleep safely."
- **Interrupt radios with one plain sentence each**: "Critical only - withdrawal, pen health or zone stress can wake you." and "Never - you will not wake early, even for a critical." The setting is a real radio group with descriptions, not a mystery toggle.
- **Confirm button as the deal**: "Sleep 5 days (20 phases) - can wake you: 2 critical". With `none` it reads "Sleep 5 days - no early wake". The clamp note stays beside it with its reason.
- **Sleep sequence** as calm day-by-day text ("Day 128 settled · Day 129 settled ...") with a visible "watching for critical alerts" line while the interrupt is on; reduced motion shows the same text without a moving clock. Level 1.
- **Wake card** replacing the generic toast on an early wake: the alert in plain words, its source (withdrawal / pen / zone), severity icon plus word, day, an "Act now" control that opens the resolving form, and "sleep remaining: 3 days" with "Sleep the rest". A focus-trapped dialog with Escape returning focus to the Rest button.
- **Morning briefing / day recap receipt** at the top: "Slept 5 days: day 128 to 132, all phases settled" or "Woke on day 130 of 5 - withdrawal, dairy pen 2", linking to the wake card and the settled days. A "warnings waited for you" section lists warn-level alerts that did not interrupt, with counts.
- **Quiet hint** as a text line shown only when the engine published it; a dismiss collapses only the hint while the alert section keeps its own heading and counts, and "show hint" restores it.
- **Manual**: keep the form; add the preview payload, a typed whole-day field bounded by the season, and the interrupt explainer. Previews and receipts stay quiet at level 1.
- **AI cockpit**: a sober job view showing requested days, interrupt mode, wake-worthy alerts checked, wake decision and reason, days actually simulated, and whether the quiet hint was suppressed. Level 0-1; no animation.
- **Primary flow** - choose days -> read the preview -> confirm the deal -> watch days settle or get the wake card -> resolve the alert -> sleep the rest -> read the receipt.

## Data and server needs

- Surface a read-only wake-worthiness preview through the existing preview path before the sleep commits, including the alerts that qualify and the day range being crossed.
- Return the executed sleep block in a typed result field rather than free-form data: requested days, simulated days, wake reason, quiet-day state and clamped days. The current result view keeps only generic per-call fields (`src/_astro/src/islands/GameScreen.tsx:527-600`).
- Type the wake reason plainly (`critical alert` with named sources, `bankrupt`, `completed`) and carry the warning list that waited, so the briefing can explain what did not wake the player.
- Publish the quiet-day hint with its suppression reason (which alert or near deadline suppressed it) so the briefing can explain an absent hint instead of asserting quiet.
- Expose the interrupt default and the season horizon from the session, not a client constant; the dialog currently clamps locally (`src/_astro/src/components/game/day-clock.tsx:58-76`).
- Keep day counts, wake filtering and quiet-day truth engine-owned; no seed, personal data or raw identifiers in any projection.

## Accessibility

- The stepper is a real spinbutton with arrow keys and typed digits, named "Days to sleep, 3 of 5" to match the visible count.
- Interrupt modes are a radio group with descriptions; focus order is stepper -> radios -> confirm.
- The wake card is focus-trapped with Escape returning focus to the "Sleep the rest" button; the alert heading matches its visible words.
- The sleep sequence uses text for progress; reduced motion swaps any clock animation for a static day list.
- Severity is icon plus word; the quiet hint is text, never a sound-only cue.
- At 360 px the dialog and wake card stack in one column with no horizontal scroll, and stepper, radios and primary button keep 44 px targets.
- With the dialog open, axe is clean and no raw alert identifier, phase code or JSON appears outside a technical-details disclosure.

## Player mental model and learnability

- **Prerequisites:** the player knows time moves in days and phases and that alerts have severity.
- **Likely misconception:** "Sleeping is safe because I asked for it." The preview and wake card teach that sleep is a filter, not a pause: critical alerts still reach the player.
- **First success:** being woken by a real withdrawal alert, resolving it, and sleeping the remaining days.
- **Teaching order:** single phase -> next day -> multi-day sleep -> interrupt modes -> wake card -> quiet hint -> interrupted recap.
- **Safe practice:** practice mode with a seeded critical event; the interrupt can be toggled freely before sleeping and a practice sleep never changes standings.

## Usability risks

- **The quiet hint claims quiet over a warning** - prevention: the hint is engine-computed and suppressed by any warn-or-worse alert or near deadline; recovery: the briefing names what suppressed it.
- **A critical wake is suppressed** - prevention: the preview and interrupt setting are visible before sleeping; recovery: a retroactive wake card and a missed-alert report.
- **Warn-level noise interrupts sleep** - prevention: only critical alerts are wake-worthy and the preview says so; recovery: the alert waits in the briefing.
- **Trust risk: the player believes `none` still protects them** - prevention: the setting says "no early wake" and the confirm echoes it; recovery: the recap names what passed while sleeping.
- **A deadline falls inside the sleep and nobody says so** - prevention: the preview pins every deadline and the season end the range would cross; recovery: the receipt names it and offers the resolving tool.
- **Dismissing the quiet hint also hides the alerts** - prevention: dismiss collapses only the hint; recovery: "show hint" restores it while alerts keep their own section and counts.

## Emotional experience and pacing

- **Before:** the relief of ending the day and the small trust fall of sleeping.
- **During:** calm - the clock moves without demanding attention, while a "watching" line says someone is on guard.
- **After:** either a clean morning or a focused jolt when the wake card appears.
- **Peak and ending:** the peak is the early wake that saves a pen; the ending is the morning briefing with its receipt. Remove the feeling of having missed something while away.

## Juice and feedback moments

Guided Farm stays at level 1 for routine sleep steps, level 2 for a wake, and reserves level 3 for a rare quiet-season milestone; Manual stays at level 1; the cockpit stays at level 0-1.

- **Sleep begins** (level 1): the day counter steps quietly and the "watching" line appears; reduced motion: static line; sound: none.
- **Early wake** (level 2): the wake card slides in with the source and one pulse; reduced motion: static card; sound: one alert tone, opt-in.
- **Quiet morning** (level 3, earned): the briefing shows the calm hint and the day summary; reduced motion: static; sound: quiet chime, opt-in. Manual and cockpit render the same morning at level 1 and 0.

## Open questions

- Should the player be able to choose which alert types are wake-worthy, or is critical the only honest setting?
- How long can a multi-day sleep be before the recap becomes a wall of events?
- Does a quiet-day hint build trust or train the player to stop reading the briefing?
- When an early wake is suppressed by `none`, should the next morning show a retroactive "you slept through a critical" notice, or only the alert list?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`.
- [ ] Interrupt `none` never wakes early, and single-phase sleeps are unchanged.
- [ ] The quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists.
- [ ] The wake card names the alert, its source and the enabling action, with no raw identifier.
- [ ] Handling the waking alert and returning to sleep continues the remaining days.
- [ ] An interrupted sleep is recorded in the journal with its reason.
- [ ] The day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.
- [ ] The confirm button states the day count, the phase commits and what could wake the player.
- [ ] The morning briefing opens with a receipt reconciling requested versus simulated days, and a wake names the alert and source that cut it short.
- [ ] At 360 px the sleep dialog and wake card have no horizontal overflow and controls keep 44 px targets.
- [ ] Axe is clean with the sleep dialog open, and no raw alert id, phase code or JSON appears outside a technical-details disclosure.

## Core dependencies (out of scope)

- Which alert ids are critical, and the wake filter for zones, pens and withdrawals, are engine-owned.
- Sleep and clock advancement live in the runner; the UI displays the decision and cannot compute its own wake rule.
- Whether the quiet-day hint is suppressed is engine logic; the UI must not compute its own quiet state.
- The wake-worthiness preview, the executed sleep block and the warning list that waited must be published by the engine before the dialog and briefing can show them.
- If the wake helper is never consulted by the sleep path, that is an engine wiring fix, not a UI toggle.
