# FSA insolvency-recovery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Finance desk exposes a `get_insolvency_status` action (`src/_astro/src/components/game/finance-desk.tsx:436`), a bankruptcy reason on the ledger slice (`src/_elysia/app/src/protocol.ts:1836-1847`), an obligations list with an explicit "~ = estimate · plain = settled" rule (`src/_astro/src/components/game/finance-desk.tsx:852`, `:1670`, `:1680-1687`), and a Settlement desk with Priority, Discharge and Recap tabs whose empty states are refreshingly honest: "Priority order is not reported until an insolvency event exists" (`src/_astro/src/components/game/settlement-desk.tsx:656-740`). What is absent is the terminal flow itself: a trigger checklist with evidence per condition, an FSA readout with an election day, a priority waterfall with claimed/paid amounts, a single recovery amount with source lines, a typed/held confirmation that says "this ends the run", a persistent terminal banner and a non-judgemental dated recap. The engine codes for insolvency settlement are not present in the player language layer.

## What the prompt asks for

- See the truth: cash, payables, secured debt, FSA obligations and unsecured debt, with days of runway and met trigger conditions.
- Reach the trigger from documented cash and payable conditions, never a button that declares bankruptcy.
- Understand priority: secured, then FSA, then unsecured, and why.
- See one recovery amount, its source lines and the terminal payout it feeds.
- Discharge eligible debt exactly once and balance the ledger.
- Accept the freeze: after the terminal settlement nothing revives the run, and the game says so plainly.
- Learn from a plain-language recap of decisive days without a scold.
- A Distress card on Finance, an FSA readout and a Settlement screen with Priority, Recovery, Discharge and Recap tabs, plus a persistent terminal banner and journal/inbox lines.
- A settlement preview with priority order, estimated recovery range, debts discharged, ending-cash range and an explicit "this ends the run" line above a typed confirmation.
- An in-dialog receipt with recovery, priority payments, discharge, ending cash and the terminal line, linking to the recap.
- Pickers with amount and class beside the name, bounded money with $ units and tabular figures, and a recap year selector bounded to years the run lived.
- Neutral copy, no flashing red, keyboard path with Escape before the terminal step, 360 px waterfall as a labelled list, 44 px targets and axe-clean tabs.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic records, tool actions or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Insolvency status action | partial | partial | no | `get_insolvency_status` action identified (`src/_astro/src/components/game/finance-desk.tsx:436`) |
| Bankruptcy reason on wire | partial | no | no | `bankruptcyReason` on ledger slice (`src/_elysia/app/src/protocol.ts:1844-1845`) |
| Distress header with runway and balances | no | no | no | Obligations exist (`src/_astro/src/components/game/finance-desk.tsx:852`, `:1680-1687`) but no cash/payable runway header |
| Trigger checklist with evidence | no | no | no | No trigger projection; only generic `BANKRUPT` copy (`src/_astro/src/game/language.ts:50`) |
| FSA readout with election day | no | no | no | FSA codes exist for payments/documents (`src/_astro/src/game/language.ts:612-618`), not for a program readout |
| Priority waterfall with claimed/paid | partial | no | no | `priorityStack(records)` and "Liquidation priority" panel (`src/_astro/src/components/game/settlement-desk.tsx:220`, `:656-663`) |
| Recovery amount with source lines | no | no | no | No recovery slice; `settlementRecap` reads generic records (`src/_astro/src/components/game/settlement-desk.tsx:223`) |
| Discharge once | partial | no | no | "No discharge steps are reported until a settlement is posted." (`src/_astro/src/components/game/settlement-desk.tsx:707-715`) |
| Terminal banner / run freeze | no | no | no | Session status includes `completed`/`failed` (`src/_elysia/app/src/protocol.ts:1072-1085`) but no terminal banner in game UI |
| Typed/held confirmation with "this ends the run" | no | no | no | Generic confirmation exists (`src/_astro/src/components/game/action-dialog.tsx:832-846`), no terminal wording |
| In-dialog receipt | partial | no | no | Generic receipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`) |
| Recap with decisive days | partial | no | no | "No settlement recap is available until obligations or resources..." (`src/_astro/src/components/game/settlement-desk.tsx:731-740`) |
| Estimate vs settled labelling | yes | no | no | "~ = estimate · plain = settled" (`src/_astro/src/components/game/finance-desk.tsx:1670`) |
| Empty / honest states | yes | no | no | Three explicit "not reported until..." states (`src/_astro/src/components/game/settlement-desk.tsx:658-740`) |

## Gaps

- No trigger checklist: the insolvency condition and its evidence are not projected, so the run can arrive at a terminal state without a visible countdown (`src/_astro/src/game/language.ts:50`).
- No FSA program slice; `FSA_*` codes in `language.ts:612-618` cover payments and documents, not obligations, support status or an election day.
- `priorityStack`, `dischargePlan` and `settlementRecap` parse generic `EntityRecordView` rows (`src/_astro/src/components/game/settlement-desk.tsx:220-223`), so no claimed-versus-paid amount, recovery source line or dated recap is guaranteed.
- No terminal banner or post-settlement freeze; the game can show a generic `completed`/`failed` status but says nothing about "no further actions available".
- No typed/held confirmation with no default value; the generic dialog's destructive confirmation (`src/_astro/src/components/game/action-dialog.tsx:832-846`) does not tell the player the run ends.
- No settlement receipt separating recovery, priority payments, discharge and ending cash.
- The waterfall is an `<ol>` of records (`src/_astro/src/components/game/settlement-desk.tsx:663-663`), not a per-class band with claimed and paid amounts.
- No plan for "what would have changed it"; `settlementRecap` is generic (`src/_astro/src/components/game/settlement-desk.tsx:223`).
- No "already settled" refusal linking back to the receipt, and no unavailable state for steps the engine does not expose.

## Proposed UX

- Reuse the **Finance desk** shell for a **Distress card**: cash, payables, secured/FSA/unsecured balances, days of runway and a trigger checklist where each row names the condition, met/not met and the evidence. A `get_insolvency_status` refresh re-reads the engine; the UI never declares insolvency itself.
- **FSA readout** on the same desk: obligations with amount and class beside human names, support status and election day, and plain copy about what the program can and cannot do. An `FSA support` action opens the shared action dialog with a preview of cost and the resulting obligation line.
- **Settlement screen** using the existing `workspace-tabs.tsx` tabs (Priority, Recovery, Discharge, Recap), backed by typed slices rather than generic records:
  - Priority: one band per creditor class with claimed and paid amounts and the reason for the order.
  - Recovery: the single recovery amount with source lines, labelled *estimate* until settlement.
  - Discharge: eligible debts, cleared/remaining and what retires them, shown once.
  - Recap: a dated, non-judgemental timeline with "what would have changed it" as a possibility.
- **Settlement preview**: show priority order, estimated recovery range, debts discharged, ending-cash range and an explicit "this ends the run" line above a typed or held confirmation with no default. Every number is bounded, $ unit-labelled and tabular.
- **Terminal receipt**: stay in-dialog after confirmation with recovery, priority payments, discharge, ending cash and "this run has ended"; a link opens the recap. Reuse `ReceiptStage`, `ReceiptSeal` and `aria-live="polite"` from `action-dialog.tsx:1043-1082`.
- **Terminal banner**: persistent on every subsequent screen, "This run has ended on day 214. No further actions are available.", with `View recap` and `Start a fresh run`. The banner never blocks the recap; keyboard focus moves to it on re-entry.
- **Refusals**: a second settlement attempt returns "A settlement has already been posted for this run" with a link to the receipt; unavailable steps say "not available in this build" on the row itself. Reuse `SaleGateBanner` as the pattern for on-face reasons.
- No new desk beyond the Settlement screen the prompt requires; journal, inbox, Records and the shared dialog carry the rest.

## Data and server needs

- Add typed `DistressView`, `FsaReadoutView`, `TriggerConditionView`, `PriorityBandView`, `RecoveryView`, `DischargeView` and `SettlementReceiptView` to `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`).
- Publish each trigger condition with status, evidence and the day it became true; publish a recovery range with an `estimate` flag until the terminal posting.
- Publish the liquidation waterfall with claimed and paid amounts per class, the single recovery with source lines, and discharged/remaining debts with reasons.
- Publish an `alreadySettled` flag and a terminal-state flag with the end day, so the UI can freeze actions and show the banner without guessing.
- Publish the recap as dated decision→outcome rows with a non-judgemental "what would have changed it" possibility.
- Redaction: obligation ids stay internal; human labels carry amount and class. Scoring and terminal authority stay engine-owned.

## Accessibility

- Full keyboard path: Finance desk → Distress card → tab → dialog → confirmation field → confirm, with Escape closing before the terminal step and focus returning to the card; after settlement the terminal banner is first focused on re-entry.
- No colour-only state: met, due, overdue, settled and terminal each carry an icon and a word; no flashing red or shaming copy.
- Money always with $ and tabular figures; the waterfall has a table/list alternative and reads as a labelled list at 360 px.
- Reduced motion removes the waterfall and count-up animations; settled numbers remain (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for secured, unsecured, discharge and liquidation priority via the glossary.
- The confirmation field has no default value and both it and the buttons are 44 px targets; each tab is axe-clean with the trigger-status chip's accessible name matching its visible words.

## Player mental model and learnability

- **Prerequisites:** debt has an order of priority; secured creditors are paid before unsecured ones; a settlement ends the run; a discharge clears eligible debt.
- **Likely misconception:** "bankruptcy clears the debt and I keep playing." The confirmation must state the run ends and the terminal banner must persist.
- **First success:** reading the FSA statement and finally knowing who is owed what.
- **Teaching order:** read obligations → watch the trigger → try what remains → settle → read the waterfall → read the recap.
- **Safe practice:** practice mode; the settlement requires typed/held confirmation and the recap offers a fresh run.

## Usability risks

- **The terminal outcome is a surprise** - prevention: trigger checklist visible for days and a confirm saying "this ends the run"; recovery: the recap and restart.
- **The recovery is mistaken for cash in hand** - prevention: the receipt separates recovery, priority payments and ending cash; recovery: the waterfall shows where each dollar went.
- **The ending feels like shame** - prevention: neutral copy and a case-study recap; recovery: "what would have changed it" as learning.
- **Trust risk - an estimated recovery is read as final** - prevention: range labelled estimate until settlement; recovery: the receipt shows the settled figure beside it (`src/_astro/src/components/game/finance-desk.tsx:1670`).
- **A settlement step is disabled with an invisible reason** - prevention: the greyed row names "not available in this build" or "election day passed"; recovery: the FSA readout/Distress card carries the next action.
- **The ending traps the player** - prevention: every dialog closes with Escape before the terminal step and all paths lead to the recap with a fresh-run action; recovery: the banner never blocks the recap.

## Emotional experience and pacing

- **Before:** apprehension - the books are heavy.
- **During:** sober clarity, with real agency in what remains.
- **After:** acceptance and understanding; sometimes relief at a clean ending.
- **Peak and ending:** the priority waterfall is the peak; the recap is the ending. Remove shame, confusion and any feeling that the player was tricked.

## Juice and feedback moments

- **Trigger condition met** (level 1): a calm badge updates with the condition and evidence; reduced motion: static badge; sound: none.
- **Priority waterfall settles** (level 2): each creditor band fills in order; reduced motion: final table; sound: one low tone per band, opt-in.
- **Terminal receipt** (level 3): settlement lines settle and the terminal banner appears; reduced motion: final numbers; sound: a quiet closing tone, opt-in.
- **Recap draws** (level 2): decisive days appear on a timeline; reduced motion: static list; sound: none.
- No celebration plays on bankruptcy; the tone is neutral and the ceremony is a closing, not a win.

## Open questions

- Should a student be able to avoid insolvency entirely, or is this scenario always terminal by design?
- How much of priority and discharge should be explained before the settlement versus in the recap?
- Does a fresh run preserve the previous recap so the lesson carries forward?
- Can the engine publish per-condition trigger evidence, or will the checklist have to stay an honest "not reported" line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The trigger checklist names each condition, its status and its evidence.
- [ ] The priority waterfall orders secured, FSA and unsecured claims with amounts.
- [ ] The settlement preview states the run will end and shows an estimated recovery labelled as an estimate.
- [ ] Exactly one settlement posts; a second attempt is refused with a link to the receipt.
- [ ] After settlement every action returns the terminal state and the banner stays visible.
- [ ] The receipt separates recovery, priority payments, discharge and ending cash; the recap is plain, dated and non-judgemental.
- [ ] No raw tool name, JSON or obligation id appears; pickers show human names with amount and class.
- [ ] Money is $ unit-labelled and tabular; the recovery range stays labelled estimate until posting; the confirmation has no default.
- [ ] The Settlement screen is axe-clean at 360 px with no horizontal overflow.
- [ ] A test names a refused second settlement and a waterfall ordering secured, FSA and unsecured with amounts.

## Core dependencies (out of scope)

- Trigger conditions, liquidation priority, recovery and debt discharge are engine authority.
- The terminal settlement posting, ledger balance and NAV are engine-owned.
- FSA program rules, election dates and support eligibility are catalog and engine truth.
- Settlement helpers are not all provider-visible today; where a step has no tool the UI says so rather than simulating it.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
