# Co-op capital call and default - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-13-coop-capital-call-and-default.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the call is issued, deferred, defaulted and recoverable in the engine, and the Money desk shows a co-op capital panel, but there is no call card, no Pay/Defer choice, no deferral count, no default receipt and no year-boundary warning.

## What the prompt asks for

- Make co-op membership a relationship with benefits and obligations, not one number.
- Show the call clearly: amount, why it was issued, notice window, due day and remaining deferrals.
- Make deferral a bounded, visible choice, and default a documented consequence rather than a surprise.
- Prove the call settles once: one payment or one write-down, one id, no stacking.
- Keep the year boundary safe: a call near day 365 must not strand the player.
- Guided Farm: a `Co-op` card under the Money or Community section, a pinned `Capital call` action on day 30 with 14-day notice, and payment/deferral/default outcomes in Inbox, Journal and the Deadline wall.
- Manual: co-op actions with a read-only call detail, `Pay` and `Defer`, plus a member history.
- AI cockpit: a Co-op monitor with membership, equity, call ids, deferral count, due day, the model's decisions and the ledger lines produced.
- Screens: co-op header, call card, three-column options sheet, payment sheet, deferral sheet, default receipt, history table and an empty state.
- Feedback: the three-way comparison and exact next due day before paying or deferring; one write-down, one standing hit and one debt key in one receipt on default; a `Settles in the new year` note.
- Accessibility: a real comparison table, text descriptions for each option, a word countdown, and tooltips for equity and write-down.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card with membership, equity and standing | partial | partial | no | `Co-op capital` panel shows patronage, retained equity, capital call and due day (`finance-desk.tsx:676-724`); community records are counted in `neighbours-desk.tsx:266`; state shape at `state/types.ts:249-267` |
| Call amount, why, notice window, due day, deferrals left | no | partial | no | the call lives in `state.scheduled` (`coop-system.ts:114-146`), which is excluded from records (`records.ts:20-33`); `coopCapital` can only read fields a record carries (`finance-plan.ts:643-690`); deferrals are funds keys (`coop.ts:44`, `coop.ts:209-215`) |
| Pay action | no | partial | no | `coop_capital_call` (`registry/finance.ts:2099-2258`); `pay_coop_call` for defaulted debt (`registry/finance.ts:2481-2560`) |
| Bounded `Defer` action | no | partial | no | `defer:true` shifts seven days under a three-deferral cap (`registry/finance.ts:2160-2205`, cap at `coop.ts:41`) |
| Default consequence documented in one receipt | partial | partial | no | default writes equity down, standing -10 and a debt key with a notice (`coop-system.ts:195-280`); the player sees raw Inbox notices, not a receipt |
| Options comparison (pay / defer / default) | no | no | no | nothing previews cash after, equity after, standing after or debt added |
| Year-boundary safety | partial | partial | no | terms roll the due day into the next year (`coop-system.ts:91-110`) and deferral shifts across the boundary (`coop-system.ts:360-370`); no UI note exists |
| One call per year and no double settlement | no | partial | no | a year-keyed guard prevents a second call (`coop-system.ts:122-146`); a paid item is removed from `scheduled` (`coop-system.ts:430-460`) |
| Co-op history table | partial | partial | no | raw records only, grouped by kind (`records-dialog.tsx`) |
| Cockpit monitor of issue-to-settlement | no | no | partial | `AIScreen.tsx:167-213` log text; decision trace only on the run detail page (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The `Capital call` figure in the Money desk is cumulative calls *paid* (`coop-system.ts:449`, `finance.ts:2241`), not the outstanding call, and the `Due day` field is usually `not reported` because the outstanding call is a scheduled item, not a record (`records.ts:20-33`). The panel can therefore look calm while a call is due.
- No call card, no `Pay` or `Defer` buttons, and no explanation that the call is 10% of equity (`coop.ts:32`, `coop-system.ts:91-110`).
- No three-way comparison: cash after pay, new due day after defer, equity/standing/debt after default are nowhere on screen, though the engine applies all three (`coop-system.ts:195-280`).
- No deferral count or cap in the UI; the count only exists as `coop_call_deferrals:` funds keys (`coop.ts:44`, `coop.ts:209-215`).
- Default exposure is computed (`coopDefaultExposure`, `coop-system.ts:311-330`) and returned by `get_upcoming_obligations` (`registry/finance.ts:1050-1063`) but never surfaced in Guided Farm.
- The engine auto-defers a call when cash is short and emits a notice with raw cents (`coop-system.ts:355-390`); the notice text is not player-facing language and has no money formatting.
- No year-boundary warning; a deferred call near day 365 moves silently (`coop-system.ts:360-370`).
- The `capital call` calendar marker is a colour dot with no text (`game-ui.tsx:505-558`).
- `explainCode` has no copy for `DEFERRAL_CAP_REACHED`, `COOP_CALL_DEFAULT`, `NO_OUTSTANDING_CALL`, `NO_DEFAULT` or `COOP_REJOIN_COOLDOWN` (`language.ts:47-57`).
- The glossary explains `Patronage` (`glossary.ts:340-345`) but not `equity`, `write-down`, `deferral` or `standing band`.
- Guided Farm quick actions cannot reach co-op tools: the catalog carries only `Deliver to the co-op` (`action-catalog.ts:783-788`), and `More tools` lists catalog actions only (`GameScreen.tsx:1066-1068`).

## Proposed UX

- **Money desk > `Co-op` card:** header with member-since, equity value, patronage this year, standing band and `View history`; body lists any open call with amount, `10% of your equity` explanation, issued day and due-day countdown in words.
- **Call card:** a formal notice - `Capital call · $1,200 · due day 44 · 3 deferrals left` - with two buttons, `Pay` and `Defer`, and a quiet `What happens if I do nothing?` disclosure that names the write-down, standing hit and debt before the due day.
- **Options sheet:** three columns - `Pay now`, `Defer`, `Default` - each with cash after, new due day, equity after, standing after and debt added; `Default` is styled as a consequence with a warning icon, never as a shortcut.
- **Payment sheet:** cash before and after, other obligations due the same day, and a confirm restating the settled numbers.
- **Deferral sheet:** the new due day, deferrals left, and a warning when the new day falls near the year boundary (`Settles in the new year`).
- **Default receipt:** one card with the equity write-down, the standing change, the debt created and `Repay debt` / `Sell grain` options.
- **Co-op history:** a table of patronage, equity, calls and outcomes by year, filterable and exportable as plain text.
- **Empty state:** "You are not a co-op member yet. Membership brings patronage and equity, and sometimes a capital call."
- **Manual:** a read-only call detail beside `coop_capital_call`, with `Pay` and `Defer` as two distinct buttons rather than a boolean toggle, plus `get_coop_equity` and member history.
- **AI cockpit:** a Co-op monitor built from the transcript and ledger - membership, equity, each call id, deferral count, due day, the model's pay/defer/default decisions and the equity/ledger lines they produced.

## Data and server needs

- Project outstanding calls from `state.scheduled` into the co-op desk view: `callId`, `amountCents`, `issuedDay`, `dueDay`, `dueYearIndex`, `deferralsUsed`, `deferralCap`, `cashAfterPayCents`, `equityAfterDefaultCents`, `standingPenalty`, `defaultEquityPct` and `enablingTool`.
- Distinguish cumulative `capitalCallCents` (paid) from outstanding calls in the panel copy and data.
- Expose `coopDefaultExposure` (`callIds`, `unpaidCents`, `defaultEligibleCents`, `deferrals`, `debtCents`) from `get_upcoming_obligations` in a bounded desk slice (`coop-system.ts:311-330`).
- Read the standing band and equity haircut from one authority (`COOP_EQUITY_HAIRCUT_PCT`) rather than recomputing them in the UI.
- Add catalog actions `coop-pay`, `coop-defer`, `coop-history` with property keys the ActionDialog can prefill.
- Format notice money at the source or in the desk so raw `c` cents never reach the player (`coop-system.ts:375`).
- Keep the call percentage, deferral cap, write-down share and standing penalty engine-owned.

## Accessibility

- The comparison sheet is a real table with a caption and column headers, readable at small sizes and in a narrow layout.
- `Pay`, `Defer` and `Default` each have a text description and an icon, not only colour or position.
- The due-day countdown is expressed in words (`due in 5 days`) beside the day number.
- Keyboard path card → options → confirm, with focus trapped in the sheet and returned to the call card; `Escape` cancels without moving cash.
- Money uses separators and units; `equity` and `write-down` have one-sentence glossary tooltips.
- Reduced motion removes the card transition but keeps the state change and every number.

## Player mental model and learnability

- **Prerequisites:** the student knows a co-op is a shared business and that membership can bring patronage and obligations.
- **Likely misconception:** a capital call is optional, or a loan. It is an equity obligation with a due day; default writes equity down and docks standing, and the call card must say so before day 44.
- **First success:** read one call, pay it, and see equity and cash update with a receipt.
- **Teaching order:** membership and equity, the call and its notice, pay versus defer, the default consequence, then the year boundary.
- **Safe practice:** a small first call with enough cash and deferrals left to compare all three options before choosing.

## Usability risks

- **Ignoring the call until the due day** - prevention: the call is pinned from day 30 with a countdown, deferrals left and a Deadline wall item; recovery: the default receipt shows a repay path.
- **Deferring without noticing the new date** - prevention: the deferral sheet shows the new due day and the count left; recovery: the card updates and warns near the year boundary.
- **Paying twice** - prevention: a paid call id is closed and removed from `scheduled`; recovery: the read-only receipt is linked from history.
- **Trust risk: reading default as a shortcut** - prevention: the options sheet styles Default as a consequence with equity after and standing after; recovery: the receipt lists the debt and the repayment options.

## Emotional experience and pacing

- **Before:** member pride, then a jolt when the call arrives.
- **During:** weighing pay, defer and default with real numbers, in a calm formal layout.
- **After:** relief at paying; resolve, not shame, after a default.
- **Peak and ending:** the three-way comparison is the peak; the stamped receipt is the ending.

## Juice and feedback moments

- **Call arrives** (level 2): the formal notice pins with amount and due day; reduced motion: static notice; sound: none.
- **Comparison sheet** (level 1): three columns settle cash, due day, equity and standing after; reduced motion: same; sound: none.
- **Payment** (level 2): the call closes and the receipt stamps; reduced motion: instant stamp; sound: none.
- **Default** (level 1): the write-down and standing change print in one receipt; reduced motion: same; sound: none.

## Open questions

- Does the `10% of your equity` explanation make the call feel fair, or does it need a comparison with the patronage earned?
- Are three deferrals the right cap, or does the count itself teach the lesson?
- How close to day 365 should a call be before the year-boundary warning appears?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what a capital call is and how it differs from a loan.
- [ ] The call amount, due day and remaining deferrals are visible at all times.
- [ ] Deferral is a real bounded action, with the count and new due day shown.
- [ ] Default shows the equity write-down, standing hit and debt in one receipt.
- [ ] Only one call exists per year and a call cannot be paid or deferred twice.
- [ ] A year-end call has a safe settlement path.
- [ ] The AI cockpit can follow the call from issue to settlement.

## Core dependencies (out of scope)

- The call percentage, deferral cap, write-down share and standing penalties are engine-owned (`coop.ts:32-50`).
- The day-30 issue and due-day settlement run in the Night system; the UI cannot create a call (`coop-system.ts:114-146`, `coop-system.ts:341-460`).
- One authoritative call id per year is engine state; a shadow pay-now path would need to be removed in core.
- Deferral must be a real engine action with a persisted count, or the UI can only show that it is unavailable.
- Year-boundary settlement behaviour is engine-owned; the UI can only warn.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The `Capital call` figure in the Money desk is cumulative calls *paid* (`coop-system.ts:449`, `finance.ts:2241`), not the outstanding call, and the `Due day` field is usually `not reported` because the outstanding call is a scheduled item, not a record (`records.ts:20-33`). The panel can therefore look calm while a call is due. - still open
  - No call card, no `Pay` or `Defer` buttons, and no explanation that the call is 10% of equity (`coop.ts:32`, `coop-system.ts:91-110`). - still open
  - No three-way comparison: cash after pay, new due day after defer, equity/standing/debt after default are nowhere on screen, though the engine applies all three (`coop-system.ts:195-280`). - still open
  - No deferral count or cap in the UI; the count only exists as `coop_call_deferrals:` funds keys (`coop.ts:44`, `coop.ts:209-215`). - still open
  - Default exposure is computed (`coopDefaultExposure`, `coop-system.ts:311-330`) and returned by `get_upcoming_obligations` (`registry/finance.ts:1050-1063`) but never surfaced in Guided Farm. - still open
  - The engine auto-defers a call when cash is short and emits a notice with raw cents (`coop-system.ts:355-390`); the notice text is not player-facing language and has no money formatting. - still open
  - No year-boundary warning; a deferred call near day 365 moves silently (`coop-system.ts:360-370`). - still open
  - The `capital call` calendar marker is a colour dot with no text (`game-ui.tsx:505-558`). - still open
  - `explainCode` has no copy for `DEFERRAL_CAP_REACHED`, `COOP_CALL_DEFAULT`, `NO_OUTSTANDING_CALL`, `NO_DEFAULT` or `COOP_REJOIN_COOLDOWN` (`language.ts:47-57`). - still open
  - The glossary explains `Patronage` (`glossary.ts:340-345`) but not `equity`, `write-down`, `deferral` or `standing band`. - still open
  - Guided Farm quick actions cannot reach co-op tools: the catalog carries only `Deliver to the co-op` (`action-catalog.ts:783-788`), and `More tools` lists catalog actions only (`GameScreen.tsx:1066-1068`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
