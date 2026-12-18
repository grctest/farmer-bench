# Co-op capital call and default - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, but read-only. The `Co-op capital` panel publishes patronage, retained equity, capital call and due day with `Not reported` for missing values (`src/_astro/src/components/game/finance-desk.tsx:1335-1383`), backed by a tolerant projection that omits absent fields (`src/_astro/src/game/finance-plan.ts:646-680`), and capital calls appear as calendar markers (`finance-desk.tsx:1778-1784`). There is no `Pay` or `Defer` action on the card, no deferral count, no three-way pay/defer/default comparison, no default receipt with equity write-down and debt, and no co-op history or AI `Co-op monitor`. The engine's `coop_capital_call` tool is only humanised in the label map (`src/_astro/src/game/tool-labels.ts:35`) and is not offered on this desk, so the obligation cannot be settled from the surface that shows it.

## What the prompt asks for

- Membership as a relationship with benefits and obligations, not one number.
- Call shown with amount, reason, notice window, due day and remaining deferrals.
- Deferral as a bounded, visible choice; default as a documented consequence.
- One settlement: one payment or write-down, one id, no stacking.
- Year-boundary safety for a call near day 365.
- Guided Farm: `Co-op` card under Money/Community, pinned `Capital call` action on day 30 with 14-day notice; outcomes in Inbox, Journal and Deadline wall.
- Manual: `More tools -> Community/Finance` with read-only call detail, `Pay` and `Defer`.
- AI cockpit: `Co-op monitor` with membership, equity, call ids, deferral count, due day and model decisions.
- Three-way options sheet (pay now / defer / default) with cash, due day, equity and standing after each.
- Payment and deferral sheets with bounded amounts, new due day and reason; one in-dialog receipt per outcome.
- Failure copy: all deferrals used, already paid, second call blocked, not enough cash, defaulted.
- Accessibility: real comparison table, text countdown, keyboard path, 360 px stacking, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op header: membership, equity, patronage | partial | partial | no | `Co-op capital` panel `finance-desk.tsx:1335-1360`; `finance-plan.ts:646-651` |
| Call amount and due day visible | partial | partial | no | capital call + due day `finance-desk.tsx:1363-1380` |
| Deferral count and notice window | no | no | no | no deferral field in `CoopCapital` `finance-plan.ts:646-651` |
| `Pay` action on the call | no | partial | no | no action lookup in `finance-desk.tsx:1335-1383`; `coop_capital_call` label only `tool-labels.ts:35` |
| `Defer` action with reason | no | no | no | no defer tool surfaced anywhere |
| Three-way comparison sheet | no | no | no | generic wizard `action-dialog.tsx:471-505` has no co-op case |
| Default receipt (write-down, standing, debt) | no | partial | no | no projection; codes humanised `language.ts:1064-1079` |
| Calendar / deadline wall | partial | partial | no | marker line `finance-desk.tsx:1778-1784`; generic list `evidence-lists.tsx:484-525` |
| Co-op history by year | no | partial | no | `RecordsDialog` exists `GameScreen.tsx:1244`; no history rows |
| Empty state | partial | partial | no | `No co-op capital reported.` `finance-desk.tsx:1340` |
| Year-boundary note | no | no | no | no note in panel or projection |
| AI Co-op monitor | no | no | no | log stream `log-panel.tsx:239`; `AIScreen.tsx:432` |

## Gaps

- **The card cannot settle a call.** `Co-op capital` is a `dl` of four values (`finance-desk.tsx:1342-1381`) with no `actions` prop and no `onOpenAction`, unlike the emergency panel (`finance-desk.tsx:415-422`). The player must hunt the tool index (`ToolIndexDialog`, `GameScreen.tsx:1250`) to pay.
- **No deferral state.** `CoopCapital` carries only patronage, equity, call and due day (`finance-plan.ts:646-651`, `:654-680`); the prompt's deferral count and reason history have no projected home.
- **No default consequence.** A missed call has no write-down, standing or debt projection; `language.ts` has no `CAPITAL_CALL_DEFAULT` entry and `explainCode` would only title-case it (`language.ts:1077-1078`).
- **No comparison.** `actionSummaryLines` (`src/_astro/src/game/action-summary.ts:466-483`) has no co-op case, so even if a pay tool is opened there is no cash-after, equity-after or standing-after view.
- **Missing value handling is partial.** The panel prints `Not reported` for absent figures (`finance-desk.tsx:1346-1377`) - good - but the due day is a bare `day N` with no countdown in words.
- **No history or id.** The panel has no call id, year index or link to records; `coopCapital` de-duplicates by first match only (`finance-plan.ts:665-672`), so multiple years collapse.
- **No AI view.** The cockpit is a log stream with tool names in brackets (`log-panel.tsx:111`, `:239`); `AIScreen.tsx:697` only mentions tool errors.

## Proposed UX

- **Co-op card** stays in the Money desk (`office-dialog.tsx:276`) with a header - "Member since · equity · patronage this year · standing band · View history" - and a pinned `Capital call` action showing amount, `10% of your equity`, issued day, `due in 14 days` and `3 deferrals remaining`.
- **Options sheet** reuses the action dialog (`action-dialog.tsx:471-505`) with a real three-column table: `Pay now`, `Defer`, `Default`, each row showing cash after, new due day, equity after, standing after and debt added. `Default` is styled as a consequence with a explanatory sentence, never a shortcut.
- **Payment sheet**: amount stepper bounded to the outstanding call and defaulting to full, cash before -> after, other obligations due the same day, and a confirm restating `Pay $1,200`.
- **Deferral sheet**: reason picker from a short list with one preselected, new due day, deferrals left, and a `Settles in the new year` note when the day crosses 365.
- **Default receipt**: one card with equity write-down before -> after, standing before -> after, the debt key and `Repay debt`, plus a `Co-op history` row.
- **Failure paths** become plain sentences with next actions: `Used all deferrals` (Pay or Default), `Already paid` (read-only receipt), `Not enough cash` (Sell grain / Emergency microloan / Defer), `Second call blocked` (link the existing call).
- **Guided Farm** pins the call on the Deadline wall via the generic list (`evidence-lists.tsx:484-525`) and lands outcomes in the Inbox/Journal; **Manual** exposes the same actions in `More tools -> Community/Finance`; **AI cockpit** gets a `Co-op monitor` card at level 0-1.
- **Empty state** keeps the existing sentence (`finance-desk.tsx:1340`) and adds what membership brings.

## Data and server needs

- Project one authoritative call per year: id, issue day, due day, amount, deferrals used/left, reason, status (open/paid/deferred/defaulted), equity before/after and standing before/after.
- Publish membership since, patronage history and equity as structured records, not a single first-match (`finance-plan.ts:654-680`).
- Expose a three-way comparison quote (dry run) so cash, equity and standing after each option are visible before commitment.
- Publish the default write-down, standing change and debt key once, with a stable id the UI can link.
- Define year-boundary settlement in the engine; the UI can only warn and surface `Settles in the new year`.
- Redaction: call and debt ids belong in disclosures; visible copy uses dollars, days and "capital call".

## Accessibility

- The three-way comparison is a semantic table with headers and a one-column-per-option fallback at 360 px; `Pay`, `Defer`, `Default` each carry a text description, not colour alone.
- Countdown is words ("due in 5 days") alongside the day number; reuse `countdownLabel` (`finance-desk.tsx:232-236`).
- Keyboard path card -> options -> confirm; Escape returns focus to the call card through the existing discard guard (`action-dialog.tsx:446-463`).
- Money and equity use `tabular-nums` and separators; `equity` and `write-down` get one-sentence glossary tooltips (`glossary.ts` pattern).
- Reduced motion removes the card transition but keeps the state change; global reduced-motion seed at `global.css:216`.
- At 360 px the comparison stacks; `Pay` and `Defer` keep 44 px targets; axe clean with the options sheet open.

## Player mental model and learnability

- **Prerequisites:** a co-op is a shared business; membership brings patronage and obligations.
- **Likely misconception:** a capital call is optional or another loan. It is an equity obligation; default writes down equity and docks standing, and the card must say so before the due day.
- **First success:** read one call, pay it, and see equity and cash update with a receipt.
- **Teaching order:** membership and equity, call and notice, pay vs defer, default consequence, year boundary.
- **Safe practice:** a small first call with enough cash and deferrals to compare all three options; no co-op tutorial exists today.

## Usability risks

- **Ignoring the call until the due day** - prevention: a pinned call with countdown and deferral count; recovery: the default receipt shows a repay path.
- **Deferring without noticing the new date** - prevention: the deferral sheet shows new due day and count left; recovery: the card updates and warns near the year boundary.
- **Paying twice** - prevention: a closed call id is refused (`language.ts:392` pattern); recovery: link the read-only receipt.
- **Trust risk - an absent equity or deferral count read as zero** - prevention: `Not reported` is already used in the panel (`finance-desk.tsx:1346-1377`) and deferrals are words; recovery: `View history` shows last settled values.
- **Disabled `Defer` with no visible reason** - prevention: when deferrals are used, the button reads `No deferrals left` on its face; recovery: the options sheet explains Pay and Default.
- **Default styled as a shortcut** - prevention: the comparison shows equity and standing after default; recovery: the receipt lists debt and repayment.

## Emotional experience and pacing

- **Before:** member pride, then a jolt at the call.
- **During:** weighing pay, defer and default with real numbers; decision surfaces stay at level 1 (`juice.ts:11-16`).
- **After:** relief at paying; resolve after a default.
- **Peak and ending:** the three-way comparison is the peak; the receipt is the ending. Remove the feeling that default is a free option.

## Juice and feedback moments

- **Call arrives** (level 2): a formal notice pins with amount and due day; reduced motion: static notice; sound: none.
- **Comparison sheet** (level 1): three columns show cash, due day, equity and standing after; reduced motion: same; sound: none.
- **Payment** (level 2): the call closes and the receipt stamps; reduced motion: instant; sound: none.
- **Default** (level 1): write-down and standing appear in one receipt; reduced motion: same; sound: none.

## Open questions

- Does the `10% of your equity` explanation make the call feel fair?
- Are three deferrals the right cap, or does the count itself teach the lesson?
- How close to day 365 should the year-boundary warning appear, and who owns that settlement?

## Acceptance criteria

- [ ] A student can pay or defer a call without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Outcomes appear in the journal/inbox and are inspectable.
- [ ] A student can explain what a capital call is and how it differs from a loan.
- [ ] Amount, due day and remaining deferrals are always visible on the card.
- [ ] Deferral is a bounded action that records a reason and new due day.
- [ ] Default shows equity write-down, standing hit and debt in one receipt.
- [ ] Only one call exists per year and it cannot be paid or deferred twice.
- [ ] A year-end call has a visible safe settlement path.
- [ ] The AI cockpit can follow the call from issue to settlement.
- [ ] Payment is bounded, defaults to full and shows cash after.
- [ ] The three-way comparison is shown before any commitment.
- [ ] Missing figures read `Not reported`, never zero; at 360 px the comparison does not overflow and axe is clean.
- [ ] A test would fail if paying a closed call were allowed or deferrals rendered as `0`.

## Core dependencies (out of scope)

- Call percentage, deferral cap, write-down share and standing penalties are engine-owned.
- The day-30 issue, due-day settlement and year-boundary behaviour live in the Night system; the UI can only warn.
- One authoritative call id per year and a second-call guard are engine state.
- Deferral must be a real engine action with a persisted count, or the UI can only show that it is unavailable.
- The default's debt key and equity effect must be published as one settled record.
