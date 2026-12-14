# Solo do-it-yourself farmer (no employees) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/04-solo-diy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the underlying solo loop works (a day advances, chores run on rounds, plans stage calls, and the engine already computes owner hours, fatigue, stress and sleep debt), but no Day desk, owner card, no-hire rule, resume drawer, rest planner or solo year ledger is surfaced in the dashboard.

## What the prompt asks for

- See your day before it starts: hours available, fatigue band, rest debt, the payable wall and every order that wants you in one card, with no crew view.
- Spend hours like money: choose which job gets the good hours and see what slips if you decline.
- Finish what you start: orders that survive a rest day, resume on named conditions, or cancel with an honest sunk cost.
- Keep the body in the business: rest before a mistake, and feel the difference between tired and unsafe.
- Sell something: follow one lot from field to sale to cash without a hired hand.
- Close the year honestly: a solo ledger separating "the farm supported itself" from "it survived because I worked fourteen-hour days".
- A Day desk on the farmstead map with an owner card, work-order stack, payable strip, resume drawer, rest planner and year ledger.
- Suggestion cards that respect the no-hire rule; journal and inbox lines for every pause and settlement.
- A visible Solo badge; hiring stays off unless the player changes a setting.
- Full keyboard path, icon-plus-word fatigue, "3 h 30 m" hours, a text week summary, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day desk with owner card (hours, fatigue, rest debt, payable wall, queue) | no | no | no | No Day desk exists; `TurnContext` (`protocol.ts:1195-1237`) carries `roundBudget` but no owner slice; the engine readout exists at `labor-system.ts:129-159` and is observed at `observe.ts:2825-2837` |
| No crew view; owner panel replaces the crew panel | no | no | no | `workforce-panel.tsx:36-146` always renders the Crew card with hire/manage/train/fire shortcuts (`:12-17,130-142`) |
| Spend hours like money; see what slips | partial | partial | no | Round budget and action availability gate work (`protocol.ts:1233-1237`); no hours-per-job or slip projection in the game UI |
| Start or activate a work order for yourself | partial | yes | partial | `PlayScreen.tsx:561` lists work orders in Manual; the Guided Farm has no work-order stack; the machine dossier reads them (`machine-dossier.ts:548`) |
| Resume on named conditions, cancel with sunk cost | no | no | no | No resume drawer or condition editor anywhere in the dashboard |
| Rest and fatigue bands | no | no | no | Engine wellbeing (`wellbeing-system.ts:12-145`) and the glossary entry (`glossary.ts:388`) exist; nothing renders fatigue, stress or sleep debt for the owner |
| Advance one day | yes | yes | partial | `GameScreen.tsx:805-820` Finish phase / Next day buttons |
| Sell a lot end to end | yes | yes | partial | `grain-sale-wizard.tsx:13-173`, market desk, `sell` actions (`action-catalog.ts:446`) |
| Close the year with a solo ledger | partial | partial | no | `season-recap.ts:139-163` shows cash, debt, NAV and estimated assets; no owner hours or days rested |
| Buy or lease a machine with install hours | partial | partial | no | Equipment desk and `buy-machine` (`action-catalog.ts:411-418`); no install-hour preview |
| Automation assets with a manual fallback | partial | partial | no | Equipment desk machine records and actions; no explicit "manual alternative" label per asset |
| Suggestions that respect no-hire | partial | n/a | n/a | `suggestions.ts` has no hire nudge (good), but its only rest suggestion is `crew-rest` for a fatigued hired worker (`:276-289`), never the owner |
| Solo badge and no-hire default | no | no | no | No "solo" string in the Astro source; the shop still offers hiring (`shop-dialog.tsx:134-150`) |
| AI owner-day view (calls, hours, paused orders, rejected codes) | no | no | no | `AIScreen.tsx:806-825` streams raw log lines; `decision-trace-panel.tsx` groups by tool only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The owner projection stops at the observation boundary: `observe.ts:2825-2837` publishes `ownerHoursUsed`, `ownerHoursBudget`, fatigue, stress and sleep debt, but `buildDesks` (`observation.ts:610-650`) never puts `owner` on `TurnContext` and `protocol.ts:1195-1237` has no field for it.
- `workforce-panel.tsx:130-142` offers hire, manage, train and fire in every run; there is no run modifier the UI reads, even though `labour-management.ts:164-168` already distinguishes a run with external labour disabled.
- Work orders are visible only in Manual (`PlayScreen.tsx:561`) and in machine dossiers (`machine-dossier.ts:548`); a Guided Farm solo player cannot see the queue that is binding their hours.
- No surface shows hours per job, `projectedHoursAfterBinding` (`labor-system.ts:139`) or which queued job would slip - the exact decision the prompt calls "spend hours like money".
- No pause/resume surface: scheduler carry-over and auto-resume exist as engine authority, but the player sees only the resulting state.
- No rest planner; day advance is an immediate button, with no "what waits if I rest" preview.
- The payable strip is missing; deadlines live in the journal (`journal-panel.tsx:127`) and the Finance desk, not beside the day.
- `season-recap.ts` never reports owner hours worked or days rested, so the "supported itself vs survived on fourteen-hour days" distinction cannot be made.
- No Solo badge or owner panel means the mode reads identically to a crewed run - a direct violation of the mode-clarity heuristic.

## Proposed UX

- **Day desk:** the first stop on the farmstead map, with an owner header - "6 h 30 m of 10 h used · Tired (fatigue 62) · Rest due in 2 days · Next bill $4,200 in 5 d" - and a Solo badge. It replaces the Crew card for solo runs.
- **Work-order stack:** one row per order with entity, operation, hours needed, a fit chip ("fits today", "finishes tomorrow", "won't fit this week"), machine readiness and a Start button that is disabled with a reason when hours are short.
- **Solo-fit preview:** a dialog comparing the order's hours with what is left, the fatigue carried into tomorrow, the cost, and the jobs that would slip; every future-day figure marked estimate.
- **Resume drawer:** paused orders with the reason, the conditions they wait on, and one-click "set conditions", "activate" or "cancel - $X sunk".
- **Rest planner:** a seven-day strip where rest days are marked and the fatigue forecast is written as text ("5 work days, 2 rest days, fatigue low by Friday").
- **Payable strip:** the next three bills with dates and cash runway in days, each opening the Finance ledger.
- **Year ledger:** revenue by enterprise, costs, owner hours, days rested and final NAV; the Solo badge in the header.
- **No-hire affordance:** a one-line dismissible note explaining that hiring is off in this run and where to change it - never a hire button beside it.
- **Empty state:** "Nothing queued. You are the crew - pick a job from a field, animal or machine card, or rest and advance the day."

## Data and server needs

- Add a typed `OwnerDayView` to `DeskViews`: `ownerHoursUsed`, `ownerHoursBudget`, `ownerHoursCap`, `ownerOvertimeHours`, `projectedHoursAfterBinding` and `remainingSustainableHours` from `OwnerHoursStatus` (`labor-system.ts:130-140`), plus fatigue, stress, sleepDebt and band from `ownerStatusPayload` (`wellbeing-system.ts:389-426`).
- Expose the run's external-labour flag (the same read as `labour-management.ts:164-168`) so the UI can show the Solo badge and suppress hiring honestly.
- Project work orders into `TurnContext` with status, paused reason, resume conditions, hours, operator, machine and expected completion day; the observation already carries a gate view (`observe-views.ts:1627-1666`).
- Reuse `deadlines` (`protocol.ts:1202-1203`) and `finance` (`:1219`) for the payable strip - no new engine data.
- Add owner hours worked and days rested to the session recap input (`season-recap.ts:42-51`) from engine session stats.
- No new engine math: hours, fatigue and carry-over are engine authority; this is projection plus presentation.

## Accessibility

- Keyboard path: Day desk -> order -> preview -> confirm, with focus trapped in the dialog and restored to the order card.
- Fatigue, rest debt and payable pressure carry an icon and words, never colour alone.
- Hours read as "3 h 30 m" with tabular figures; money always carries a currency unit.
- The week strip has a text summary, and every forecast is labelled estimate.
- Reduced motion turns off the day-advance sweep; the journal appears immediately.
- 8th-grade copy; "payable wall", "sunk cost" and "rest debt" explained on first use - only Fatigue exists in the glossary today (`glossary.ts:388`).

## Player mental model and learnability

- **Prerequisites:** the student knows a day has limited hours and that a person gets tired; work takes time.
- **Likely misconception:** solo only means fewer workers, so the same plan just runs slower. In fact your hours gate every job, and a plan that ignores fatigue produces mistakes and missed windows.
- **First success:** finishing a full day of field work alone and seeing the field change and the hours bar empty.
- **Teaching order:** read your day, one short job, advance the day, rest and resume, split a multi-day order, then sell.
- **Safe practice:** practice mode with the starter field; the first order is short, and cancelling a queued order before activation refunds its unspent inputs.

## Usability risks

- **Owner hours are treated as a soft suggestion** - prevention: Start is disabled with "needs 4 h, you have 2" instead of letting the order stall; recovery: the preview offers "start tomorrow" or "split".
- **A paused order reads as a bug** - prevention: the card names the reason, conditions and resume tool; recovery: one click opens the resume drawer.
- **The payable wall is read as a monthly budget** - prevention: label it "bills due" with dates and cash runway; recovery: the ledger lists each obligation.
- **Trust risk - an hours estimate is mistaken for a measurement** - prevention: "estimated" tags on future-day hours, settled hours after the day; recovery: the journal records actual hours per order.
- **The no-hire rule feels like a missing feature** - prevention: a dismissible explained note plus the Solo badge; recovery: a setting link, never a silent absence.

## Emotional experience and pacing

- **Before:** quiet resolve - today is yours to plan and nobody else will do it.
- **During:** a rhythm of work and triage, with a real cost when you push past tired.
- **After:** tired satisfaction when the list is done, and honesty when it is not.
- **Peak and ending:** the peak is the first harvest you bring in alone; the ending is the year ledger - put hours worked beside profit and let the player decide what that means. Remove guilt about resting and any pressure to hire.

## Juice and feedback moments

- **Order completes** (level 2): the order card folds into a journal line and the field tile updates; reduced motion: tile and line appear at once; sound: one soft tool thud, opt-in.
- **Day closes** (level 1): the hours bar settles and the fatigue band moves one step with a text reason; reduced motion: final values only; sound: none.
- **Year ledger** (level 3, milestone): revenue and hours count to their final values, then NAV settles; reduced motion: final table; sound: a quiet page turn, opt-in.
- **Rest day** (level 1): the rest chip fills and tomorrow's fatigue forecast drops; reduced motion: static chip; sound: none.

## Open questions

- Is one owner enough at peak season, or does the game need a designed "you cannot do everything" moment before the player feels it?
- Should fatigue be a hard gate or a soft risk with a mistake penalty - and does the answer differ for students?
- Does the no-hire rule need a visible run modifier, or is the Solo badge enough?
- Do contractors count as hiring for the no-hire rule? The Contractor desk sells custom crew capacity today.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Owner hours, fatigue and rest debt are visible before the player commits to a job.
- [ ] A solo run never presents hiring as a required step; any crew hint is explained and dismissible.
- [ ] A paused order shows its reason, its conditions and a one-click resume path.
- [ ] A cancelled order shows its sunk cost in plain language.
- [ ] Advancing a day never silently skips queued work; skipped work is listed with a reason.
- [ ] The year ledger separates cash profit from owner hours worked.
- [ ] Any hours figure the engine does not publish shows "unavailable", never a guess.

## Core dependencies (out of scope)

- The four-phase clock, day advance and horizon locks are engine rules; the UI shows phase and days remaining.
- Owner work-hour bands, fatigue accrual and rest recovery are engine rules; the UI displays the resulting status.
- Scheduler capacity, work-order binding, carry-over and auto-resume decisions are engine authority; the UI explains them and never recomputes them.
- Night settlement, the ledger and NAV are engine authority; the UI shows posted values.
- Whether a no-hire year is profitable is an economic question the UI reports honestly; it never promises a margin.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - The owner projection stops at the observation boundary: `observe.ts:2825-2837` publishes `ownerHoursUsed`, `ownerHoursBudget`, fatigue, stress and sleep debt, but `buildDesks` (`observation.ts:610-650`) never puts `owner` on `TurnContext` and `protocol.ts:1195-1237` has no field for it.
  - `workforce-panel.tsx:130-142` offers hire, manage, train and fire in every run; there is no run modifier the UI reads, even though `labour-management.ts:164-168` already distinguishes a run with external labour disabled.
  - Work orders are visible only in Manual (`PlayScreen.tsx:561`) and in machine dossiers (`machine-dossier.ts:548`); a Guided Farm solo player cannot see the queue that is binding their hours.
  - No surface shows hours per job, `projectedHoursAfterBinding` (`labor-system.ts:139`) or which queued job would slip - the exact decision the prompt calls "spend hours like money".
  - No pause/resume surface: scheduler carry-over and auto-resume exist as engine authority, but the player sees only the resulting state.
  - No rest planner; day advance is an immediate button, with no "what waits if I rest" preview.
  - The payable strip is missing; deadlines live in the journal (`journal-panel.tsx:127`) and the Finance desk, not beside the day.
  - `season-recap.ts` never reports owner hours worked or days rested, so the "supported itself vs survived on fourteen-hour days" distinction cannot be made.
  - No Solo badge or owner panel means the mode reads identically to a crewed run - a direct violation of the mode-clarity heuristic.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
