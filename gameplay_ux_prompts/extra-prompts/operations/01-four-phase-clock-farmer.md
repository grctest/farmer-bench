# Four-phase-clock farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md`. Focus: the day as four visible beats - the player always knows which phase they are in, what settles at the next boundary, and that a long sleep skips nothing.

## Player fantasy

You are conducting the season. The day moves in four beats, the farm settles a little at each beat, and the whole year - 365 days, 1460 ticks - stays in step. Sleeping three days should feel like fast-forwarding a song, not cutting it.

## Goals

- **Orientation before time moves:** the player sees the current phase, day number, tick and season progress before any advance.
- **A trustworthy beat:** each phase boundary settles its work exactly once, and the receipt proves it instead of asserting it.
- **Sleep without gaps:** a multi-day sleep previews and then performs every intervening phase commit.
- **Comparable seasons:** two runs of the same seed produce the same day-by-day trace, so a student can trust a replay.
- **Economic:** no crop, wage or market event is silently skipped by a long sleep.
- **Stewardship:** night work and crew rest are visibly part of the same rhythm, not a hidden reset.
- **Learning:** the student learns what a phase is for by watching a day close, not by reading a tick table.

## Where it appears

- **Guided Farm:** the Day Clock card at the top of the farm view - a four-segment phase strip, "Day 87 of 365", a season progress bar, the tick readout in a detail popover, and the primary button ("Next phase" / "Sleep..."). The Day Recap and Season Calendar sit one layer down.
- **Manual:** a compact clock readout in the session bar plus the advance tool form - brief.
- **AI cockpit:** the run timeline with one row per phase commit and the tick range it covered - brief.

## Core loop

1. **Notice** the phase strip: the active phase, what settled at its start, and what will settle at the next boundary.
2. **Choose** to advance one phase, advance to a named phase, or sleep several days.
3. **Confirm** a sleep in a dialog that lists every day and phase it will cross, with season end and pending deadlines pinned to the top.
4. **See** the boundary receipt - tick before and after, phase name, items settled - and the matching Day Recap entry.
5. **Plan** the next move against the season calendar, often deciding that one more day is worth waiting.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Advance one phase | Day Clock primary button | - | Crosses exactly one boundary and shows its receipt |
| Advance to a named phase | Phase strip segment menu | Target phase | Crosses the boundaries up to that phase, keeping each receipt |
| Sleep several days | Day Clock > Sleep | Day count | Preview lists every crossed phase commit; confirm performs them all |
| Open the Day Recap | Day Clock > Today | Day | Boundary receipts, settled work, cash and inventory deltas |
| Open the Season Calendar | Season progress bar | Day | Crop windows, deadlines, weather and planned work |
| Compare two runs | Season report > Trace | Two seed-1 runs | Day-by-day phase trace side by side, mismatches flagged |

- The sleep day count is a bounded whole number (1 to the days left in the season, default 1) with a unit and the landing day shown; the target phase is chosen from the four published phases as a picker, never typed as a code.

## Screens and panels

- **Day Clock card:** four phase segments with the active one written out, "Day N of 365", and a thin season bar. The next-boundary line reads "Next: [phase] - settles [short summary]".
- **Phase detail popover:** what this phase is for, what settled at its start, and what is still open; reachable by keyboard from the strip.
- **Sleep dialog:** a scrollable list grouped by day, each row "Day 88 - [phase] - [what settles]". The last row is the landing phase. Season end and any deadline that would pass are pinned at the top.
- **Boundary receipt:** a small card after each advance: tick before -> tick after, phase name, items settled, and one "All counted" or "Needs attention" line.
- **Day Recap:** one collapsible section per boundary, with journal lines grouped under the phase that produced them.
- **Season report trace:** a table of day, phase, tick at close, and a match marker between two runs.
- **Empty state:** before the first advance the clock reads "Day 1 - [phase]. Press Next phase to begin." with no invented tick history.

## Feedback and consequences

- **Before commitment:** the sleep dialog names every phase commit it will trigger and any deadline it will cross; the button reads "Sleep 3 days (12 phase commits)".
- **After commitment:** the boundary receipt and Day Recap show what settled; the clock steps one notch, never spins.
- **Reconciliation:** at each day close, a quiet line reads "Day 87 closed at tick 348 (expected 348)". A mismatch is amber: "This day closed 2 ticks early - a replay may differ."
- **Quiet is not broken:** a phase that settled nothing says "Quiet phase - nothing to settle", distinct from an error.
- **Never hide:** a skipped-looking boundary, a refusal reason, or a metric the engine cannot publish - unavailable fields say "not available", never zero.
- **Deal in one line:** the confirm line reads "Sleep 3 days - 12 phase commits - crosses: lease rent (day 89)" so the cost of time and the pinned deadlines are read together.
- **Receipt:** the sleep dialog ends in a receipt - "Slept 3 days - day 87 to 90, 12 phase commits, all counted" - reconciling each day in one line, and any mismatch is kept in the receipt rather than corrected silently.

## Progression and unlocks

- **New player:** one "Next phase" button and the phase name; the tick readout stays tucked away until a tutorial asks about it.
- **First week:** the Day Recap and "Sleep 1 day" appear after the student closes a full day.
- **Mid game:** multi-day sleep, the Season Calendar and deadline pins.
- **Later:** the trace comparison and season replay become trust and learning tools rather than debug views.

## Failure and recovery

- "The day can't advance yet - finish the open choice first." -> links to the open dialog or pending order.
- "That sleep would cross the end of the season." -> the dialog caps the day count and offers "Sleep to season end".
- "Day 42 closed out of step. This run may not match another run of the same seed." -> "Open trace" shows the boundary rows; "Report mismatch" keeps both runs.
- A failed advance changes nothing: the clock stays on the same boundary and the attempt stays in the journal with its reason.

## Workers and automation

The phase strip is also the crew's rhythm. Each boundary receipt groups settled work by crew and machine ("2 orders finished, 1 paused for rest"). A phase with no crew work says so. Night automation is summarized as settled, not as a black box, and the morning receipt names what the night passes changed.

## Accessibility and comfort

- The phase strip is text-first: the active phase is written out, never color alone, and also carries a shape and an underline.
- Day and tick counters use tabular figures and always carry units ("tick 348", "day 87").
- Advancing is fully keyboard-operable: Enter on the primary button, arrow keys across the strip, focus returned to the clock after the receipt.
- Reduced motion: the clock steps instantly with a text change and the receipt appears without sliding.
- Sound is opt-in: a soft click per boundary, never required to understand the result.
- At 360 px the phase strip stays four segments on one row with the active phase written below it, and the sleep dialog scrolls internally with no horizontal overflow; the primary button keeps a 44 px target.
- Axe is clean (no serious/critical) with the sleep dialog open; each phase segment's accessible name is "Morning, active" or "Night, next" and matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has parts and that crops grow over days.
- **Likely misconception:** "Sleep jumps to the end, so nothing happens in between." The sleep dialog lists every phase commit before the button is enabled, and the recap proves them afterwards.
- **First success:** advancing one phase and watching the receipt match the clock.
- **Teaching order:** read the phase name -> advance one phase -> read the receipt -> sleep one day with preview -> read the Day Recap -> compare two runs.
- **Safe practice:** Practice mode with a fixed seed; since time cannot be undone except by replay, the confirmation dialog is the safety net.

## Usability risks

- **Sleep silently skips a boundary** - prevention: the dialog enumerates every phase commit and the button counts them; recovery: the recap marks the missing boundary and offers replay from the last day.
- **The tick counter is cosmetic** - prevention: it is labeled as engine ticks and reconciles at day close; recovery: a mismatch opens the trace instead of quietly correcting the number.
- **A failed phase looks empty** - prevention: "quiet phase" and "phase error" have different copy and icons; recovery: the error links to its journal entry.
- **Trust risk - two identical seeds look different** - prevention: traces are compared day by day with mismatches named; recovery: "Report mismatch" keeps both runs intact for the operator.
- **A clamped sleep count looks like a typo** - prevention: the stepper echoes the applied count and the reason ("capped at season end - day 365"); recovery: "Sleep to season end" is offered as one tap.

## Emotional experience and pacing

- **Before:** steady anticipation - the day is a rhythm the player is about to set.
- **During:** light control, like tapping a metronome; the sleep dialog should feel like planning, not gambling.
- **After:** satisfaction when the receipt reads "All counted"; calm when a mismatch is caught early.
- **Peak and ending:** the peak is the day-close reconciliation; the ending is the season summary with 365 reconciled days. Remove the feeling of wasted time during a long sleep by showing progress day by day.

## Juice and feedback moments

- **Phase boundary** (level 1): the active segment moves one notch with the new phase named; reduced motion: instant text swap; sound: one soft wood-block click, opt-in.
- **Day reconciled** (level 2): recap totals count up to their settled values and stop; reduced motion: values appear final; sound: a quiet two-note chime, opt-in.
- **Season complete** (level 3): the calendar fills and the season report opens on the reconciled trace; reduced motion: static filled calendar; sound: a short harvest fanfare, opt-in.

## Open questions

- Should students ever see raw ticks, or only days and phases with ticks in a detail drawer?
- How long should a 365-day season take in real time before a long sleep feels necessary?
- Is run comparison a student feature, a teacher view, or operator-only?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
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

- The engine owns the 1460-tick crop year, the phase windows and the canonical system order; the UI displays them and never recomputes them.
- Phase commits and settlements are engine authority; the receipt reports them, it does not derive them.
- Deterministic rulesets make two runs comparable; the UI can only compare traces the engine records.
