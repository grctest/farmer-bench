# Solo do-it-yourself farmer (no employees) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/04-solo-diy-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing mode (partial at the tool level).** The current dashboard has no Solo badge, Day desk, owner card, fatigue/rest-debt meter or no-hire rule. Hiring is a normal, always-catalogued action (`src/_astro/src/game/action-catalog.ts:671-675`, `src/_astro/src/game/action-catalog.ts:755-759`), and the People desk is the only crew surface (`src/_astro/src/components/game/people-desk.tsx:53-61`). What exists are the generic pieces a solo flow would need: Work Orders publishes paused/overdue rows with a reason, a resume-window state and an auto-cancel countdown (`src/_astro/src/components/game/work-orders-desk.tsx:13-37`, `src/_astro/src/components/game/work-orders-desk.tsx:382-454`), the engine's "more owner hours than remain today" refusal has plain copy (`src/_astro/src/game/language.ts:168`), fatigue is a published worker/owner-adjacent band (`src/_astro/src/game/crew-plan.ts:903-906`, `src/_astro/src/game/worker-plan.ts:86-87`), and the handbook explains overtime and fatigue (`src/_astro/src/game/glossary.ts:567-571`, `src/_astro/src/game/glossary.ts:621`). Without a run-scoped no-hire switch, the defining fantasy — "the farm's shape is the shape of your days" — cannot be played.

## What the prompt asks for

- See the day before it starts: hours available, fatigue band, rest debt, payable wall and every queued order in one card, with no crew view.
- Spend hours like money: choose which job gets the good hours and see what slips.
- Finish what you start: orders survive a rest day, resume on named conditions, or cancel with an honest sunk cost.
- Rest before a mistake, and feel the difference between tired and unsafe.
- Follow one lot from field to sale to cash without a hired hand.
- Close the year with a solo ledger separating "the farm supported itself" from "I worked fourteen-hour days".
- Guided Farm: Day desk with owner card, work-order stack, payable strip, resume drawer, rest planner and year ledger; suggestions that respect no-hire.
- Manual: labour and scheduler tool groups with entity pickers; AI cockpit: an owner-day view with hours per call and rejected codes.
- A solo-fit preview showing hours, fatigue after, cost, completion day and slipped jobs before Start, ending in a receipt.
- Accessibility: keyboard path, word-plus-icon fatigue/payable states, `3 h 30 m` tabular hours, 360 px, 44 px targets and an axe-clean preview.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Solo badge / no-hire run setting | no | no | no | Hiring tools are catalogued unconditionally (`src/_astro/src/game/action-catalog.ts:671-675`, `src/_astro/src/game/action-catalog.ts:755-759`); no mode flag is projected. |
| Day desk / owner card | no | no | no | No component in `src/_astro/src/components/game` renders an owner hours/fatigue/rest-debt card. |
| Work-order stack with fit chips | partial | partial | no | Work Orders desk shows status, priority, paused/overdue and capacity pips (`src/_astro/src/components/game/work-orders-desk.tsx:153-214`, `src/_astro/src/components/game/work-orders-desk.tsx:222-232`). |
| Paused order reason + resume window | yes | yes | no | `pausedOrderRows` reads `pausedReason` from carry-over; rows show `resume window open/closed` and auto-cancel countdown (`src/_astro/src/components/game/work-orders-desk.tsx:13-37`, `src/_astro/src/components/game/work-orders-desk.tsx:137-138`, `src/_astro/src/components/game/work-orders-desk.tsx:414-441`). |
| Solo-fit hours preview | partial | partial | no | Generic form previews exist (`src/_astro/src/components/game/action-dialog.tsx:474-524`); engine owner-hour refusal has plain copy (`src/_astro/src/game/language.ts:168`) but no hours-left/fatigue-after line. |
| Fatigue band and rest debt | partial | partial | no | Fatigue bands and a fatiguaged-worker warning exist (`src/_astro/src/game/crew-plan.ts:903-906`, `src/_astro/src/game/suggestions.ts:397-406`, `src/_astro/src/game/worker-plan.ts:86-87`); no rest-debt projection. |
| Payable wall / cash runway | partial | partial | no | Finance desk publishes obligations generically (`src/_astro/src/components/game/finance-desk.tsx`, `src/_astro/src/game/finance-plan.ts:699-716`); no three-bill strip with runway days. |
| Rest planner week strip | no | no | no | Day clock advances time (`src/_astro/src/components/game/day-clock.tsx`) but has no rest-day action or fatigue forecast. |
| Cancel with sunk cost | partial | partial | no | Auto-cancel countdown is visible (`src/_astro/src/components/game/work-orders-desk.tsx:426-441`); no input/sunk-cost receipt. |
| In-dialog receipt | yes | yes | no | Shared receipt stage with hours/money lines and `Do another` (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:492-506`). |
| Sell one lot alone | yes | yes | no | Grain sale wizard and generic sale dialogs work without crew (`src/_astro/src/components/game/grain-sale-wizard.tsx:42-101`). |
| Year ledger with owner hours | no | no | no | `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no hours-versus-profit split. |
| AI cockpit owner-day view | no | no | no | Decision trace has tool calls and rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`). |
| No-hire suggestion respect | no | no | no | Suggestions warn about fatigued workers (`src/_astro/src/game/suggestions.ts:397-406`), never about a no-hire rule. |

## Gaps

- **No run mode enforces no-hire.** Hiring tools are ordinary catalog entries (`src/_astro/src/game/action-catalog.ts:671-675`, `src/_astro/src/game/action-catalog.ts:755-759`); there is no badge, setting or suppressed hire button anywhere in the frontend.
- **No owner card.** Hours-left, fatigue band, rest debt and payable wall are not projected together; the closest surfaces are the generic capacity pips (`src/_astro/src/components/game/work-orders-desk.tsx:184-201`) and worker fatigue (`src/_astro/src/game/crew-plan.ts:903-906`).
- **No rest day or fatigue forecast.** `DayClock` advances the phase (`src/_astro/src/components/game/day-clock.tsx`); the glossary explains overtime and fatigue (`src/_astro/src/game/glossary.ts:621`) but no action spends a rest day.
- **No solo-fit preview.** The engine's hours refusal has copy (`src/_astro/src/game/language.ts:168`) but the dialog never shows hours left, fatigue after, completion day or the jobs that slip.
- **Resume conditions are read-only.** The Work Orders desk shows a resume window (`src/_astro/src/components/game/work-orders-desk.tsx:414-424`) but offers no condition picker with bounded values and units.
- **Cancellation has no sunk-cost receipt.** The auto-cancel countdown exists (`src/_astro/src/components/game/work-orders-desk.tsx:426-441`), but no input value is shown as lost.
- **No year ledger.** The generic recap cannot place hours worked beside profit, and no "unavailable" state exists for unpublished hours.
- **AI cockpit cannot report owner hours per call.** `DecisionTracePanel` has no hours field (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Solo run modifier** first: a visible `Solo · no hired hands` badge in the HUD, persisted with the run, that removes hire buttons and replaces any hire hint with an explained, dismissible note — never a nudge. This is a server projection of a run setting, not a UI trick.
- **Day desk** on the Farmstead board: one owner card with `hours used 5 of 8`, a fatigue band as words plus meter, `rest debt 2 days`, `cash`, `next bill in 3 days`, and the work-order stack sorted by urgency with `fits today / finishes tomorrow / won't fit this week` chips. Reuse the Work Orders desk's status rows and capacity pips (`src/_astro/src/components/game/work-orders-desk.tsx:153-214`) and the `Clock` component for countdowns (`src/_astro/src/components/game/sale-gate-banner.tsx:16-21`).
- **Solo-fit preview** in the shared dialog: hours needed versus left, fatigue after the job, cash effect, expected completion day and the named jobs that slip — all marked estimate — before Start is enabled. The engine's plain refusal copy already exists (`src/_astro/src/game/language.ts:168`).
- **Resume drawer**: every paused order with its reason, the conditions it waits on (weather, cash at least, day, field state) as a bounded picker with units, an optional hours override 0–24 defaulting to remaining hours, and a `Activate` button that re-checks before running. Reuse the carry-over rows (`src/_astro/src/components/game/work-orders-desk.tsx:382-454`).
- **Rest planner**: a week strip where rest days are marked and the fatigue forecast is text (`5 work days, 2 rest days, fatigue low by Friday`); the rest dialog lists orders whose window closes before return.
- **Cancel receipt**: in-dialog receipt with hours consumed, new order state and sunk inputs in plain language, plus `Back to the stack` (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Year ledger**: revenue by enterprise, costs, owner hours worked, days rested and final NAV, with the Solo badge in the header and `unavailable` for any hours figure the engine does not publish — no hired reference that implies a hire button.
- **AI cockpit strip**: `call work 5 h · fatigue after 62 · order paused: window closed · rejected code`, linked to trace rows.

## Data and server needs

- Publish a run-scoped `solo` flag that the frontend can use to suppress hire actions and label the run; no such flag exists in the current protocol.
- Publish an owner-day view: hours used/max, fatigue band, rest debt, cash runway and a per-order `fits today` verdict with the names of jobs that slip.
- Project resume conditions and an earliest-resume day with a bounded hours override; the carry-over projection already carries `pausedReason` and `windowOpen` (`src/_astro/src/components/game/work-orders-desk.tsx:13-37`).
- Publish sunk input value on cancel and actual hours per order after the day closes, so estimates can be reconciled with settled hours.
- Project owner hours and days rested into the season recap; unpublished values read `unavailable`, never a guess.
- Keep the four-phase clock, work-hour bands, fatigue accrual, scheduler capacity and night settlement in the engine; the UI displays their outputs.
- Redaction/privacy: owner hours and fatigue are the player's own data; no comparative worker data from other runs is shown.

## Accessibility

- Keyboard path: Day desk → order → preview → confirm, with focus trapped in the dialog and returned to the card (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Fatigue, rest debt and payable pressure carry icon plus words; no status is colour-only (`src/_astro/src/components/game/sale-gate-banner.tsx:23-38` shows the word-plus-badge pattern).
- Hours read as `3 h 30 m` with tabular figures; money always carries a currency unit. The week strip has a text summary sentence.
- Reduced motion turns off the day-advance sweep; the journal appears immediately and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; `payable wall`, `sunk cost` and `rest debt` are explained on first use through handbook chips (`src/_astro/src/game/glossary.ts:567-571`, `src/_astro/src/game/glossary.ts:621`).
- At 360 px the work-order stack is one column, the hours bar and payable strip wrap and the week strip scrolls inside itself; every target ≥44 px, names match visible text (`Rest`, not `end_phase`), and axe is clean with the preview open.

## Player mental model and learnability

- **Prerequisites:** a day has a limited number of hours, a person gets tired, and work takes time.
- **Likely misconception:** running solo only means fewer workers, so the same plan runs slower. In fact hours gate every job and a plan that ignores fatigue produces mistakes and missed windows.
- **First success:** finish a full day of field work alone and watch the field change and the hours bar empty.
- **Teaching order:** read your day → one short job → advance the day → rest and resume → split a multi-day order → sell.
- **Safe practice:** practice mode with a starter field; the first order is short, and cancelling before activation refunds unspent inputs.

## Usability risks

- **Owner hours treated as a soft suggestion** — prevention: Start is disabled with `needs 4 h, you have 2` and the engine copy already says nothing was paid (`src/_astro/src/game/language.ts:168`); recovery: `start tomorrow` or `split`.
- **A paused order read as a bug** — prevention: the card names reason, conditions and resume tool; recovery: one click opens the resume drawer.
- **The payable wall read as a monthly budget** — prevention: label it `bills due` with dates and cash runway; recovery: list each obligation in the ledger.
- **Trust risk — future-day hours mistaken for a measurement** — prevention: `estimated` tags on future hours, settled hours after the day; recovery: the journal records actual hours per order.
- **A rest day silently dropping time-critical work** — prevention: the rest dialog lists orders whose window closes before return; recovery: resume or re-sequence from the drawer.
- **Disabled-option risk** — a hire button is absent in Solo, and any crew hint is an explained `Note: no hired hands in this run — dismiss`, never a disabled button with no reason.

## Emotional experience and pacing

- **Before:** quiet resolve — today is yours to plan and nobody else will do it.
- **During:** a rhythm of work and triage with a real cost when pushing past tired; routine day closes stay at level 1.
- **After:** tired satisfaction when the list is done, honesty when it is not.
- **Peak and ending:** the first harvest brought in alone is the peak; the year ledger is the ending — put hours worked beside profit and let the player decide. Remove guilt about resting and any pressure to hire.

## Juice and feedback moments

- **Order completes** (level 2): the order card folds into a journal line and the field tile updates; reduced motion: tile and line at once; sound: soft tool thud, opt-in.
- **Day closes** (level 1): the hours bar settles and the fatigue band moves one step with a text reason; reduced motion: final values; sound: none.
- **Year ledger** (level 3): revenue and hours count to final values, NAV settles; reduced motion: final table; sound: quiet page turn, opt-in.
- **Rest day** (level 1): the rest chip fills and tomorrow's fatigue forecast drops; reduced motion: static chip; sound: none.

## Open questions

- Is one owner enough at peak season, or does the game need a designed "you cannot do everything" moment before the player feels it?
- Should fatigue be a hard gate or a soft risk with a mistake penalty — and does the answer differ for students?
- Does the no-hire rule need a visible run modifier or is a Solo badge enough to keep a player from reading hire hints as instructions?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Owner hours, fatigue and rest debt are visible before committing to a job.
- [ ] A solo run never presents hiring as a required step; any crew hint is explained and dismissible.
- [ ] A paused order shows its reason, conditions and a one-click resume path.
- [ ] A cancelled order shows its sunk cost in plain language.
- [ ] Advancing a day never silently skips queued work; skipped work is listed with a reason.
- [ ] The year ledger separates cash profit from owner hours worked.
- [ ] Any hours figure the engine does not publish shows `unavailable`, never a guess.
- [ ] No raw tool name, JSON or id appears on the Day desk; pickers are labelled by task, crop and condition.
- [ ] Every hours, cash and rest figure is bounded, unit-labelled and defaulted where safe; future hours are estimates.
- [ ] The solo-fit preview shows the full deal before Start and the action ends in an in-dialog receipt.
- [ ] With the preview open: axe clean, keyboard completes the flow, 360 px no horizontal overflow.
- [ ] A test names the no-hire rule: a solo run never renders a hire button, and any crew hint is dismissible and explained.

## Core dependencies (out of scope)

- The four-phase clock, day advance and horizon locks are engine rules; the UI shows phase and days remaining.
- Owner work-hour bands, fatigue accrual and rest recovery are engine rules; the UI displays the resulting status.
- Scheduler capacity, work-order binding, carry-over and auto-resume decisions are engine authority; the UI explains them and never recomputes them.
- Night settlement, the ledger and NAV are engine authority; the UI shows posted values.
- Whether a no-hire year is profitable is an economic question the UI reports honestly; it never promises a margin.
