# Four-phase clock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/01-four-phase-clock-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the HUD already names the day, phase, actions left and season progress, and phase/day advance works, but the four-segment phase strip, tick readout, sleep preview, boundary receipt, day-close reconciliation, season calendar and two-run trace are absent from the player surface.

## What the prompt asks for

- A Day Clock card with four phase segments, "Day N of 365", a season progress bar, a tick popover and a primary "Next phase" / "Sleep..." button.
- Advance one phase, advance to a named phase, or sleep several days, with every crossed phase commit listed before confirmation.
- A sleep dialog that enumerates day by day, pins season end and pending deadlines, and counts the commits on the button.
- A boundary receipt after each advance: tick before and after, phase name, items settled, and an "All counted" / "Needs attention" line.
- A Day Recap grouped by phase and a Season Calendar one layer down.
- Day-close reconciliation against the expected tick, with an amber mismatch state.
- A two-run day-by-day trace comparison that flags mismatches.
- Quiet-phase copy distinct from an error, and "not available" for anything the engine cannot publish.
- Night and crew work folded into the same rhythm, with a morning receipt naming what night passes changed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Phase and day always visible | yes | partial | partial | `farm-summary.tsx:46-60` writes the phase out and shows `Day N · Year N`; `GameScreen.tsx:756-765` badges `day · phase · actions left` |
| Four-segment phase strip | no | no | no | `season-journey.tsx:4-40` renders the four *seasons* as pills; the four phases defined in `clock.ts:20-52` are never drawn as segments |
| Season progress | yes | partial | no | `farm-summary.tsx:66-79` renders `Day N of horizonDays` with a progress bar; `season-journey.tsx:30-36` adds month and day-of-month |
| Tick readout | no | no | partial | `SimClock.ticks` exists (`clock.ts:88-94`) but `CalendarView` (`protocol.ts:1169-1177`) carries no tick; only `RunDetail.tsx:157,335` shows frame ticks |
| Advance one phase | yes | yes | n/a | `GameScreen.tsx:587-595` calls `api.advanceSession(id, 'phase')`; buttons at `GameScreen.tsx:804-813`; `PlayScreen.tsx:349-352,599-619` has its own advance |
| Advance to a named phase | no | no | no | `AdvanceRequestSchema` accepts only `phase`, `day` or `reflection` (`protocol.ts:556-565`) |
| Sleep several days with preview | no | no | no | `end_phase` accepts `wake_in_days` 1-30 and `interrupt` (`registry/clock.ts:15-104`) and `runner/phase-advance.ts` implements the cascade, but no frontend code sends `wake_in_days` |
| Confirm before advancing | no | no | n/a | `advance()` dispatches immediately (`GameScreen.tsx:587-595`); the header buttons have no dialog |
| Boundary receipt | no | no | partial | `feedback.ts:76-113` reduces a phase change to "The clock moved to a new phase."; `advance()` never journals its result (`GameScreen.tsx:587-595`) |
| Day Recap | partial | no | no | `DayRecapDialog` opens only on a day change (`GameScreen.tsx:218-227`, `1005-1025`) and lists cash/message/alert/deadline deltas (`day-recap-dialog.tsx:33-52`) |
| Season Calendar | no | no | no | No crop-window/deadline/weather calendar exists under `src/_astro/src/components/game/`; `SeasonJourney` is a ribbon (`season-journey.tsx:12-40`) |
| Two-run trace comparison | no | no | partial | `CompareScreen` plots NAV/cash series only (`CompareScreen.tsx:54,140`); `RunDetail.tsx:423-451` diffs frames inside one run |
| Quiet phase vs error | no | no | no | `recordTurnResult` toasts "Turn resolved" or "Turn had problems" (`GameScreen.tsx:470-510`); a quiet phase and a settled phase share one success path |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/farm-summary.tsx` is the whole "Day Clock": one gradient phase banner, a season ribbon, a progress bar and two header lines - no phase strip, segment menu, tick popover or next-boundary summary.
- `src/_astro/src/islands/GameScreen.tsx:804-822` exposes "Finish phase" and "Next day" as bare buttons with no consequence label; "Next day" sends `advance_one_day`, which is phase-gated in the registry, so at Night it is refused while still looking enabled.
- `advance()` at `GameScreen.tsx:587-595` bypasses `recordTurnResult`, so a phase advance produces no journal entry, no toast and no receipt even when the call succeeds.
- No sleep affordance exists despite engine support: `registry/clock.ts:15-104` documents `wake_in_days`/`interrupt`, `phase-controller.ts:65-90` parses the sleep request, and `phase-advance.ts` runs the multi-day cascade - all unreachable from the dashboard.
- `src/_astro/src/game/feedback.ts` can only compare day/phase/cash/inbox/alert/deadline counts, so a boundary receipt with tick ranges and settled items cannot be assembled from the current `FarmSnapshot`.
- The Day Recap is a single dialog keyed to a day change (`GameScreen.tsx:218-227`); there is no per-boundary collapsible section and no grouping of journal lines under the phase that produced them.
- `CalendarView` (`protocol.ts:1169-1177`) has no tick, season end or pending-deadline roll-up, so the clock cannot reconcile an expected tick or pin deadlines in a sleep dialog.
- No Guided Farm component reads the engine's notice stream at phase close; the only phase-close text is the generic feedback line.
- There is no trace-comparison screen for two runs; `CompareScreen` charts NAV and cash, and `RunDetail`'s replay diffs frames within one run.

## Proposed UX

- **Day Clock card (top of Guided Farm, replacing the phase banner):** four segments Morning, Afternoon, Evening, Night, with the active one written out, underlined and shape-marked; "Day 87 of 365"; a thin season bar; a "Next: Evening - settles crew work and payroll accrual" line; primary "Next phase" and secondary "Sleep...".
- **Phase detail popover:** what this phase is for, what settled at its start (from the last receipt) and what is still open; reached with arrow keys from the strip.
- **Sleep dialog:** a day-count stepper (1-30), a scrollable preview grouped by day with one row per phase commit, pinned rows for season end and any deadline that would pass, an interrupt choice (critical / none), and a confirm button reading "Sleep 3 days (12 phase commits)".
- **Boundary receipt (inline result strip):** "Day 87 Evening - tick 347 -> 348. Settled: 2 work orders, 1 wage line. All counted.", or amber "This day closed 2 ticks early - a replay may differ" with "Open trace".
- **Day Recap extension:** one collapsible section per boundary, journal lines grouped under their phase, and a quiet-phase line that is visually distinct from an error.
- **Season Calendar (Office tab):** month grid with crop windows, deadlines from `context.deadlines`, weather from `context.weather.days` and planned work.
- **Trace comparison (Season report):** two columns of day/phase/close tick with mismatches highlighted, built from replay frames.
- Primary flow: read the strip -> press Next phase -> read the receipt -> open the Day Recap when the day closes -> plan against the calendar -> sleep with a full preview when the plan is clear.
- **Phase menu:** pressing Enter on a segment offers "Advance to this phase", which lists every boundary it will cross before the button runs.
- **Season-end pin:** the sleep dialog reads "Season ends in 278 days - this sleep crosses no season end", or caps the count and offers "Sleep to season end".
- **Receipt copy:** "Day 87 Evening closed at tick 348 (expected 348). Settled: 2 work orders, 1 wage line. All counted."
- **Quiet phase:** "Quiet phase - nothing to settle" with a muted icon, visually distinct from the error state.
- **Blocked advance:** "The day can't advance yet - the open planting dialog needs a decision." with a link to the dialog.
- **New-player default:** only "Next phase" and the phase name; tick readout and Sleep appear after the first full day closes.

## Data and server needs

- Add `tick`, `seasonEndDay` and `phaseRoundBudget` to `CalendarView` (`protocol.ts:1169-1177`, populated beside `state.clock` in `observation.ts:1140-1149`).
- Project a typed boundary receipt `{ fromTick, toTick, phase, day, settled: [{ label, count }], mismatches }` from the phase-resolution record and expose it on `TurnResultView` or a new `SessionDetail.receipts`.
- Type `deadlines` (`protocol.ts:1198`) so the sleep preview can pin them instead of treating them as `unknown`.
- Extend `AdvanceRequestSchema` (`protocol.ts:556-565`) with `wakeInDays` and `interrupt`, routed to `end_phase` with the arguments `registry/clock.ts:15-104` already validates.
- Expose phase-commit rows (tick range, phase, settlement count) for the trace; `RunDetail` already fetches replay frames, so a two-run compare route can reuse `getReplay` with two refs.
- Keep `redactSeeds` unchanged; tick and phase metadata are not seed-bearing.

## Accessibility

- Phase segments are text first: the active phase is written out and also carries an underline and a shape, never colour alone (the current banner is a gradient plus uppercase text, `farm-summary.tsx:46-60`).
- Day and tick counters use tabular figures and units ("day 87", "tick 348"); the tick stays in a popover for new players.
- Keyboard: the strip is a tablist with arrow/Home/End, Enter opens the popover, the primary button is reachable, and focus returns to the clock after the receipt.
- Reduced motion: the segment swaps with a text change; the `fb-rise` on the HUD (`farm-summary.tsx:48`) is decorative and should be suppressed.
- The sleep dialog's preview is a real list with headings per day and a text summary ("3 days, 12 phase commits, crosses 1 deadline").

## Player mental model and learnability

- **Prerequisites:** a day has parts and crops grow over days.
- **Likely misconception:** "Sleep jumps to the end, so nothing happens in between." The sleep preview must list every phase commit before the confirm button enables.
- **First success:** advancing one phase and seeing the receipt's tick and settled items match the clock.
- **Teaching order:** read the phase name -> advance one phase -> read the receipt -> sleep one day with preview -> read the Day Recap -> compare two runs.
- **Safe practice:** Practice mode with a fixed seed; since time cannot be undone, the sleep confirmation is the safety net.

## Usability risks

- **Sleep silently skips a boundary** - prevention: the dialog enumerates every phase commit and the button counts them; recovery: the recap marks the missing boundary and offers replay from the last day.
- **The tick counter is cosmetic** - prevention: it is labelled as engine ticks and reconciles at day close; recovery: a mismatch opens the trace instead of silently correcting the number.
- **"Next day" fails at Night with no explanation** - prevention: the button reads the current phase and offers "Wake to morning" at Night; recovery: the refusal names the phase and explains when changes reopen.
- **Trust risk - two identical seeds look different** - prevention: trace comparison is day by day with mismatches named; recovery: "Report mismatch" keeps both runs intact.

## Emotional experience and pacing

- **Before:** steady anticipation - the day is a rhythm the player is about to set.
- **During:** light control, like tapping a metronome; the sleep dialog should feel like planning, not gambling.
- **After:** satisfaction when the receipt reads "All counted"; calm when a mismatch is caught early.
- **Peak and ending:** the peak is the day-close reconciliation; the ending is the season summary with every day reconciled. Remove the feeling of wasted time during a long sleep by showing progress day by day.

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
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each phase boundary settles exactly once, and its receipt names what settled.
- [ ] A multi-day sleep previews every intervening phase commit and performs them all.
- [ ] Two seed-1 runs show identical day-by-day traces, or the mismatch is flagged with day and tick.
- [ ] The clock never shows a tick or phase the engine has not published - unavailable fields say so.

## Core dependencies (out of scope)

- The engine owns the 1460-tick crop year, the phase windows and the canonical system order (`clock.ts`, `runner/phase-advance.ts`); the UI displays them and never recomputes them.
- Phase commits and settlements are engine authority; the receipt reports them, it does not derive them.
- Deterministic rulesets make two runs comparable; the UI can only compare traces the engine records.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/farm-summary.tsx` is the whole "Day Clock": one gradient phase banner, a season ribbon, a progress bar and two header lines - no phase strip, segment menu, tick popover or next-boundary summary.
  - `src/_astro/src/islands/GameScreen.tsx:804-822` exposes "Finish phase" and "Next day" as bare buttons with no consequence label; "Next day" sends `advance_one_day`, which is phase-gated in the registry, so at Night it is refused while still looking enabled.
  - `advance()` at `GameScreen.tsx:587-595` bypasses `recordTurnResult`, so a phase advance produces no journal entry, no toast and no receipt even when the call succeeds.
  - No sleep affordance exists despite engine support: `registry/clock.ts:15-104` documents `wake_in_days`/`interrupt`, `phase-controller.ts:65-90` parses the sleep request, and `phase-advance.ts` runs the multi-day cascade - all unreachable from the dashboard. - likely addressed - verify (Day Clock/sleep dialog)
  - `src/_astro/src/game/feedback.ts` can only compare day/phase/cash/inbox/alert/deadline counts, so a boundary receipt with tick ranges and settled items cannot be assembled from the current `FarmSnapshot`.
  - The Day Recap is a single dialog keyed to a day change (`GameScreen.tsx:218-227`); there is no per-boundary collapsible section and no grouping of journal lines under the phase that produced them.
  - `CalendarView` (`protocol.ts:1169-1177`) has no tick, season end or pending-deadline roll-up, so the clock cannot reconcile an expected tick or pin deadlines in a sleep dialog. - likely addressed - verify (Day Clock/sleep dialog)
  - No Guided Farm component reads the engine's notice stream at phase close; the only phase-close text is the generic feedback line.
  - There is no trace-comparison screen for two runs; `CompareScreen` charts NAV and cash, and `RunDetail`'s replay diffs frames within one run.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the sleep dialog with 'critical'/'none' interrupt exists (`day-clock.tsx:123-248`) and the HUD shows a four-phase strip (`farm-summary.tsx:33-48`); the CalendarView tick/deadline roll-up was not confirmed.
