# Phase wake - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/07-phase-wake-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine and runner fully implement multi-day sleep with a critical-only interrupt, a wake preview, a wake reason and a quiet-day hint, but the dashboard has no Sleep dialog, wake card, morning briefing or quiet-day surface; the only way to send `wake_in_days` from Guided Farm is the expert JSON field, and the default Advance buttons bypass sleep entirely.

## What the prompt asks for

- A multi-day sleep with a safety net: it can be interrupted by genuinely critical alerts.
- Only critical alerts wake: warn-level noise never shortens a sleep; a critical zone, pen or withdrawal alert does.
- The interrupt setting is respected: `critical` wakes for critical alerts, `none` never wakes, and single-phase sleeps behave exactly as before.
- The morning quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists - it never lies.
- A wake card says what woke the player, from where, and what to do.
- The player can act on the waking alert, settle it and return to sleep for the remaining days.
- The Sleep dialog has a day stepper, an interrupt mode with a one-line explanation, and a "what could wake you" preview.
- The sleep sequence ticks day by day with the current day and phase and a visible "watching for critical alerts" line.
- The morning briefing shows date, weather, money, alerts by severity, and the quiet-day hint only when the day is quiet.
- An interrupted-sleep recap reads like "Slept 2 of 5 days. Woke for: withdrawal, dairy pen 2."
- A "slept through" summary appears when a multi-day sleep completes uninterrupted.
- Warn-level alerts wait in the briefing with "2 warnings waited for you".
- A suppressed critical wake, a quiet hint over a warning, a withdrawal or a passed deadline is never hidden.
- A sleep that passes the horizon is clamped and the applied value is shown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Multi-day sleep | partial | partial | no | `end_phase` accepts `wake_in_days` 1-30 (`clock.ts:36-60`) and the runner executes it (`dispatcher.ts:1560-1596`, `phase-advance.ts:294-384`); the Guided Advance buttons call `/advance` with no sleep args (`GameScreen.tsx:587-596`, `manager.ts:680-695`); the only Guided route is the expert JSON field (`action-dialog.tsx:207-220`) |
| Interrupt mode picker | no | partial | no | `interrupt=critical|none` is validated in the tool (`clock.ts:48-60`); no labelled control exists anywhere - only a raw argument |
| Wake-worthiness preview | no | partial | no | The engine returns `sleep.wouldWakeNow` and `wakeTriggers` after the call (`clock.ts:70-96`); nothing previews it before commitment, and `end_phase` has no dry-run |
| Wake card naming alert, source and action | no | no | no | The runner records `wakeReason` with alert ids (`phase-advance.ts:301-380`, `dispatcher.ts:1580-1593`); no client reads `sleep`, `wakeReason` or `quietDay` |
| Quiet-day hint, honestly suppressed | no | no | no | `quietDayHint` returns null for unfinished work orders, deadlines within 3 days or warn+ zone alerts (`zone-observation.ts:111-140`); its string is returned by `end_phase` at morning (`clock.ts:99-107`) but never rendered |
| Morning briefing with alerts by severity | partial | partial | no | Hud shows day, phase, cash, debt and NAV (`farm-summary.tsx:45-89`); alerts are a flat journal tab (`journal-panel.tsx:346-360`) |
| Act on the wake and return to sleep | no | no | no | No wake surface exists; resuming would need another raw sleep call |
| Interrupted-sleep recap | partial | no | no | The tool envelope carries `simulatedDays`, `reflectionsSkipped`, `wakeReason`, `quietDay`, `clampedToDays` (`dispatcher.ts:1581-1593`); the Guided journal shows only generic result lines (`language.ts:132-160`) |
| "Slept through" summary | no | no | no | No component reads `wakeReason.reason === 'completed'` |
| Clamp to the run horizon | partial | partial | no | `clampSleepToHorizon` shortens the request and the envelope reports `clampedToDays` (`dispatcher.ts:838-850`, `1590-1592`); the player only sees it after the fact |
| Suppressed critical wake never hidden | no | no | no | No surface shows the wake decision; the day recap counts only day/phase changes (`feedback.ts:76-98`) |
| AI job view of the wake decision | no | no | no | The AI screen streams logs and a timeline (`AIScreen.tsx:806-838`); no sleep, wake or quiet-day accounting |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx:587-596` advances directly through `/advance`, so the Guided player never chooses a day count or an interrupt mode; `manager.ts:688-694` builds `end_phase` with empty args.
- `src/_astro/src/game/action-catalog.ts:936-948` defines the advance chores with no `extraInputs`, so `wake_in_days` and `interrupt` never appear as labelled inputs; only the raw JSON editor exposes them (`action-dialog.tsx:207-220`).
- Nothing in `src/_astro/src` reads the runner's sleep outcome (`wakeReason`, `simulatedDays`, `quietDay`, `clampedToDays`) - a grep for `wake`, `sleep` and `quietDay` finds no consumer.
- `quiet_day_hint` is emitted only in the `end_phase` tool result at morning (`clock.ts:99-107`), not in `TurnContext`; the Hud and briefing cannot show it without parsing an old result.
- The wake card cannot name the alert in player language: `wakeReason.alertIds` are raw zone ids (`phase-advance.ts:372-379`), and the alert detail is only in the flat merged list.
- Warn-level alerts never interrupt (correct) but nothing tells the player they waited: the "2 warnings waited for you" line does not exist.
- There is no interrupted-sleep history beyond the generic journal entry; the season recap has no interrupted vs uninterrupted comparison.
- Guided Farm has no practice entry (`PlayScreen.tsx:136`, `400` are the only practice toggle), so a seeded critical wake cannot be rehearsed safely in Guided.

## Proposed UX

- **Sleep verb** on the evening desk beside Advance: "Sleep until..." opens a dialog with a day stepper (1-30, arrow keys and typed numbers), an interrupt radio - "Wake me for critical alerts (recommended)" / "Never wake me early" - each with a one-line explanation, and a preview block.
- **Preview block:** "5 days would pass. Right now this would wake you: withdrawal, dairy pen 2." or the empty state "Nothing is wake-worthy right now. You can sleep safely." It also labels what settles while sleeping and shows the horizon clamp before commitment ("Your run ends in 3 days - sleep will be 3 days").
- **Sleep sequence:** a calm day-by-day tick with the current day and phase and a persistent line "Watching for critical alerts" when the interrupt is on; reduced motion renders it as a text list.
- **Wake card** on an early wake: the alert in plain words, its source zone/pen, severity icon plus text, the day, the resolving verb, and "Sleep remaining: 3 days" with Act and Return to sleep buttons.
- **Morning briefing:** date, weather, money, alerts by severity, and the quiet-day hint only when the engine returned one; when it did not, the briefing names the suppressing alert or deadline instead.
- **Interrupted recap** in the journal and day recap: "Slept 2 of 5 days. Woke for: withdrawal, dairy pen 2." A completed sleep shows "Slept 5 days - nothing critical happened."
- **Primary flow:** finish chores -> Sleep -> set days and interrupt -> read preview -> confirm -> tick -> wake card or clean morning -> resolve -> return to sleep.
- **Manual:** the sleep fields become a labelled form section (days, interrupt, preview of wake-worthy ids) rather than optional raw JSON.
- **AI cockpit:** job view records requested days, interrupt mode, alerts checked, wake decision and reason, and whether the quiet hint was suppressed.

## Data and server needs

- Expose the pre-sleep preview through `end_phase`'s existing data (`clock.ts:70-96`) in a read-only preview call, or add `sleepPreview` to `TurnContext` so the dialog never predicts on its own.
- Type the sleep outcome in `TurnResultView.details` or a dedicated `sleep` field: `{ requestedDays, simulatedDays, reflectionsSkipped, wakeReason, quietDay, clampedToDays }` (`dispatcher.ts:1581-1593`).
- Add the quiet-day hint and its suppression reason to the morning `TurnContext`, not only to a tool result.
- Publish wake-trigger alerts with their message, source and enabling tool so the wake card needs no id parsing (`phase-advance.ts:372-379`).
- Keep `interrupt` a two-value enum owned by the engine (`phase-controller.ts:53-70`); the UI must not infer wake-worthiness.
- The AI job view needs the same fields in the job event stream (`protocol.ts` job events) rather than scraping logs.

## Accessibility

- The Sleep dialog is keyboard operable; the stepper supports arrow keys and typed numbers, and the interrupt is a real radio group, not a mystery toggle.
- The sleep sequence respects reduced motion: day-by-day text instead of a moving clock.
- Severity on the wake card is icon plus text; the source is a written zone/pen name.
- The quiet-day hint is text, never a sound-only cue.
- The wake card focuses its heading politely, announces once via `aria-live`, and never steals focus mid-form.
- Day counts and money use tabular figures with units.

## Player mental model and learnability

- **Prerequisites:** the student knows time advances in days and phases and that alerts have severity.
- **Likely misconception:** "Sleeping is safe because I asked for it." The preview and the wake card teach that sleep is a filter, not a pause: critical alerts still reach the player.
- **First success:** being woken by a real withdrawal alert, resolving it and returning to sleep.
- **Teaching order:** single-phase advance -> multi-day sleep -> interrupt modes -> wake card -> quiet hint -> interrupted recap.
- **Safe practice:** practice exists only on the Manual session setup (`PlayScreen.tsx:136`, `400`); a seeded critical event there lets the player rehearse the wake card, and the interrupt can be toggled freely before sleeping.

## Usability risks

- **The quiet hint claims quiet over a warning** - prevention: the hint is the engine's and is suppressed by any warn-or-worse alert or near deadline; recovery: the briefing shows what suppressed it.
- **A critical wake is suppressed** - prevention: the preview lists wake-worthy alerts and the interrupt setting before sleeping; recovery: a retroactive wake card and a missed-alert report.
- **Warn-level noise interrupts sleep** - prevention: only critical ids are wake-worthy (`zone-observation.ts:76-107`) and the preview says so; recovery: the alert waits in the morning briefing.
- **Trust risk: the player believes `none` still protects them** - prevention: the option explains "no early wake" plainly; recovery: the recap names what passed while sleeping.

## Emotional experience and pacing

- **Before:** the relief of ending the day and the small trust fall of sleeping.
- **During:** calm - the clock moves without demanding attention.
- **After:** either a clean morning or a focused jolt when the wake card appears.
- **Peak and ending:** the peak is the early wake that saves a pen; the ending is the morning briefing. Remove the feeling of having missed something while away.

## Juice and feedback moments

- **Sleep begins** (level 1): the day counter steps quietly and the "watching" line appears; reduced motion: static line; sound: none.
- **Early wake** (level 2): the wake card slides in with the alert source and one pulse; reduced motion: static card; sound: one alert tone, opt-in.
- **Quiet morning** (level 3): the briefing shows a calm hint and the day summary; reduced motion: static; sound: quiet chime, opt-in.

## Open questions

- Should the player choose which alert types are wake-worthy, or is `critical` the only honest setting?
- How long can a multi-day sleep be before the recap becomes a wall of events?
- Does a quiet-day hint build trust or teach the player to stop reading the briefing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A critical zone, pen or withdrawal alert shortens a seeded multi-day sleep when the interrupt is `critical`.
- [ ] Interrupt mode `none` never wakes early, and single-phase advances are unchanged.
- [ ] The quiet-day hint is absent whenever a warning-or-worse alert or a near deadline exists, and the briefing says why when it is absent.
- [ ] The wake card names the alert, its source and the enabling action.
- [ ] Handling the waking alert and returning to sleep continues the remaining days.
- [ ] An interrupted sleep is recorded in the journal with its reason, and a completed sleep shows a slept-through summary.
- [ ] A sleep past the run horizon is clamped and the applied day count is shown before commitment.

## Core dependencies (out of scope)

- Which alert ids are critical, and the wake filter for zones, pens and withdrawals, are engine-owned.
- The sleep and clock advancement logic lives in the runner; the UI displays the decision.
- Whether the quiet-day hint is suppressed is engine logic; the UI must not compute its own quiet state.
- If the wake helper is never consulted by a sleep path, that is an engine wiring fix, not a UI toggle.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/islands/GameScreen.tsx:587-596` advances directly through `/advance`, so the Guided player never chooses a day count or an interrupt mode; `manager.ts:688-694` builds `end_phase` with empty args.
  - `src/_astro/src/game/action-catalog.ts:936-948` defines the advance chores with no `extraInputs`, so `wake_in_days` and `interrupt` never appear as labelled inputs; only the raw JSON editor exposes them (`action-dialog.tsx:207-220`).
  - Nothing in `src/_astro/src` reads the runner's sleep outcome (`wakeReason`, `simulatedDays`, `quietDay`, `clampedToDays`) - a grep for `wake`, `sleep` and `quietDay` finds no consumer.
  - `quiet_day_hint` is emitted only in the `end_phase` tool result at morning (`clock.ts:99-107`), not in `TurnContext`; the Hud and briefing cannot show it without parsing an old result.
  - The wake card cannot name the alert in player language: `wakeReason.alertIds` are raw zone ids (`phase-advance.ts:372-379`), and the alert detail is only in the flat merged list.
  - Warn-level alerts never interrupt (correct) but nothing tells the player they waited: the "2 warnings waited for you" line does not exist.
  - There is no interrupted-sleep history beyond the generic journal entry; the season recap has no interrupted vs uninterrupted comparison.
  - Guided Farm has no practice entry (`PlayScreen.tsx:136`, `400` are the only practice toggle), so a seeded critical wake cannot be rehearsed safely in Guided.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
