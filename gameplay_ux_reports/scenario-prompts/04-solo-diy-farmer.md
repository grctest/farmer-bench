# Solo do-it-yourself farmer (no employees) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/04-solo-diy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - owner hours, a sustainable-versus-hard budget, a fatigue band and an unpaid-owner payroll row are real, and paused orders already carry a resume window and auto-cancel clock, but there is no Day desk, no rest planner, no resume-condition drawer, no Solo badge or no-hire rule, and the season recap never puts hours worked beside profit.

## What the prompt asks for

- See your day before it starts: hours available, fatigue band, rest debt, the payable wall and every order that wants you - in one card, with no crew view.
- Spend hours like money: pick which job gets the good hours and see what slips if you say no.
- Finish what you start: orders that survive a rest day, resume on named conditions, or cancel with an honest sunk cost.
- Rest before a mistake, not after, and feel the difference between tired and unsafe.
- Sell one lot from field to cash without a hired hand.
- Close the year with a solo ledger that separates "the farm supported itself" from "the farm survived on fourteen-hour days".
- A Day desk with an owner card, work-order stack, payable strip, resume drawer, rest planner and year ledger.
- A solo-fit preview naming hours, fatigue after, cost, completion day and the jobs that slip.
- A receipt after starting, resuming or cancelling an order.
- Never nag: any crew hint is explained and dismissible; hiring stays off by default.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One card with hours, fatigue, rest debt, payables, queue | partial | partial | no | `OwnerDayCard` shows hours used/cap, sustainable budget, fatigue band, day ring and owner-bound orders (`people-desk.tsx:708-795`); payables live on the Home cash strip, not beside it (`farm-desk.tsx:208-266`); no rest debt anywhere |
| Spend hours like money with slippage preview | partial | partial | no | Day ring with used fraction and a 10 h long-day tick (`crew-plan.ts:906-948`); the action dialog shows cost but never "what slips if you take this" (`action-dialog.tsx:86-185`) |
| Orders that survive a rest day / resume on conditions | partial | partial | no | Paused rail with paused days, overdue bumps, auto-cancel TTL and resume window (`work-orders-desk.tsx:12-57`, `384-456`); the needs-you rail links `activate_work_order` (`farm-desk.tsx:44-84`); no condition picker (weather, cash, day, field state) exists in `_astro` |
| Honest sunk cost on cancel | no | no | no | The paused rail shows auto-cancel but no sunk inputs or cost (`work-orders-desk.tsx:384-456`); the receipt is generic (`action-dialog.tsx:883-...`) |
| Rest planner and fatigue forecast | partial | partial | no | Fatigue bands Rested/Tired/Overloaded (`crew-plan.ts:897-904`); multi-day sleep with critical-alert interrupt (`day-clock.tsx:127-267`); no week strip and no forecast |
| Sell a lot without a hand | yes | yes | no | Grain sale wizard (`grain-sale-wizard.tsx:38-286`); market desk (`market-desk.tsx:577-...`); sale gate banner |
| Solo year ledger separating profit from hours | partial | partial | no | Season recap has money settled/estimated and decision categories (`season-recap.tsx:105-184`); no owner-hours or days-rested section in `season-recap.ts` |
| Owner panel instead of a crew panel | partial | partial | no | Owner row is unpaid in payroll (`crew-plan.ts:697-737`; `people-desk.tsx:1653-1656`) and on the worker card (`people-desk.tsx:330-337`); the Crew tab still renders the full workforce panel with hire actions (`GameScreen.tsx:1090-1130`) |
| No-hire rule with a Solo badge | no | no | no | `hire-worker` remains a first-class action with a hint (`hints.ts:26-27`); the only mode text is the autonomy label (`farm-summary.tsx:305`) |
| Queue visibility with paused reasons | yes | partial | no | Status groups, priority queue with fairness, paused rail (`work-orders-desk.tsx:226-456`); capacity board shows crew and machine slots (`152-218`) |
| Deal visible and in-dialog receipt | yes | yes | partial | Preview and receipt stages (`action-dialog.tsx:86-164`); plan preview (`plan-tray.tsx:98-123`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Day desk: the owner card lives inside the People desk (`people-desk.tsx:708-795`), which is an office dialog, not a day-planning surface on the farmstead map.
- No rest debt is projected: `workerReadiness` carries hours, budget, overtime and fatigue (`crew-plan.ts:950-1057`) but no recovery or debt field, and the UI invents nothing.
- No rest planner: `SleepDialog` sleeps phases or days (`day-clock.tsx:127-267`), but there is no week strip where rest days are marked with a fatigue forecast.
- No resume conditions: paused orders keep `windowOpen` and auto-cancel days (`work-orders-desk.tsx:12-57`), yet the student can only activate, not say "resume when dry" or "when cash is above X".
- No solo-fit preview: starting an order opens the generic form with cost and rounds left (`action-dialog.tsx:294-298`), but not hours needed versus left, fatigue after, completion day or slipped jobs.
- No Solo badge or no-hire rule: `hire-worker` is offered like any other action (`hints.ts:26-27`), and the Crew tab shows the full workforce panel (`GameScreen.tsx:1090-1130`).
- Payables are an estimate row on the Home cash strip (`farm-desk.tsx:229-262`), not a strip of the next three bills with dates beside the day's hours.
- The season recap has no owner-hours section, so the prompt's central comparison - cash profit beside hours worked - cannot be made (`season-recap.tsx:143-173`).
- Multi-day orders cannot be split across days from the UI; the queue shows progress percent only (`work-orders-desk.tsx:110-149`).
- The hours figures are not marked estimate-versus-settled; only the sustainable/hard badges distinguish budget from cap (`people-desk.tsx:742-746`).

## Proposed UX

- **Day desk:** a card on the farmstead map with the owner header - hours used/max, fatigue band as words plus a meter, rest debt in days, cash and days to the next payable.
- **Work-order stack:** urgency-sorted cards, each sized in hours with a chip "fits today / finishes tomorrow / won't fit this week", computed from hours left and the order's remaining estimate.
- **Solo-fit preview:** a dialog comparing order hours with hours left, fatigue carried into tomorrow, cash effect, expected completion day and the orders that slip; Start stays disabled until the student sees it.
- **Payable strip:** the next three bills with due dates and runway in days, clicking opens the ledger.
- **Resume drawer:** every paused order with its reason, the conditions it waits on, and one-click "set conditions" or "cancel"; cancelling states the sunk inputs in plain words.
- **Rest planner:** a week strip where rest days are marked, with the forecast as text ("5 work days, 2 rest days, fatigue low by Friday").
- **Year ledger:** revenue by enterprise, costs, owner hours worked, days rested and final NAV, with a Solo badge in the header and a dismissible "you could hire" note that explains the trade-off instead of pushing it.
- **Primary flow:** open the Day desk -> read hours and bills -> pick an order -> solo-fit preview -> Start -> receipt in the dialog -> advance the day -> tomorrow's fatigue and the ledger update.

## Data and server needs

- Publish owner rest debt, recovery per rest day and a fatigue forecast on the readiness projection (`protocol.ts:1731-1749` is the labour desk shape); the UI must not compute fatigue.
- Publish per-order remaining hours and the operator's hours left in `WorkOrderView` (`protocol.ts:4100-4130`) so the stack can size each card.
- Add resume-condition fields (condition kind, value, earliest resume day) to the carry-over projection (`work-orders-desk.tsx:12-57` reads it today).
- Return sunk cost in the cancel preview details (`PreviewResult.details`, `protocol.ts:4245-4258`).
- Add owner hours worked and days rested to the season recap projection (`season-recap.ts:1-80`).
- Add a run setting "no external labour" surfaced as a Solo badge; the engine already has `EXTERNAL_LABOR_DISABLED` (`language.ts:20`).

## Accessibility

- Keyboard path: Day desk -> order card -> preview -> confirm, with focus trapped in the dialog (`action-dialog.tsx:86-137`) and restored to the card.
- Fatigue, rest debt and payable pressure each carry an icon and words, never colour alone (`people-desk.tsx:339-345` is the badge pattern).
- Hours read as "3 h 30 m" with tabular figures; money always carries a currency unit (`crew-plan.ts:906-948` formats hours, `money` formats cash).
- The week strip has a text summary, and the day-advance animation is removed under reduced motion (`global.css:216-263`).
- 8th-grade copy; "payable wall", "sunk cost" and "rest debt" are explained on first use through the glossary.
- 360 px: the order stack is one column, the hours bar and payable strip wrap, and the week strip scrolls inside itself.

## Player mental model and learnability

- **Prerequisites:** a day has limited hours and a person gets tired; work takes time.
- **Likely misconception:** that running solo only means fewer workers, so the same plan just runs slower. In fact the player's hours gate every job, and a plan that ignores fatigue produces mistakes and missed windows.
- **First success:** finishing a full day of field work alone and seeing the field change and the hours bar empty.
- **Teaching order:** read your day, one short job, advance the day, rest and resume, split a multi-day order, then sell.
- **Safe practice:** practice mode with the starter field; the first order is short, and cancelling a queued order before activation refunds its unspent inputs.

## Usability risks

- **Owner hours are treated as a soft suggestion** - prevention: Start is disabled with "needs 4 h, you have 2" instead of letting the order stall; recovery: the preview offers "start tomorrow" or "split".
- **A paused order reads as a bug** - prevention: the card names the reason, conditions and resume tool; recovery: one click opens the resume drawer.
- **The payable wall is read as a monthly budget** - prevention: label it "bills due" with dates and runway (`farm-desk.tsx:229-262` already labels it estimate); recovery: the ledger lists each obligation.
- **An hours estimate is mistaken for a measurement** - prevention: "estimated" tags on future-day hours, settled hours after the day; recovery: the journal records actual hours per order.
- **A rest day silently drops a time-critical order** - prevention: the rest dialog lists the orders whose window closes before you return; recovery: resume or re-sequence from the drawer after resting.
- **The fatigue meter shows empty when the engine has no reading** - prevention: "not measured" instead of an empty bar; recovery: the journal's last fatigue entry explains the state.

## Emotional experience and pacing

- **Before:** quiet resolve - today is yours to plan and nobody else will do it.
- **During:** a rhythm of work and triage, with a real cost when you push past tired.
- **After:** tired satisfaction when the list is done, and honesty when it is not.
- **Peak and ending:** the peak is the first harvest you bring in alone; the ending is the year ledger - put hours worked beside profit and let the player decide what that means. Remove guilt about resting and any pressure to hire.

## Juice and feedback moments

- **Order completes** (level 2): the order card folds into a journal line and the field tile updates; reduced motion: tile and line appear at once; sound: one soft tool thud, opt-in.
- **Day closes** (level 1): the hours bar settles and the fatigue band moves one step with a text reason; reduced motion: final values only; sound: none.
- **Year ledger** (level 3, milestone): revenue and hours count to their final values, then NAV settles; reduced motion: final table; sound: a quiet page turn, opt-in.
- **Rest day** (level 1): the rest chip fills and tomorrow's fatigue forecast drops; reduced motion: static chip; sound: none. Levels follow `juice.ts:8-12`.

## Open questions

- Is one owner enough at peak season, or does the game need a designed "you cannot do everything" moment before the player feels it?
- Should fatigue be a hard gate or a soft risk with a mistake penalty - and does the answer differ for students?
- Does the no-hire rule need a visible run modifier, or is the Solo badge enough?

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
- [ ] No raw tool name, JSON or id appears on the Day desk; orders, fields and machines are pickers labelled by task, crop and condition.
- [ ] Every hours, cash and rest figure is bounded, unit-labelled and defaulted where safe; future-day hours are marked as estimates and actual hours appear afterward.
- [ ] The solo-fit preview shows the full deal - hours, fatigue after, cost, completion day, slipped jobs - before Start, and the action ends in an in-dialog receipt.
- [ ] With the preview open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.
- [ ] A test names the no-hire rule: a solo run never renders a hire button, and any crew hint is dismissible and explained.

## Core dependencies (out of scope)

- The four-phase clock, day advance and horizon locks are engine rules; the UI shows phase and days remaining (`day-clock.tsx:8-51`).
- Owner work-hour bands, fatigue accrual and rest recovery are engine rules; the UI displays the resulting status.
- Scheduler capacity, work-order binding, carry-over and auto-resume decisions are engine authority; the UI explains them and never recomputes them.
- Night settlement, the ledger and NAV are engine authority; the UI shows posted values.
- Whether a no-hire year is profitable is an economic question the UI reports honestly; it never promises a margin.
