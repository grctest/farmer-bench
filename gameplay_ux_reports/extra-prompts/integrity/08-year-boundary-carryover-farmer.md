# Year-boundary carryover - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/08-year-boundary-carryover-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes year-safe paused TTL, machine hold, bump caps and lifecycle sweeps (`carry-over.ts:376-395`, `financial-lifecycle.ts:55-64`) and ships them as `carryover` (`observe.ts:3055-3078`), and the Finance desk renders a generic "Year boundary" panel from it (`finance-desk.tsx:808-910`), but no surface labels a countdown's day basis, shows the cap as "capped", or shows the day value a resume decision used.

## What the prompt asks for

- Every countdown labelled with its basis: absolute run days versus the resetting crop-year day.
- A paused order's TTL continuing across day 365.
- An overdue order's priority bump stopping at its cap, never exceeding it after the boundary.
- A machine hold surviving the year boundary.
- Calendar-keyed lifecycle records continuing to age at Night.
- A field-by-field diff of persisted work-order and lifecycle state before and after the boundary.
- A day counter showing both "Day 363" and "crop year 1, day 363".
- Resume decisions showing the day value they used.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day counter with both labels | partial | no | no | `FarmSummary` shows "Day X · Year Y" (`farm-summary.tsx:57`); `SeasonJourney` shows Y{year+1} month/day-of-month (`season-journey.tsx:35-38`); no crop-year day or absolute run day |
| Paused TTL card | partial | no | no | `pausedDays` rows are flattened into the Year boundary panel (`finance-desk.tsx:808-910`, `carryover-plan.ts:166-172`); no used/remaining pair, no auto-cancel day |
| Overdue bump cap | partial | no | no | `overdueBumps` and `bumpCap` are published (`observe.ts:3146-3155`) but render as two unrelated key/value rows; no "capped" state |
| Machine hold card | partial | no | no | `machineHoldRemainingDays` is published (`observe.ts:3149-3152`); it is one flattened row, with no machine, crew or release day |
| Lifecycle aging card | no | no | no | `lifecycleAges` is declared on `CarryoverObservation` (`observe.ts:3069-3077`) but never populated by `carryoverObservation` (`:3130-3165`) |
| Basis label per countdown | no | no | no | No row says absolute or crop-year; keys are just path labels (`carryover-plan.ts:112-123`) |
| Boundary diff and export | partial | no | no | "Opening change" compares cash/debt/NAV only (`finance-desk.tsx:259-272`, `:848-910`); no work-order or lifecycle diff, no verdict, no export |
| Resume decision day value | no | no | no | The resume tools exist (`scheduler.ts:1161`, `:1297`) but no surface shows the day used |
| Pause and hold controls | no | no | no | The tools exist (`scheduler.ts:440`, `:1297`) but no pause/hold verb is in `action-catalog.ts` |
| Honest "unavailable" age | no | no | no | A missing lifecycle age is simply absent from the flattened record (`carryover-plan.ts:90-97`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The Year boundary panel is a generic recursive dump: `carryoverRows` flattens the record into at most 40 path-labelled rows (`carryover-plan.ts:34`, `:161-172`) and groups them only as money/count/state/other (`:174-186`). An order's TTL, hold and bump become separate lines with no shared card.
- `carryoverObservation` returns `yearIndex`, `day` and the per-order numbers (`observe.ts:3160-3165`) but never fills `lifecycleAges`, so the interface promises a lifecycle view the projection cannot show (`:3069-3077`).
- The basis is invisible even though the engine is explicit: `pausedDays` computes with `absoluteRunDay` across years (`carry-over.ts:376-395`) and `overdueDays` likewise (`:557`); the UI never says so.
- Caps are published constants - `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_BUMP_CAP = 7`, `OVERDUE_AUTO_CANCEL_DAYS = 21` (`carry-over.ts:93-123`) - but the panel shows the numbers without the comparison that would make "capped" meaningful.
- The day counter is split: `FarmSummary` shows absolute day and year (`farm-summary.tsx:57`), `SeasonJourney` shows calendar month/day (`season-journey.tsx:35-38`), and the HUD shows `day` and `phase` from the session (`GameScreen.tsx:761`). No single place pairs "Day 363" with "crop year 1, day 363".
- Work orders reach the player only as generic records and bound orders in the equipment desk; there is no Work Orders desk, no pause/hold button and no resume-decision card.
- The "Opening change" table compares `desks.finance` closing values to live finance values (`finance-desk.tsx:259-272`) - it is a money delta, not a boundary diff of work-order or lifecycle state.
- No verdict field (carried / reset / capped) exists in the projection, and no export exists.
- Trust trap: a flattened row like "Paused days: 18" cannot be told apart from a crop-year-keyed count that silently reset.

## Proposed UX

- **Day counter** in the HUD: "Day 363 · crop year 1, day 363", and after the boundary "Day 366 · crop year 2, day 1", both labels always visible with the basis in small text.
- **Carry-over card** on the Finance desk (replacing the raw dump above it, not adding a second panel): one section per order with days used of the TTL, days remaining, the auto-cancel day, the bump level and cap ("3 of 7 - capped" when it stops) and the machine hold ("9 of 14 days"), each labelled "absolute days" or "crop-year day".
- **Machine hold card**: machine, crew, days held and release day, plus what the crew cannot do while held.
- **Lifecycle card**: record, age, basis (calendar day or crop year) and next payment; a record without a published age reads "unavailable".
- **Resume decision card**: "Resumed using day 366 (absolute), not crop-year day 1", with the order's own resume conditions.
- **Boundary diff view**: field, before, after, expected, and a verdict of carried, reset or capped. A reset is a finding row, not a neutral one.
- **Primary flow:** read the day counter → pause an order (from the order record's action) → sleep across day 365 → read the carry-over card → resume and see the day value → export the diff.
- **Empty state**: "Nothing is pending across the boundary yet. Pause an order to watch it carry."

## Data and server needs

- Type `desks.carryover` as `CarryoverObservation` instead of `unknown` (`protocol.ts:954`) so the UI can render it safely; it is already bounded into the desk (`observation.ts:615-637`).
- Add the day basis to each countdown: `{ basis: 'absolute' | 'crop_year', capDays, usedDays }`. The observation has the numbers but no explicit basis field (`observe.ts:3055-3078`).
- Populate `lifecycleAges` in `carryoverObservation` from the Night sweep results (`financial-lifecycle.ts:55-64`, `:406`) or remove the field from the interface.
- A `BoundaryDiffView` needs persisted before/after snapshots around the rollover; the store keeps phase snapshots (`run-store.ts:97-102`), so a diff route is feasible.
- The resume decision needs the exact day value used; it is computed inside `pausedDays`/`absoluteRunDay` (`carry-over.ts:376-395`) but not published as a decision record.
- `SessionView` already exposes `day` and `yearIndex` (`protocol.ts:596-597`, `:620`); the crop-year day should come from the engine calendar helper, not be re-derived in the UI.
- `redactSeeds` (`observation.ts:72-90`) leaves these counters intact.

## Accessibility

- Day numbers use tabular figures; "day 365" and "crop year 2, day 1" are both spelled out, never only one.
- Countdowns show used and remaining as text, not just a bar; the bar is decorative and `aria-hidden`.
- Carried, reset and capped are icon + word, never colour alone.
- The carry-over table is keyboard navigable; Enter opens an order detail and Escape returns.
- Reduced motion: the boundary roll is an instant swap, no rolling digits.
- Sound is opt-in; the boundary tick never carries meaning by itself.
- "Capped" and "reset" findings are announced in an `aria-live` region when the boundary crosses, not only by a colour change.
- The machine-hold card names the crew in text, and the day basis is spelled out inside each countdown's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop year is 365 days and that some records age by calendar.
- **Likely misconception:** everything resets at year end. The day counter shows both bases and each card labels its own.
- **First success:** a paused order crossing day 365 with its TTL intact.
- **Teaching order:** day counter → pause → cross the boundary → hold → bump cap → lifecycle.
- **Safe practice:** the cross-boundary probe runs on a practice run (`PlayScreen.tsx:400-403`), and the diff is read-only.

## Usability risks

- **A crop-year reset is mistaken for TTL expiry** - prevention: the basis label on every countdown; recovery: the boundary diff.
- **The bump cap is exceeded silently** - prevention: the cap is always shown beside the current bump; recovery: the overdue card finding.
- **A machine hold is lost** - prevention: the hold card persists across the boundary; recovery: re-hold from the card.
- **Trust risk: a countdown that looks continuous but is keyed to the resetting day** - prevention: the resume row shows the exact day value used; recovery: report the basis.

## Emotional experience and pacing

- **Before:** wary - year ends are where quiet resets happen.
- **During:** attentive comparison of before and after.
- **After:** reassured when every count carries, and specifically concerned when one does not.
- **Peak and ending:** the peak is crossing day 365 with counts intact; the ending is a clean boundary diff. Remove the silent dread of an invisible reset.

## Juice and feedback moments

- **Crossing day 365** (level 2): the day counter rolls with a single boundary tick; reduced motion: instant swap; sound: one soft chime, opt-in.
- **Paused TTL continues** (level 1): the used bar keeps its fill and the number does not jump; reduced motion: same; sound: none.
- **Cap reached** (level 2): the bump stops with a "capped" label; reduced motion: static; sound: none.

## Open questions

- Should the year boundary be a celebration or a quiet checkpoint?
- Should TTL be visible on every order card, or only when paused?
- Which lifecycle records matter enough for a student to track?
- Is the crop-year day in the HUD useful, or does it belong only in the carry-over card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every countdown states its cap and its day basis.
- [ ] A paused order's TTL continues across day 365.
- [ ] The overdue bump never exceeds its cap after the boundary.
- [ ] A machine hold survives the boundary.
- [ ] A reset at the boundary is shown as a finding, not as normal expiry.

## Core dependencies (out of scope)

- Scheduler carry-over, calendar day helpers and Night lifecycle aging are engine authority (`scheduler/carry-over.ts`, `financial-lifecycle.ts`); the UI displays their counters and the day value each decision used.
- The TTL, bump cap and hold limits are engine constants; the UI shows them but never invents its own.
- If a record's age is not published, the lifecycle card keeps an honest unavailable state.
- A persisted boundary diff needs snapshot access around the rollover, which the dashboard does not have as a diff route today.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The Year boundary panel is a generic recursive dump: `carryoverRows` flattens the record into at most 40 path-labelled rows (`carryover-plan.ts:34`, `:161-172`) and groups them only as money/count/state/other (`:174-186`). An order's TTL, hold and bump become separate lines with no shared card.
  - `carryoverObservation` returns `yearIndex`, `day` and the per-order numbers (`observe.ts:3160-3165`) but never fills `lifecycleAges`, so the interface promises a lifecycle view the projection cannot show (`:3069-3077`).
  - The basis is invisible even though the engine is explicit: `pausedDays` computes with `absoluteRunDay` across years (`carry-over.ts:376-395`) and `overdueDays` likewise (`:557`); the UI never says so.
  - Caps are published constants - `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`, `OVERDUE_BUMP_CAP = 7`, `OVERDUE_AUTO_CANCEL_DAYS = 21` (`carry-over.ts:93-123`) - but the panel shows the numbers without the comparison that would make "capped" meaningful.
  - The day counter is split: `FarmSummary` shows absolute day and year (`farm-summary.tsx:57`), `SeasonJourney` shows calendar month/day (`season-journey.tsx:35-38`), and the HUD shows `day` and `phase` from the session (`GameScreen.tsx:761`). No single place pairs "Day 363" with "crop year 1, day 363".
  - Work orders reach the player only as generic records and bound orders in the equipment desk; there is no Work Orders desk, no pause/hold button and no resume-decision card.
  - The "Opening change" table compares `desks.finance` closing values to live finance values (`finance-desk.tsx:259-272`) - it is a money delta, not a boundary diff of work-order or lifecycle state.
  - No verdict field (carried / reset / capped) exists in the projection, and no export exists.
  - Trust trap: a flattened row like "Paused days: 18" cannot be told apart from a crop-year-keyed count that silently reset.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
