# Co-op capital call and default - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-13-coop-capital-call-and-default.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs a real annual call with a day-30 issue, a 14-day notice, a 10%-of-equity amount, a persisted three-deferral cap, a documented default (equity write-down, standing hit, recoverable debt marker) and a `pay`/`defer` tool, but the player-facing side is four numbers in the Money desk read from records, with no call card, no deferral count, no three-way comparison, no default receipt and no year-boundary warning.

## What the prompt asks for

- Membership as a relationship with benefits and obligations, not one number.
- The call shown clearly: amount, why it was issued, notice window, due day and remaining deferrals.
- Deferral as a bounded, visible choice, and default as a documented consequence rather than a surprise.
- Proof that the call settles once: one payment or one write-down, one id, no stacking.
- A safe year boundary, so a call near day 365 is never stranded.
- Guided Farm: a `Co-op` card under the Money desk or Community, with a pinned `Capital call` action from day 30, and outcomes in Inbox, Journal and the deadline wall.
- Manual: co-op actions with read-only call detail, `Pay` and `Defer`, plus a member history of patronage, equity and calls.
- AI cockpit: a `Co-op monitor` with membership, equity, call ids, deferral count, due day, the model's decisions and the ledger lines they produced.
- A card with the call as `10% of your equity`, a three-column option sheet (pay, defer, default), a payment sheet, a deferral sheet, a default receipt and a history table; an empty state for non-members.
- Before paying or deferring: the three-way comparison and the exact next due day; never learn the default terms after the fact.
- No shadow path: one call card and one pay action; duplicates refused with a specific message.
- Accessibility: a real comparison table, text descriptions for Pay/Defer/Default, countdown in words, keyboard path with focus return, units, reduced motion, 360 px stacking, axe-clean confirms that name their column (`Pay $1,200`).

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Membership as benefits plus obligations | partial | partial | no | A `Co-op capital` panel shows patronage, retained equity, a call figure and due day (`finance-desk.tsx:1339-1387`); `get_coop_status`/`get_coop_equity` return equity, shares and patronage (`registry/observe.ts:1538-1570`, `registry/finance.ts:2075-2114`); a `coop` counterparty row shows standing (`counterparty-plan.ts:193-226`) |
| Call amount, reason, notice, due day, deferrals left | no | partial | no | The scheduled call is engine state (`coop-system.ts:118-144`); the panel's figure is cumulative paid (`coop-system.ts:448-455`) and its due-day row never fills (`finance-plan.ts:640-641`, `:670`); the call reaches deadlines only inside 3 days (`observe-views.ts:5144`) |
| Deferral as a bounded choice | no | partial | no | `coop_capital_call` accepts `defer:true` and enforces the cap (`registry/finance.ts:2209-2372`); `defer` is an extra schema key hidden under `More arguments` (`registry/finance.ts:2218-2224`, `action-dialog.tsx:623-691`) |
| Default documented in one receipt | no | no | no | The default is applied at Night (`coop-system.ts:191-268`, `:284-310`) with a notice only; the Money desk shows none of the write-down, standing hit or debt marker |
| Settles once, one id, no stacking | partial | partial | partial | Year-derived call id and one-per-year guard (`coop-system.ts:125-143`); duplicate actions are refused (`registry/finance.ts:2241-2258`, `:2433-2451`); the UI shows no id |
| Year-boundary safety | partial | partial | no | The engine carries `dueYearIndex` across the boundary (`coop-system.ts:103-109`, `registry/finance.ts:2275-2280`); nothing in the UI warns, and the obligation prints a raw day |
| Three-way comparison before commit | no | no | no | No comparison exists; the only pre-commit numbers are the panel's four fields (`finance-desk.tsx:1346-1385`) |
| In-dialog receipt for pay and defer | partial | partial | no | The generic receipt stage shows returned details (`action-dialog.tsx:883-981`); the call card does not persist the outcome afterwards |
| Member history (patronage, equity, calls) | no | partial | no | Four numbers in one panel; `counterpartyHistory` is a generic record-mention list (`counterparty-plan.ts:322-340`) |
| AI co-op monitor | no | no | no | The cockpit streams logs and a timeline (`AIScreen.tsx:792-803`); no co-op panel exists |

## Gaps

- The Money desk `Co-op capital` panel reads records, not the engine's co-op slice: `coopCapital` scans entity records (`finance-plan.ts:652-678`) while the observation publishes equity, value, shares, call, standing, band and prerequisite under `desks.community.coop` (`observe.ts:4581-4602`) that the finance desk never reads (`finance-desk.tsx:881`).
- `Capital call` is cumulative paid-to-date, not the outstanding call (`coop-system.ts:448-455` increments it on payment): after a paid call the panel shows a large "Capital call" with no call open, and before payment it can show `Not reported` while a call is scheduled.
- `Due day` reads `Not reported` in the normal case: the due day lives on the scheduled item (`coop-system.ts:133-141`) and scheduled items are skipped by records (`records.ts:18-31`), while `COOP_DUE_KEY` only reads record fields (`finance-plan.ts:640-641`, `:670`).
- The outstanding call reaches `context.deadlines` only when it is within 3 days (`observe-views.ts:5141-5144`), and that deadline carries no `enablingTool` (`observe-alerts.ts:528-554`), so the Obligations row has no `Pay` button (`finance-plan.ts:981-1008`).
- Pay and Defer are not two verbs. `coop_capital_call` has no required fields (`src/farmbench/tools/registry.ts:462-552` lists required args per tool and omits it), so the form opens with nothing visible and the deferral is a boolean in the advanced arguments (`action-dialog.tsx:588-597`, `:623-691`).
- Night auto-settles the call when cash is available (`lending-night.ts:118-120`, `coop-system.ts:343-416`): cash can leave on the due day without the player pressing anything, and the observation gives no pre-due preview.
- Night auto-defers when cash is short (`coop-system.ts:364-415`): the deferral count is spent without the player choosing it, and nothing on screen shows `1 deferral used, 2 left`.
- Default is invisible. After the cap, the engine writes equity down by `COOP_CALL_DEFAULT_EQUITY_PCT`, docks `COOP_CALL_DEFAULT_STANDING_PENALTY`, adds a debt marker and a notice (`coop-system.ts:191-268`, `coop.ts:47-50`); the panel shows neither the write-down nor the debt, and `pay_coop_call` (`registry/finance.ts:2591-2689`) is only discoverable as a raw tool.
- No call reason or call percentage is shown, although `coopCapitalCallTerms` computes `10%` of equity (`coop-system.ts:95-110`).
- No three-way comparison and no cash-after preview; the pay path has no `INSUFFICIENT_FUNDS` recovery beyond the generic banner (`registry/finance.ts:2311-2323`).
- No year-boundary note; the engine can set a due day in the next year (`coop-system.ts:103-109`) and the obligation list prints `due Y{year} day {day}` with no "settles in the new year" wording (`finance-desk.tsx:1719-1725`).
- No `language.ts` copy for `DEFERRAL_CAP_REACHED`, `NO_OUTSTANDING_CALL`, `CALL_ALREADY_SCHEDULED`, `NO_DEFAULT` or `COOP_REJOIN_COOLDOWN`; none appear in `language.ts`.
- No glossary for `equity`, `write-down`, `deferral` or `capital call`; only `patronage` exists (`glossary.ts:462-467`).
- No shadow-path removal at the UI level: the co-op actions can appear both in the Money quick actions and the Community desk because the same tool matches both filters (`finance-desk.tsx:1102-1111`, `office-dialog.tsx:130-134`).

## Proposed UX

- **Co-op card** in the Money desk (with a mirror in Community): header `Co-op member · 3 shares · equity $4,200 (value $3,570 after 15% haircut) · patronage $350 this year · standing 72 (Good)`.
- **Call card** styled as a formal notice when a call is open: `Capital call $1,200 · 10% of your equity · issued day 30 · due day 44 (in 5 days) · 3 deferrals left`, with `Pay` and `Defer` as the only two buttons and a `View history` link.
- **Options sheet** with three labelled columns - `Pay now`, `Defer 7 days`, `Default` - each showing cash after, new due day, equity after, standing after and debt added; Default is styled as a consequence with a warning icon and the recovery path.
- **Payment sheet**: cash before → after, any other obligation due the same day, and a confirm that restates `Pay $1,200`.
- **Deferral sheet**: the new due day, deferrals left, a reason list, and an amber `Settles in the new year` note when the shifted date crosses day 365.
- **Default receipt**: equity before → after, standing before → after, the debt created, and `Repay debt` linking `pay_coop_call`.
- **History table** per year: patronage, equity, calls issued/paid/deferred/defaulted.
- **Empty state**: `You are not a co-op member yet. Membership brings patronage and equity, and sometimes a capital call.`
- **Manual**: a read-only call strip above the co-op tool form (id, amount, due day, deferrals, cap, default terms), with `Pay` and `Defer` as separate staged calls rather than a boolean.
- **AI cockpit**: a Co-op monitor fed by the co-op slice plus a call projection - equity, standing, call id, deferrals, due day, default state - with the pay/defer calls and their ledger lines.

Primary flow: the call is issued on day 30 → the card pins with amount, 10% explanation, due countdown and deferrals left → the player opens the options sheet and compares all three columns → `Pay` shows cash after and same-day obligations → confirm posts one payment, closes the call and stamps a receipt → if they defer, the card shows the new date and `1 used, 2 left` → if they do nothing, the due-day card explains the default and offers `Repay debt`.

## Data and server needs

- Publish the outstanding call in a desk slice: call id, amount, issue day, due day, deferrals used and cap, default terms, equity and standing. `get_coop_status` omits it today (`registry/observe.ts:1538-1570`), and `coopDefaultExposure` is only returned inside `get_upcoming_obligations` (`registry/finance.ts:1164-1180`).
- Fix the semantics of the records-derived `capitalCallCents` label (paid-to-date) or replace it with a published paid-to-date field (`coop-system.ts:448-455`).
- Expose deferral counts and the defaulted debt marker in the observation so the card can show them without opening a tool (`coop.ts:209-215`, `coop-system.ts:189-192`).
- Keep the call on the deadline list outside the 3-day near-term window, or add it to the named-deadline projection (`observe-views.ts:5131-5144`).
- Give the scheduled call deadline an `enablingTool` so the Obligations row can carry a verb (`observe-alerts.ts:528-554`).
- Add `language.ts` sentences for the co-op codes and glossary entries for `capital call`, `equity`, `write-down` and `deferral`.
- The defaulted-debt key is per crop year (`coop-system.ts:189-192`), so an old default's balance can fall out of view; a carried balance would need an engine change.

## Accessibility

- The three-way comparison is a real table with headers and a caption; at 360 px it stacks as three labelled sections instead of scrolling sideways.
- `Pay`, `Defer` and `Default` each carry a text description and an icon, never colour alone.
- The due-day countdown is words plus the absolute day and year (`due in 5 days · day 44, Y2`).
- The keyboard path card → options → confirm returns focus to the call card; Escape closes with no state change (`action-dialog.tsx:215-235`).
- Money uses separators and units; `equity` and `write-down` get one-sentence tooltips from the glossary.
- Reduced motion removes the notice transition but keeps the state change; the comparison stays readable.
- Axe must be clean on the call card and options sheet, and the confirm names its column (`Pay $1,200`, `Defer 7 days`).

## Player mental model and learnability

- **Prerequisites:** a co-op is a shared business, and membership can bring both patronage and obligations.
- **Likely misconception:** a capital call is optional or a loan. It is an equity obligation with a due day, and default writes equity down and docks standing; the card must say so before the due day.
- **First success:** read one call, pay it, and see equity and cash update with a receipt.
- **Teaching order:** membership and equity, the call and its notice, pay versus defer, the default consequence, the year boundary.
- **Safe practice:** a small first call with enough cash and deferrals left to compare all three options.

## Usability risks

- **Ignoring the call until the due day** - prevention: a pinned call from issue day with countdown and deferrals left; recovery: the default receipt shows a repay path. The Night auto-settlement (`coop-system.ts:343-416`) makes prevention urgent: silence costs cash.
- **Deferring without noticing the new date** - prevention: the deferral sheet shows the new due day and count left; recovery: the card updates and warns near the year boundary.
- **Paying twice** - prevention: a paid call id is closed (`registry/finance.ts:2241-2258`); recovery: the read-only receipt is linked from the card.
- **Reading default as a shortcut** - prevention: the options sheet styles Default as a consequence with equity after and standing after; recovery: the receipt lists the debt and `Repay debt`.
- **A missing equity or deferral count read as zero** - prevention: an absent figure shows `Not published` and the deferral count is always a word (`3 left`); recovery: `View membership` shows the last settled values.
- **The options sheet closing without a choice** - prevention: Escape returns to the call card and focus lands on `Pay`; recovery: nothing changes until a confirm.

## Emotional experience and pacing

- **Before:** member pride, then a jolt at the call notice.
- **During:** weighing pay, defer and default with real numbers - the peak is this comparison.
- **After:** relief at paying; resolve after a default.
- **Peak and ending:** the three-way comparison is the peak; the receipt is the ending.

## Juice and feedback moments

- **Call arrives** (level 2): the formal notice pins with the amount and due day, one quiet paper beat; reduced motion: static notice; sound: none.
- **Comparison sheet** (level 1): three columns settle their numbers as they appear; reduced motion: same; sound: none.
- **Payment** (level 2): the call closes and the receipt stamps with the new equity; reduced motion: instant; sound: opt-in stamp.
- **Default** (level 1): the write-down and standing change print in one receipt, no buzzer; reduced motion: same; sound: none.

## Open questions

- Does the 10%-of-equity explanation make the call feel fair?
- Are three deferrals the right cap, or does the count itself teach the lesson?
- How close to day 365 should a call be before the year-boundary warning appears?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON - pay and defer are still raw tool dialogs.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [x] The result is visible in the journal/inbox and can be inspected - notices and ledger lines exist.
- [ ] A student can explain what a capital call is and how it differs from a loan.
- [ ] The call amount, due day and remaining deferrals are visible at all times.
- [ ] Deferral is a real bounded action, with the count and new due day shown.
- [ ] Default shows the equity write-down, standing hit and debt in one receipt.
- [x] Only one call exists per year and a call cannot be paid or deferred twice - engine guard (`coop-system.ts:125-143`, `registry/finance.ts:2433-2451`).
- [ ] A year-end call has a safe settlement path.
- [ ] The AI cockpit can follow the call from issue to settlement.
- [ ] The payment amount is bounded to the outstanding call, defaults to full, and shows cash after.
- [ ] The three-way comparison is shown before any commitment with equity and standing after each.
- [ ] Pay and defer end in an in-dialog receipt; a default produces one receipt with write-down, standing and debt.
- [ ] After a deferral the remaining count and new due day are visible on the sheet and card.
- [x] A test names the behaviour: paying a closed call is refused and the read-only receipt is shown - refused with `NO_OUTSTANDING_CALL` (`registry/finance.ts:2248-2258`), receipt not linked.

## Core dependencies (out of scope)

- The call percentage, deferral cap, write-down share and standing penalties are engine-owned (`coop.ts:32-50`).
- The day-30 issue and due-day settlement run in the Night system (`lending-night.ts:118-120`); the UI cannot create a call.
- One authoritative call id per year is engine state (`coop-system.ts:130`); a shadow pay-now path would need to be removed in core.
- Deferral is a real engine action with a persisted count (`coop-system.ts:2259-2308`), but the observation must publish it before the UI can show it.
- Year-boundary settlement behaviour is engine-owned (`coop-system.ts:103-109`); the UI can only warn.
