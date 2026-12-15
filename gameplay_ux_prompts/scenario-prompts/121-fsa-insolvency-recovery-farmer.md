# FSA insolvency-recovery farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md`. Focus: the Guided Farm experience of a farm that reaches a terminal FSA settlement once.

## Player fantasy

You are the one who has to face the books. The season has gone against you, and now the farm's future is a stack of obligations, a priority order and a single settlement. You want to feel something rare in games: *dignity in a hard ending* - understanding exactly who is owed what, making the choices that remain, and reaching a terminal outcome you could explain to another farmer without shame.

## Goals

- **See the truth**: cash, payables, secured debt, FSA obligations and unsecured debt, with the days of runway and the trigger conditions that are already met.
- **Reach the trigger honestly**: insolvency comes from documented cash and payable conditions, never a button that simply declares it.
- **Understand priority**: who is paid first - secured, then FSA, then unsecured - and why.
- **See one recovery**: a single recovery amount, its source lines, and the terminal payout it feeds.
- **Discharge once**: eligible debt is cleared exactly once and the ledger balances.
- **Accept the freeze**: after the terminal settlement, no action revives the run - and the game says so plainly.
- **Learn from it**: a plain-language recap of the decisive days, with what would have changed the outcome, framed as a lesson and not a scold.

## Where it appears

- **Guided Farm:** a Distress card on the Finance desk; an FSA readout with obligations and election day; a Settlement screen with Priority, Recovery, Discharge and Recap tabs; a persistent terminal banner; journal lines and inbox notices.
- **Manual:** the finance and program tool groups with entity pickers for obligations and settlement - brief here.
- **AI cockpit:** a run view showing the trigger evidence, the settlement computation and the terminal state - brief here.

## Core loop

1. **Notice** the Distress card: cash on hand, payables due, secured and FSA balances, days of runway, and which trigger conditions are met.
2. **Choose** what remains: sell an asset, seek FSA support, restructure, or keep operating toward the settlement.
3. **Confirm** after a preview that names the effect on cash, the priority pool, and how close the trigger comes - with every projection labelled as an estimate.
4. **See** the ledger update, the runway shorten, and the priority order change.
5. **At the end**, read the settlement, the discharge and the recap; the run closes with a clear terminal state.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Review the FSA readout | Finance > FSA | Program | Shows obligations, support status and the election day |
| Check distress | Finance > Distress | - | Lists the trigger conditions, which are met, and the evidence for each |
| Sell an asset | Assets | Asset, buyer | Converts an asset to cash and changes the priority pool |
| Request support | FSA > Support | Program, form | Records the request and posts its outcome |
| Enter the terminal settlement | Distress > Settle | Confirmation | Runs the liquidation priority, the recovery and the discharge once |
| Read the waterfall | Settlement > Priority | - | Orders secured, FSA and unsecured claims with amounts |
| Read the receipt | Settlement | - | Separates recovery, priority payments, discharge and ending cash |
| Review the recap | Settlement > Recap | - | A timeline of the decisive days, in plain language |

- Obligation and buyer fields are pickers with the amount and class beside the name ("Operating loan - secured - $48,000"), never typed ids; asset-sale quantities are bounded by the asset's holding, and every money display uses a $ unit with tabular figures and full cents. The settlement confirmation is a typed or held confirmation with no default value, and the recap year selector is bounded to the years this run has lived.

## Screens and panels

- **Distress header (always visible):** cash, payables, secured, FSA and unsecured balances, runway in days, and a trigger status chip.
- **Trigger checklist:** each documented condition with met / not met and the evidence behind it - never a single opaque "bankrupt" flag.
- **FSA readout:** obligations, support status and the election day, with a plain explanation of what the program can and cannot do.
- **Priority waterfall:** one band per creditor class - secured, FSA, unsecured - with the amount claimed and the amount paid.
- **Recovery panel:** the single recovery amount, its source lines, and the terminal payout it feeds; a range is labelled as an estimate until settlement.
- **Discharge panel:** eligible debts, what was cleared and what remains, each with a source.
- **Terminal banner:** "This run has ended on day 214. No further actions are available." with a link to the recap.
- **Recap:** a dated timeline of the decisive decisions, and "what would have changed it" stated as a possibility, not a judgement.
- **Empty state:** "No distress recorded. The FSA readout shows the obligations this farm is carrying."

## Feedback and consequences

- **Before commitment:** the priority order, an estimated recovery range, the debts expected to be discharged, the ending cash range, and the explicit warning that the run will end.
- **After commitment:** a settlement receipt, the terminal banner, and the recap - each line sourced.
- **Warnings:** a trigger condition approaching, a payment overdue, the FSA election day approaching, and the terminal state itself.
- **Never hide:** that the settlement happens once, that nothing works afterwards, the difference between an estimate and the settled recovery, or the reason a step is unavailable.
- **In-dialog receipt:** the terminal settlement ends on a receipt stage inside the dialog - recovery, priority payments, discharge, ending cash, and the terminal line "this run has ended" - that stays until dismissed and links to the recap, rather than closing into a toast.
- **Deal visible before commitment:** the settlement preview shows the priority order, the estimated recovery range, which debts would be discharged and the ending-cash range, all labelled estimates, plus an explicit "this ends the run" line above the confirmation field.

## Progression and unlocks

- **New player:** read the FSA statement and the Distress card - "Understand your obligations" -> "See what is still possible" -> "Reach a settlement you can explain".
- **Mid game:** asset sales, support requests, and watching the priority pool change.
- **Later:** the terminal settlement, the waterfall and the recap, then a fresh run informed by what the recap taught.

## Failure and recovery

- "The farm is not insolvent yet: 2 of 3 conditions are met. Missing: payables more than 30 days overdue." -> the checklist shows what remains and what can still be done.
- "This action is not available after the terminal settlement. The run has ended." -> open the recap.
- "A settlement has already been posted for this run. A second recovery cannot be collected." -> the receipt.
- "The settlement must follow from the farm's cash and payables, not from a declared reason." -> back to the Distress card.
- "The support election day passed on day 120." -> the FSA readout explains the program's window.
- "This settlement step is not available in this build." -> an honest unavailable state that names the missing capability; the game never simulates the step.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Paperwork is owner hours: the desk shows what a support request or a settlement costs in time.
- Obligations post at Night; the ledger shows each posting, so the runway is never a mystery.
- There is no automation for the settlement: it is a deliberate, confirmed act.

## Accessibility and comfort

- Full keyboard path: Finance desk -> Distress card -> tabs -> dialog -> confirm, with focus trapped and restored.
- No color-only state: met, due, overdue, settled and terminal each carry an icon and a word.
- Money always with a currency symbol and tabular figures; the waterfall has a table alternative.
- Neutral language throughout - no flashing red, no shaming copy, no "you failed" framing.
- Reduced motion removes the waterfall and count-up animation; the settled numbers remain.
- 8th-grade copy; "secured", "unsecured", "discharge" and "liquidation priority" are explained on first use.
- Keyboard path: Finance desk -> Distress card -> tab -> dialog -> confirmation field -> confirm, with Escape closing before the terminal step and focus returning to the card; after settlement, the terminal banner is the first thing focused on re-entry.
- At 360 px the Priority, Recovery, Discharge and Recap tabs stay one column and the waterfall renders as a labelled list per creditor band with no horizontal overflow; the confirmation field and buttons are 44 px targets, and each tab is axe-clean (no serious/critical violations) with the trigger-status chip's accessible name matching its visible words.

## Player mental model and learnability

- **Prerequisites:** debt has an order of priority; secured creditors are paid before unsecured ones; a settlement ends the run; a discharge clears eligible debt.
- **Likely misconception:** "Bankruptcy clears the debt and I keep playing." The confirmation must state that the run ends, and the terminal banner must persist afterwards.
- **First success:** reading the FSA statement and finally knowing who is owed what.
- **Teaching order:** read obligations, watch the trigger, try what remains, settle, read the waterfall, read the recap.
- **Safe practice:** practice mode; the settlement requires a typed or held confirmation; the recap offers a fresh run.

## Usability risks

- **The terminal outcome is a surprise** - prevention: the trigger checklist is visible for days before, and the confirm dialog says "this ends the run"; recovery: the recap and a restart.
- **The recovery is mistaken for cash in hand** - prevention: the receipt separates recovery, priority payments and ending cash; recovery: the waterfall shows where each dollar went.
- **The ending feels like shame** - prevention: neutral copy and a recap that treats the outcome as a case study; recovery: "what would have changed it" is offered as learning.
- **Trust risk: an estimated recovery is read as final** - prevention: the range is labelled as an estimate until the settlement posts; recovery: the receipt shows the settled figure beside it.
- **A settlement step is disabled with an invisible reason** - prevention: the greyed step names the cause ("not available in this build", "election day passed") in the row itself; recovery: the FSA readout or Distress card carries the next possible action.
- **The ending traps the player with no way out** - prevention: every dialog closes with Escape before the terminal step, and after settlement every path leads to the recap with a "start a fresh run" action; recovery: the terminal banner never blocks the recap from opening.

## Emotional experience and pacing

- **Before:** apprehension - the books are heavy.
- **During:** sober clarity, with a real sense of agency in what remains.
- **After:** acceptance and understanding; sometimes relief at a clean ending.
- **Peak and ending:** the priority waterfall is the peak; the recap is the ending. Remove shame, confusion and any feeling that the player was tricked.

## Juice and feedback moments

- **Trigger condition met** (level 1): a calm badge updates with the condition and its evidence; reduced motion: static badge; sound: none.
- **Priority waterfall settles** (level 2): each creditor band fills in order, one after another; reduced motion: the final table; sound: one low tone per band, opt-in.
- **Terminal receipt** (level 3): the settlement lines settle and the terminal banner appears; reduced motion: final numbers; sound: a quiet closing tone, opt-in.
- **Recap draws** (level 2): the decisive days appear on a timeline; reduced motion: a static list; sound: none.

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
