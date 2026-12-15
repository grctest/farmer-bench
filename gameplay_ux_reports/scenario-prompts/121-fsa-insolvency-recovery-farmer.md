# FSA insolvency recovery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - an Emergency credit card with a distress reason and a solvency-status verb exists on the Finance desk, the Settlement desk already has Priority, Recovery, Discharge and Recap tabs fed by real records, and the engine computes a terminal settlement, but there is no FSA readout, no trigger checklist with evidence, no typed-confirmation settlement flow, no terminal banner and no recap of decisive days after a settlement.

## What the prompt asks for

- A Distress card showing cash, payables, secured debt, FSA obligations, unsecured debt, days of runway and which trigger conditions are met.
- A trigger checklist where each documented condition is met / not met with its evidence - never one opaque "bankrupt" flag.
- An FSA readout: obligations, support status and the election day, with a plain explanation of what the program can and cannot do.
- One priority order (secured, then FSA, then unsecured) shown as a waterfall with claimed and paid amounts.
- One recovery amount with its source lines feeding the terminal payout, a range labelled estimate until settlement.
- A discharge panel listing eligible debts, what was cleared and what remains, each with a source.
- A terminal settlement entered once, with a typed or held confirmation and no default value, followed by a receipt.
- A terminal banner: "This run has ended on day 214. No further actions are available." with a link to the recap.
- A recap timeline of the decisive days and "what would have changed it", framed as a lesson, not a scold.
- Warnings for an approaching trigger, an overdue payment, the FSA election day and the terminal state; never hiding that the settlement happens once or that nothing works afterwards.
- Guided Farm surfaces plus the Manual finance and program tool groups, and an AI-cockpit run view of trigger evidence, the settlement computation and the terminal state.
- Neutral language throughout - no flashing red, no shaming copy - and 8th-grade explanations of secured, unsecured, discharge and liquidation priority on first use.
- Full keyboard path with focus trapped and restored; after settlement the terminal banner is focused on re-entry; the confirmation field and buttons are 44 px targets and each tab is axe-clean at 360 px with no horizontal overflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress card with runway and balances | partial | partial | partial | Emergency credit card shows a distress chip and cash short (`finance-desk.tsx:412`, `:475`); no runway or payables/FSA/secured breakdown |
| Trigger checklist with evidence | no | partial | partial | Only a `distressReason` string in the credit slice (`finance-plan.ts:886`); no checklist, no per-condition evidence |
| FSA readout with election day | no | partial | partial | `get_fsa_payment` exists as a tool (`finance.ts:1817`); no FSA panel, no election day on any surface |
| Priority waterfall with claimed/paid | partial | partial | partial | Settlement Priority tab from records (`settlement-desk.tsx:632`) over `settlement-plan.ts:268`; empty until an insolvency event (`settlement-desk.tsx:635`) |
| Recovery panel with source lines | partial | partial | partial | Recovery tab (`settlement-desk.tsx:659`) over `recoveryRows` (`settlement-plan.ts:301`); no estimate range label |
| Discharge panel with source per debt | partial | partial | partial | Discharge tab (`settlement-desk.tsx:683`) over `dischargePlan` (`settlement-plan.ts:329`); no settled-vs-remaining source split |
| Terminal settlement with typed confirmation | no | partial | no | `get_insolvency_status` is read-only (`finance.ts:1770`); no settlement tool is exposed, and no action carries a typed gate |
| Terminal banner and post-run lock | no | no | no | No banner component; the only terminal wording is the default receipt note (`finance-desk.tsx:687`) and `BANKRUPT` copy (`language.ts:45`) |
| Recap of decisive days + "what would have changed" | partial | partial | partial | Settlement Recap tab (`settlement-desk.tsx:706`) summarizes obligations/resources; `season-recap.tsx` gives a season ending but no decision timeline |
| Warnings: trigger, overdue, election day, terminal | partial | partial | partial | Loan due/default chips (`finance-desk.tsx:533`); no election-day or trigger warning |
| Solvency status readable | partial | yes | partial | "View solvency status" opens the read-only tool (`finance-desk.tsx:518`); the KPI row shows the engine reason (`office-dialog.tsx:318`) and Integrity repeats it (`integrity-desk.tsx:582`) |
| Neutral language and glossary | partial | partial | partial | `BANKRUPT` copy is neutral (`language.ts:45`); secured/unsecured/discharge are not in the glossary |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Distress card as the prompt defines it: the emergency-credit card appears only when cash is short and shows one reason string, not a runway or a balance stack (`finance-desk.tsx:475`).
- The trigger conditions are never listed. `distressReason` is a single string in the slice (`finance-plan.ts:886`) and the UI prints it title-cased.
- No FSA readout exists. `get_fsa_payment` is a tool with no panel, and the election day never appears (`finance.ts:1817`).
- The Settlement tabs are record-driven and honest, but they open empty until an insolvency event exists (`settlement-desk.tsx:635`), with no explanation of what will fill them.
- There is no settlement verb in the action catalog and therefore no typed confirmation, no "this ends the run" line and no in-dialog receipt for a terminal settlement (`action-catalog.ts:2475` lists irreversible tools and none is a settlement).
- No terminal banner exists, so after a bankruptcy the player is not told plainly that the run has ended.
- The recap is an obligations/resources summary, not a dated timeline of decisive days with counterfactuals (`settlement-desk.tsx:706`).
- No warning fires for an approaching trigger or the FSA election day; only loan due dates and defaults surface (`finance-desk.tsx:533`).
- The emergency-credit copy says a defaulted run is terminal (`finance-desk.tsx:687`) but offers no path to the settlement or recap.
- No glossary entries for secured, unsecured, discharge or liquidation priority (130 entries; none).

## Proposed UX

- Add a **Distress card** to the Finance desk header: cash, payables, secured, FSA and unsecured balances, runway in days and a trigger-status chip. It is calm and always readable; red is never the only signal.
- Open an **FSA settlement** dialog with Priority, Recovery, Discharge and Recap tabs, reusing the Settlement desk's record readers instead of duplicating them.
- Put a **trigger checklist** first: each condition with met / not met, its evidence line and a link to the record that proves it. The settle button is disabled with the missing condition named on its face.
- Add an **FSA readout** panel: obligations, support status, election day and a plain paragraph on what the program can and cannot do.
- Make the settlement a deliberate act: a preview showing the priority order, an estimated recovery range, expected discharges and an ending-cash range, all labelled estimate, plus an explicit "This ends the run" line above a typed confirmation field with no default.
- End the settlement in an **in-dialog receipt**: recovery, priority payments, discharge, ending cash and the terminal line, with a link to the recap; the dialog stays until dismissed.
- Show a persistent **terminal banner** afterwards, focused on re-entry, that never blocks the recap and offers "Start a fresh run".
- Make the **recap** a dated timeline of decisive days, each row linking to the journal entry, with "what would have changed it" phrased as possibility, not judgement.
- Denials are cards: not insolvent yet → checklist; action after settlement → recap; second settlement → receipt; support window passed → FSA readout.
- Empty state: "No distress recorded. The FSA readout shows the obligations this farm is carrying."
- Progressive disclosure: header always; tabs in the dialog; raw finance and program forms stay in Manual.

## Data and server needs

- Project a typed distress slice: cashCents, payablesCents, securedCents, fsaCents, unsecuredCents, runwayDays, trigger conditions with met flags and evidence references.
- Expose the FSA obligation and election data already read by `get_fsa_payment` (`finance.ts:1817`) as a TurnContext slice, not only a tool result.
- Project priority, recovery, discharge and recap rows from the same settlement computation the read-only status tool uses (`finance.ts:1770`), with an explicit `estimated` flag on the recovery range.
- Expose a settlement action or state plainly that the terminal settlement is not available in this build; the UI must never simulate it.
- Add a terminal flag and day to the session view so the banner and the post-run lock are data-driven.
- Link recap rows to journal entries and inbox records so the timeline is inspectable.
- Keep `redactSeeds` in force: obligation amounts are player-facing; internal reason codes stay in a disclosure.

## Accessibility

- Full keyboard path: Finance desk → Distress card → tab → dialog → confirmation field → confirm, with focus trapped and restored (`action-dialog.tsx:217`).
- No colour-only state: met, due, overdue, settled and terminal each carry an icon and a word.
- Money always carries `$` and tabular figures, with full cents in the waterfall; the waterfall has a table alternative.
- Neutral language throughout - no flashing red, no shaming copy, no "you failed" framing.
- Reduced motion removes the waterfall and count-up animation; settled numbers remain.
- 8th-grade copy; secured, unsecured, discharge and liquidation priority explained on first use.
- At 360 px the four tabs stay one column and the waterfall renders as a labelled list per creditor band with no horizontal overflow; the confirmation field and buttons are 44 px targets, and each tab is axe-clean (no serious/critical violations) with the trigger chip's accessible name matching its visible words.

## Player mental model and learnability

- **Prerequisites:** debt has an order of priority; secured creditors are paid before unsecured ones; a settlement ends the run; a discharge clears eligible debt.
- **Likely misconception:** "Bankruptcy clears the debt and I keep playing." The confirmation must state that the run ends, and the terminal banner must persist afterwards.
- **First success:** reading the FSA statement and finally knowing who is owed what.
- **Teaching order:** read obligations → watch the trigger → try what remains → settle → read the waterfall → read the recap.
- **Safe practice:** practice mode; the settlement requires a typed or held confirmation; the recap offers a fresh run.

## Usability risks

- **The terminal outcome is a surprise** - prevention: the trigger checklist is visible for days before, and the confirm says "this ends the run"; recovery: the recap and a restart.
- **The recovery is mistaken for cash in hand** - prevention: the receipt separates recovery, priority payments and ending cash; recovery: the waterfall shows where each dollar went.
- **Trust risk: an estimated recovery is read as final** - prevention: the range is labelled estimate until the settlement posts; recovery: the receipt shows the settled figure beside it.
- **The ending traps the player with no way out** - prevention: every dialog closes with Escape before the terminal step, and afterwards every path leads to the recap; recovery: the terminal banner never blocks the recap.

## Emotional experience and pacing

- **Before:** apprehension - the books are heavy.
- **During:** sober clarity, with a real sense of agency in what remains.
- **After:** acceptance and understanding; sometimes relief at a clean ending.
- **Peak and ending:** the priority waterfall is the peak; the recap is the ending. Remove shame, confusion and any feeling that the player was tricked.

## Juice and feedback moments

- **Trigger condition met** (level 1): a calm badge updates with the condition and its evidence; reduced motion: static badge; sound: none.
- **Priority waterfall settles** (level 2): each creditor band fills in order; reduced motion: the final table; sound: one low tone per band, opt-in.
- **Terminal receipt** (level 3, milestone): the settlement lines settle and the terminal banner appears; reduced motion: final numbers; sound: a quiet closing tone, opt-in.
- **Recap draws** (level 2): decisive days appear on a timeline; reduced motion: a static list; sound: none.

## Open questions

- Should a student be able to avoid insolvency entirely, or is this scenario always terminal by design?
- How much of the priority and discharge process should be explained before the settlement versus in the recap?
- Does a fresh run preserve the previous recap so the lesson carries forward?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The trigger checklist names each condition, its status and its evidence.
- [ ] The priority waterfall orders secured, FSA and unsecured claims with amounts.
- [ ] The settlement preview states that the run will end and shows an estimated recovery labelled as an estimate.
- [ ] Exactly one settlement posts; a second attempt is refused with a link to the receipt.
- [ ] After settlement, every action returns the terminal state and the banner stays visible.
- [ ] The receipt separates recovery, priority payments, discharge and ending cash.
- [ ] The recap is plain-language, dated and non-judgemental.
- [ ] Any settlement step with no engine tool shows an honest unavailable state.
- [ ] No raw tool name, JSON or obligation id appears on a player surface; obligation pickers show human names with amount and class.
- [ ] Every money figure is unit-labelled ($) with tabular figures, and the recovery range stays labelled an estimate until the settlement posts.
- [ ] The settlement dialog shows current state (trigger checklist, priority pool) next to the choice, the deal before commitment, and ends in an in-dialog receipt.
- [ ] The Settlement screen is reachable at 360 px with no horizontal overflow, axe-clean, and the confirmation field has no default value.
- [ ] A test names the behaviour: a second settlement attempt is refused with a link to the receipt, and the waterfall orders secured, FSA and unsecured with amounts.

## Core dependencies (out of scope)

- Trigger conditions, liquidation priority, recovery and debt discharge are engine authority.
- The terminal settlement posting, ledger balance and NAV are engine-owned.
- FSA program rules, election dates and support eligibility are catalog and engine truth.
- The settlement helpers are not all provider-visible today; where a step has no tool, the UI must say so rather than simulate it.
