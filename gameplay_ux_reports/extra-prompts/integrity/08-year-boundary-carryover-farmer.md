# Year-boundary carryover - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine carries paused TTL, overdue bumps, machine holds and resume windows across day 365 on absolute run days, and the desk shows a carry-over table, but no countdown states its own basis, cap or auto-cancel day, and the lifecycle diff is absent.

## What the prompt asks for

- Every countdown names whether it runs on absolute run days or the resetting crop-year day.
- A paused order keeps using its TTL across the boundary.
- An overdue order's priority bump stops at its cap and never exceeds it after day 365.
- A machine hold survives the boundary.
- Calendar-keyed records keep aging at Night.
- A field-by-field diff of persisted work-order and lifecycle state before and after.
- A day counter with both labels, a carry-over card, a machine card, a finance lifecycle card.
- Pause and hold previews showing remaining TTL, the cap that applies and the auto-cancel day.
- A boundary receipt ("TTL 18 of 30, hold 9 of 14, bump capped at 3") and a per-field diff verdict.
- A bounded sleep span with a preview of the day after the step.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day counter with absolute day and crop-year day | partial | partial | no | `farm-summary.tsx:221` reads "Day N · Year Y+1"; `contract-book.tsx:27-28` uses `Y{yearIndex} day N`, a different convention |
| Per-countdown basis label | partial | no | no | `integrity-desk.tsx:721-726` prints one desk-level basis, not one per row |
| Paused TTL across the boundary | partial | no | no | `work-orders-desk.tsx:384-455` shows a TTL bar and "auto-cancels in Xd"; `carry-over.ts:376-400` ages on absolute days |
| Bump cap never exceeded | partial | no | no | `work-orders-desk.tsx:410-415` shows `bumps x/cap` only when bumps > 0; no `capped` word or excess |
| Machine hold survives | partial | no | no | `work-orders-desk.tsx:445-450` says "machine held for Xd more"; no machine card names the crew or release day |
| Lifecycle aging card | no | no | no | `CarryoverObservation.lifecycleAges` is declared (`observe.ts:3648-3655`) but never filled (`3762-3800`) |
| Boundary diff before/after | no | no | no | no component compares persisted state across the boundary |
| Pause/hold preview with TTL, cap, auto-cancel | no | no | no | pause and resume are registry tools (`scheduler.ts:454`, `1311`); the dialog preview is generic |
| Bounded sleep with next-day preview | partial | partial | no | `day-clock.tsx:57-77` clamps 1-30 days and shows a wake day; it does not preview both day bases |
| Empty state | partial | no | no | the carry-over card says "No paused or overdue work orders at this clock" (`integrity-desk.tsx:728-731`) |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- The day stamp mixes conventions: `Day N · Year Y+1` (`farm-summary.tsx:221`) versus `Y{yearIndex} day N` (`contract-book.tsx:27-28`); neither shows the absolute run day and the crop-year day side by side.
- The carry-over card prints one basis line for the whole desk (`integrity-desk.tsx:721-726`) instead of a basis chip on each countdown, so a crop-year-keyed value would look identical to a carried one.
- The card's bump column reads `x / cap` (`integrity-desk.tsx:788-790`) with no `capped` state and no excess; the cap-reached moment is invisible.
- `autoCancelDays` is published (`observe.ts:3785`) but the desk table does not show the auto-cancel day, and no pause preview states it.
- Machine holds appear only as a sentence in the paused rail; no machine card names the machine, crew, days held and release day.
- Lifecycle ages are declared in the observation type but not produced, and no finance lifecycle card exists.
- There is no boundary diff, no cross-boundary probe, no export and no before/after receipt.
- The sleep dialog previews "wake on day N" in one basis only (`day-clock.tsx:218-220`); a sleep that crosses the crop-year boundary does not warn that crop-year-keyed countdowns will reset.
- The emergency-credit card derives its due day as `day + periodDays` and subtracts 365 once (`finance-desk.tsx:450-451`), dropping the year index; the shown day cannot tell crop year 1 from crop year 2, and a multi-boundary span wraps wrong.

## Proposed UX

- **Day counter**: "Day 363 - crop year 1, day 363", then after the boundary "Day 366 - crop year 2, day 1". Both labels are always written; the absolute day never resets.
- **Carry-over card** with one row per countdown: what it is, used of total, remaining, a basis chip (`run days` / `crop-year days`), the cap and the auto-cancel or release day.
- **Pause preview**: "Pausing uses 0 of 30 days. Auto-cancel on day 393." **Hold preview**: "Machine M-7 held for 14 days, releases day 379."
- **Boundary diff**: field, before, after, expected, and a verdict of `carried`, `reset` or `capped`; a reset is a finding, not a neutral note.
- **Machine hold card** on the machine detail: machine, crew, days held, release day and what the crew cannot do while held.
- **Lifecycle card**: record, age, basis (calendar day or crop year) and next payment; "unavailable" when the age is not published.
- **Sleep dialog**: bounded whole days, the day after the step in both bases, and a warning when a crop-year-keyed countdown will reset inside the span.
- **Export boundary diff** and keep the per-field verdict in the journal.
- Primary flow: notice the day counter -> pause an order -> cross the boundary -> read the receipt -> hold a machine -> inspect the bump cap -> open the lifecycle card -> export the diff.

## Data and server needs

- `CalendarView` (`protocol.ts:3207-3215`) needs the absolute run day and the crop-year day; `absoluteRunDay` already exists (`core/calendar.ts:94-101`).
- Each carry-over row needs its own `basis`, plus `bumpCap`, `bumpCapped`, `bumpExcess`, `autoCancelDay` and `releaseDay`; the constants are published in `carry-over.ts:93`, `96`, `123`.
- `CarryoverObservation.lifecycleAges` must be populated (`observe.ts:3648-3655`), or the desk must say it is unavailable.
- A boundary-diff route over persisted snapshots before and after day 365, and an export route.
- A sleep preview helper that converts the wake day into both bases and flags a crop-year reset; the arithmetic is `absoluteRunDay`, not a UI guess.

## Accessibility

- Day numbers are tabular; "day 365" and "crop year 2, day 1" are both spelled out, never only one.
- Countdowns show used and remaining as text; the bar is decorative.
- Carried, reset and capped are icon + word, never colour alone.
- Reduced motion: the boundary roll is instant; sound is opt-in.
- Plain words - "days left", "held" - before "TTL" and "carry-over".
- Keyboard: the day counter and each card share one Tab order; the diff table uses arrows and Enter to expand a field; Escape returns to the card.
- 360 px: the day counter stacks both labels and the diff table becomes labelled rows with no horizontal overflow; Sleep and Pause are 44 px targets.
- Each countdown's accessible name reads "18 of 30 days used, crop-year basis" and matches the visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop year is 365 days and that some records age by calendar.
- **Likely misconception:** everything resets at year end. The day counter shows both bases and each card labels its own.
- **First success:** a paused order crossing day 365 with its TTL intact.
- **Teaching order:** day counter -> pause -> cross the boundary -> hold -> bump cap -> lifecycle.
- **Safe practice:** the cross-boundary probe runs on a practice season.

## Usability risks

- **A crop-year reset mistaken for TTL expiry** - prevention: the basis label on every countdown; recovery: the boundary diff.
- **The bump cap exceeded silently** - prevention: the cap is always shown with a `capped` word; recovery: the overdue finding.
- **A machine hold lost** - prevention: the hold card persists across the boundary; recovery: re-hold from the card.
- **A countdown that looks continuous but is keyed to the resetting day** - prevention: the resume row shows the exact day value used; recovery: report the basis.
- **A missing lifecycle age read as zero** - prevention: "unavailable" is its own state; recovery: open the record's basis.
- **A disabled Resume with an invisible reason** - prevention: an auto-cancelled order says "restore from the diff" on the control; recovery: restore and re-pause.
- **The bar read as the count** - prevention: used and remaining are always text; recovery: the diff shows both values.
- **Mobile overflow in the boundary diff** - prevention: the diff stacks field / before / after / verdict at 360 px.

## Emotional experience and pacing

- **Before:** wary - year ends are where quiet resets happen.
- **During:** attentive comparison of before and after.
- **After:** reassured when every count carries, and specifically concerned when one does not.
- **Peak and ending:** the peak is crossing day 365 with counts intact; the ending is a clean boundary diff.

## Juice and feedback moments

- **Crossing day 365** (level 2): the day counter rolls with a single boundary tick; reduced motion: instant swap; sound: one soft chime, opt-in.
- **Paused TTL continues** (level 1): the used bar keeps its fill; reduced motion: same; sound: none.
- **Cap reached** (level 2): the bump stops with a `capped` label; reduced motion: static; sound: none.

## Open questions

- Should the year boundary be a celebration or a quiet checkpoint?
- Should TTL be visible on every order card, or only when paused?
- Which lifecycle records matter enough for a student to track?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every countdown states its cap and its day basis.
- [ ] A paused order's TTL continues across day 365.
- [ ] The overdue bump never exceeds its cap after the boundary.
- [ ] A machine hold survives the boundary.
- [ ] A reset at the boundary is shown as a finding, not as normal expiry.
- [ ] No raw order id, scheduler key or JSON appears on the carry-over card; each countdown states used and remaining in words.
- [ ] The day counter shows the absolute day and the crop-year day together, before and after the boundary.
- [ ] The pause preview shows TTL remaining, the cap and the auto-cancel day before commitment, and the boundary receipt repeats them after.
- [ ] An exceeded cap shows both values, and an unavailable age says "unavailable", never zero.
- [ ] A test names the carryover rule: a paused TTL, a hold and a capped bump are unchanged across day 365.

## Core dependencies (out of scope)

- Scheduler carry-over, calendar day helpers and Night lifecycle aging are engine authority; the UI displays their counters and the day value each decision used.
- The TTL, bump cap and hold limits are engine constants; the UI shows them but never invents its own.
- If a record's age is not published, the lifecycle card keeps an honest unavailable state.
