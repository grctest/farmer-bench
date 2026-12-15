# Four-phase clock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/01-four-phase-clock-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the HUD names the day and phase, draws a four-segment strip inside Run details, offers Next phase and a bounded sleep dialog, and prints a boundary receipt; but the strip is not the clock, the sleep preview lists no phase commits or deadlines, there is no tick readout or day-close reconciliation, and the season calendar and two-run trace are absent.

## What the prompt asks for

- The current phase, day number, tick and season progress are visible before any advance.
- Each phase boundary settles its work exactly once and the receipt proves it rather than asserting it.
- A multi-day sleep previews, then performs, every intervening phase commit.
- Two runs of the same seed produce the same day-by-day trace, so a replay can be trusted.
- No crop, wage or market event is silently skipped by a long sleep.
- Night work and crew rest are visibly part of the same rhythm, not a hidden reset.
- The student learns what a phase is for by watching a day close, not by reading a tick table.
- A Day Clock card with a four-segment strip, "Day N of 365", a season bar, a tick popover and a Next phase / Sleep primary pair.
- Advance one phase, advance to a named phase, or sleep several days, with the crossed commits enumerated before confirmation.
- A sleep dialog grouped by day, pinned season end and deadlines, and a confirm button that counts the phase commits.
- A boundary receipt (tick before and after, phase, settled items, "All counted" / "Needs attention") and a Day Recap grouped by phase.
- A Season Calendar one layer down and a two-run trace comparison in the season report.
- Reconciliation at day close, an amber mismatch state, quiet-phase copy distinct from an error, and "not available" for unpublished fields.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase and day always visible | yes | yes | partial | `farm-summary.tsx:213-223` stamps the phase glyph, phase word and `Day N · Year N`; `PlayScreen.tsx:449-455` badges `day · phase`; `RunDetail.tsx:550-575` shows day and phase only per timeline row |
| Four-segment phase strip | partial | no | no | `farm-summary.tsx:28-65` renders four gradient segments with the active one ringed, but only inside the Run details popover (`farm-summary.tsx:338`); no segment is a control and there is no per-phase popover |
| Season progress and horizon | partial | partial | no | `SessionView.horizonDays` (`protocol.ts:1018`) is printed only in a Run details badge (`farm-summary.tsx:330-333`); `PlayScreen` shows `roundsLeft` but not the horizon; no progress bar exists |
| Tick readout | no | no | partial | `SessionView` carries no tick (`protocol.ts:1001-1035`); `ContextBuiltAtView.tick` is served (`protocol.ts:4156-4161`) but never rendered; ticks appear only in run evidence (`history-desk.tsx:484`, `RunDetail.tsx:550-575`) |
| Advance one phase | yes | yes | n/a | `farm-summary.tsx:251-260` Next phase; `GameScreen.tsx:684-692` calls `api.advanceSession(id,'phase')`; `PlayScreen.tsx:350-357,596-606` has its own button |
| Advance to a named phase | no | no | no | `AdvanceRequestSchema` accepts only `phase`, `day` or `reflection` (`protocol.ts:985-994`); the strip has no target picker |
| Sleep several days with preview | partial | partial | no | `day-clock.tsx:127-267` SleepDialog has a 1-30 stepper, season clamp (`57-69,222-227`), wake-day line (`71-77,219`) and critical/none interrupt (`228-250`); it lists no phase commits and no deadlines; Manual reaches it only through the schema-driven `end_phase` form (`registry/clock.ts:15-104`) |
| Confirm before advancing | partial | partial | n/a | The sleep dialog is itself the confirmation (`day-clock.tsx:251-257`), but Next phase advances immediately with no preview (`GameScreen.tsx:684-692`); the dialog warns sleep cannot be undone (`day-clock.tsx:164-167`) |
| Boundary receipt | partial | partial | no | `day-clock.tsx:84-120` builds lines from `nightClose` and the client delta, rendered at `farm-summary.tsx:381-392`; no tick before/after, expected tick or mismatch state |
| Day Recap grouped by boundary | partial | no | no | `day-recap-dialog.tsx:248-338` opens only when the day changes (`GameScreen.tsx:264-268`) and lists one lumped delta plus Night close (`141-246`); no per-boundary sections |
| Season Calendar | no | no | no | `season-journey.tsx:12-40` is a four-season pill ribbon; `WorkWindowStrip` is mounted only in the perennial desk (`perennial-desk.tsx:482`) |
| Two-run trace comparison | no | no | partial | `CompareScreen.tsx:124-200` charts NAV and cash by day only; `RunDetail.tsx:550-575` diffs nothing, it lists one run's timeline |
| Quiet phase vs error | no | no | no | Both end in the same toast family "Turn resolved" / "Turn had problems" (`GameScreen.tsx:586-596`); `language.ts` has no quiet-phase line |
| Day-close reconciliation | no | no | no | Nothing compares a closed day's tick to an expected tick; `CalendarView` has no tick (`protocol.ts:3240-3248`) |
| Crew work in the rhythm | partial | no | partial | The receipt only counts completed and failed orders (`day-clock.tsx:93-98`); `NightCloseView` also carries paused, cancelled and harvests (`protocol.ts:3822-3847`) shown in the recap (`day-recap-dialog.tsx:180-244`) |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/farm-summary.tsx:28-65` is the phase strip, but it is a row of inert spans hidden in a popover; nothing offers "advance to this phase", a phase purpose line, or what settled at this phase's start.
- `src/_astro/src/components/game/day-clock.tsx:127-267` is the only sleep affordance and it previews day count and wake day only; the engine's `end_phase` already returns `sleep.wouldWakeNow` and `wakeTriggers` (`registry/clock.ts:83-98`) and the dispatcher runs the multi-day cascade, but no per-commit or per-deadline list reaches the dialog.
- `src/_astro/src/islands/GameScreen.tsx:684-692` advances with no confirmation, no receipt beyond `lastResult`, and no journal line; the boundary receipt is assembled later from `nightClose` and the client delta.
- `src/_astro/src/components/game/day-clock.tsx:84-120` reconciles nothing: it counts postings, work orders, cash, alerts and deadlines, so a skipped boundary or a tick mismatch is invisible.
- `src/_elysia/app/src/protocol.ts:1001-1035` has no `tick` on `SessionView` and `protocol.ts:3240-3248` has no tick, season end or deadline roll-up on `CalendarView`, so neither the clock nor a sleep dialog can reconcile or pin anything.
- `src/_astro/src/islands/GameScreen.tsx:264-268` turns a day change into a modal recap; there is no always-available Day Recap and no grouping of journal lines under the phase that produced them.
- `src/_astro/src/components/game/season-journey.tsx:12-40` is the whole calendar; crop windows (`game/work-window.ts:57-133`) are only drawn in the perennial desk.
- `src/_astro/src/islands/CompareScreen.tsx:124-200` compares runs by NAV and cash, not by day/phase/close-tick trace, so a replay mismatch cannot be seen.
- `src/_astro/src/components/game/day-recap-dialog.tsx:180-244` attributes settled orders to the day, not to the crew or machine that settled them.
- `advance()` does not route through `recordTurnResult` (`GameScreen.tsx:684-692` versus `519-560`), so a phase advance produces no toast and no journal entry.

## Proposed UX

- **Day Clock card (HUD centre, replacing the phase stamp as the anchor):** four segments Morning, Afternoon, Evening, Night with the active phase written out below the strip, "Day 87 of 365", a thin season bar, and "Next: Evening - settles crew work and payroll accrual". Primary "Next phase", secondary "Sleep…", tick readout in a "Clock details" popover.
- **Phase strip as a tablist:** arrow keys move between segments; Enter opens the phase popover - what this phase is for, what settled at its start (last receipt), what is still open - and a footer action "Advance to Evening" that lists every boundary it will cross before running.
- **Sleep dialog:** keep the stepper, wake-day line, interrupt choice and season clamp; add a scrollable preview grouped by day with one row per phase commit ("Day 88 - evening → night - settles wages, work orders"), pin season end and any deadline inside the span at the top, and make the confirm read "Sleep 3 days (12 phase commits)".
- **Boundary receipt (under the HUD, replacing the dashed count list):** "Day 87 Evening - tick 347 → 348 (expected 348). Settled: 2 work orders, 1 wage line. All counted." A mismatch is amber: "This day closed 2 ticks early - a replay may differ" with "Open trace".
- **Quiet phase:** "Quiet phase - nothing to settle" with a muted glyph, visually distinct from the error tone.
- **Day Recap:** one collapsible section per boundary with the journal lines grouped under their phase; the Night close section keeps its fixed-order rows.
- **Season Calendar (Office › Calendar):** month grid with crop windows from `work-window.ts`, deadlines from `context.deadlines`, weather days and planned work.
- **Season report trace:** two columns of day, phase, close tick and a match marker, reusing the replay frames RunDetail already fetches.
- **Primary flow:** read the strip → press Next phase → read the receipt → open the Recap at day close → check the calendar → sleep with a full preview when the plan is clear.
- **New-player default:** strip and Next phase only; tick readout, Sleep and the calendar unlock after the first full day closes.
- **Blocked advance:** "The day can't advance yet - the open planting decision needs an answer" with a link to the pending dialog.

## Data and server needs

- Add `tick`, `seasonEndDay` and `phaseRoundBudget` to `CalendarView` (`protocol.ts:3240-3248`), or surface `ContextBuiltAtView.tick` (`protocol.ts:4156-4161`) in the HUD.
- Project a typed boundary receipt `{ fromTick, toTick, expectedTick, phase, day, settled: [{ label, count, crewId? }], mismatches }` from the phase-resolution record onto `TurnResultView` (`protocol.ts:4268-4275`) instead of rebuilding it from counts in `day-clock.tsx`.
- Extend `AdvanceRequestSchema` (`protocol.ts:985-994`) with a target phase and `wakeInDays`/`interrupt`, routed to `end_phase`, whose arguments `registry/clock.ts:15-104` already validates.
- Return the sleep preview (phase commits per day, deadlines crossed, would-wake) from the same tool data the dispatcher already computes (`registry/clock.ts:83-98`).
- Type `TurnContext.deadlines` (`protocol.ts:4184`) so the dialog can pin them instead of treating them as `unknown`.
- Expose phase-commit rows (tick range, phase, settlement count) for the trace; `RunDetail` already fetches replay frames, so a two-run compare can reuse `getReplay`.
- Keep `redactSeeds` unchanged: tick, phase and settlement metadata carry no seed.

## Accessibility

- The strip is text-first: the active phase is written out and also carries an underline and a shape, not the gradient alone (`farm-summary.tsx:28-65` is currently a gradient plus uppercase text).
- Day and tick counters use tabular figures with units ("day 87", "tick 348"), and the tick stays in a popover for new players.
- Keyboard: the strip is a tablist with arrow/Home/End, Enter opens the popover, Escape closes it, the primary button is reachable, and focus returns to the clock after the receipt.
- Reduced motion: the segment swaps with a text change; `fb-rise`/`fb-stamp` on the HUD (`farm-summary.tsx:215`) are suppressed by `global.css:263-269`.
- The sleep preview is a real list with per-day headings and a summary ("3 days, 12 phase commits, crosses 1 deadline"); the confirm button keeps a 44 px target.
- At 360 px the strip stays four segments on one row with the active phase written below, the sleep dialog scrolls inside itself, and there is no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** a day has parts, crops grow over days, and time only moves forward.
- **Likely misconception:** "Sleep jumps to the end, so nothing happens in between." The preview must list every phase commit before the confirm enables.
- **First success:** advancing one phase and seeing the receipt's tick and settled items match the clock.
- **Teaching order:** read the phase name → advance one phase → read the receipt → sleep one day with preview → read the Day Recap → compare two runs.
- **Safe practice:** Practice mode with a fixed seed; since time cannot be undone, the sleep confirmation is the safety net.

## Usability risks

- **Sleep silently skips a boundary** - prevention: the dialog enumerates every phase commit and the button counts them; recovery: the recap marks the missing boundary and offers replay from the last day.
- **The tick counter is cosmetic** - prevention: it is labelled as engine ticks and reconciles at day close; recovery: a mismatch opens the trace instead of quietly correcting the number.
- **A clamped sleep count looks like a typo** - prevention: the stepper echoes the applied count and the reason ("Pinned to the season end: only 4 days remain"); recovery: "Sleep to season end" is one tap.
- **Trust risk - the receipt disagrees with the clock** - prevention: both read the same published tick and the mismatch is amber; recovery: the trace keeps both values and "Report mismatch" is offered.
- **Next phase feels reversible** - prevention: the button names the boundary it closes and the receipt persists; recovery: the trace and replay are the only undo and are linked from the receipt.

## Emotional experience and pacing

- **Before:** steady anticipation - the day is a rhythm the player is about to set.
- **During:** light control, like tapping a metronome; the sleep dialog should feel like planning, not gambling.
- **After:** satisfaction when the receipt reads "All counted"; calm when a mismatch is caught early.
- **Peak and ending:** the peak is day-close reconciliation; the ending is the season summary with every day reconciled. Remove the feeling of wasted time in a long sleep by showing progress day by day.

## Juice and feedback moments

- **Phase boundary** (level 1): the active segment moves one notch and the new phase is named; reduced motion: instant text swap; sound: one soft wood-block click, opt-in.
- **Day reconciled** (level 2): recap totals count up to their settled values and stop; reduced motion: values appear final; sound: a quiet two-note chime, opt-in.
- **Season complete** (level 3): the calendar fills and the season report opens on the reconciled trace; reduced motion: static filled calendar; sound: a short harvest fanfare, opt-in.

## Open questions

- Should students ever see raw ticks, or only days and phases with ticks in a detail drawer?
- How long should a 365-day season take in real time before a long sleep feels necessary?
- Is run comparison a student feature, a teacher view, or operator-only?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and is inspectable.
- [ ] Each phase boundary settles exactly once, and its receipt names what settled.
- [ ] A multi-day sleep previews every intervening phase commit and performs them all.
- [ ] Two seed-1 runs show identical day-by-day traces, or the mismatch is flagged with day and tick.
- [ ] The clock never shows a tick or phase the engine has not published - unavailable fields say so.
- [ ] The sleep day count is whole, bounded by the days left, defaulted, and a clamp is echoed with its reason.
- [ ] The sleep dialog's confirm button states the day count and the phase commits it will cross.
- [ ] A completed sleep ends in a receipt that reconciles each day, and a mismatch stays visible instead of being corrected.
- [ ] At 360 px the phase strip and sleep dialog have no horizontal overflow and the primary button keeps a 44 px target.
- [ ] Axe reports no serious or critical violations with the sleep dialog open; segments' names match their visible labels.

## Core dependencies (out of scope)

- The engine owns the 1460-tick crop year, the phase windows and the canonical system order (`clock.ts`, `runner/phase-advance.ts`); the UI displays them and never recomputes them.
- Phase commits and settlements are engine authority; the receipt reports them, it does not derive them.
- Deterministic rulesets make two runs comparable; the UI can only compare traces the engine records.
- Per-crew attribution of settled work depends on the engine exposing it on the night-close record.
