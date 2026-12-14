# FSA insolvency-recovery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already computes the trigger, the liquidation priority, the single recovery and the discharge, and the Settlement desk now has Priority, Recovery, Discharge and Recap tabs with honest empty states, but the live game has no Distress card, trigger checklist, FSA readout, estimated recovery range, terminal banner or one-time settlement confirmation, and the Settlement tabs derive from generic records rather than the engine's settlement.

## What the prompt asks for

- See the truth: cash, payables, secured debt, FSA obligations and unsecured debt, with days of runway and the trigger conditions already met.
- Reach the trigger honestly: insolvency comes from documented cash and payable conditions, never a button that declares it.
- Understand priority: who is paid first - secured, then FSA, then unsecured - and why.
- See one recovery: a single recovery amount, its source lines and the terminal payout it feeds.
- Discharge once: eligible debt is cleared exactly once and the ledger balances.
- Accept the freeze: after the terminal settlement no action revives the run, and the game says so plainly.
- Learn from it: a plain-language recap of the decisive days, with what would have changed the outcome, framed as a lesson and not a scold.
- A Distress card, an FSA readout with election day, a Settlement screen with Priority, Recovery, Discharge and Recap tabs, a persistent terminal banner, journal and inbox notices, warnings, and a neutral accessible presentation with estimate-versus-settled labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distress card with cash, payables, runway and trigger chip | partial | partial | partial | `finance-desk.tsx:480-512` chips cash/debt/NAV/operating line/nearest deadline; `233-241` Debt/NAV and collateral gauges; no payables, runway or trigger chip |
| Trigger checklist with evidence | no | partial | no | `bankruptcyReason` lists five conditions (`scoring.ts:1817-1836`); the forced-window deadline surfaces only as a generic deadline (`scoring.ts:1859-1900`, `finance-desk.tsx:1020-1045`); no checklist |
| FSA readout with obligations and election day | partial | partial | no | FSA election, acreage and payment deadlines are emitted (`observe-alerts.ts:900-935`) and listed in Obligations; `get_fsa_payment` is a specialist tool (`finance.ts:1704`); `programs-desk.tsx:444-708` lists program records |
| Priority waterfall | partial | partial | no | `settlement-desk.tsx:599-625` Priority tab from `priorityStack` (`settlement-plan.ts:268-295`); derived from records, not the engine settlement; no FSA claimant band |
| Recovery panel with one amount, source lines and range | partial | partial | no | `settlement-desk.tsx:626-649` Recovery tab; `recoveryRows` (`settlement-plan.ts:301-323`); no estimate range, no payout, no settled marker |
| Discharge panel | partial | partial | no | `settlement-desk.tsx:650-672`; `dischargePlan` reads reported fields (`settlement-plan.ts:329-364`); no second-recovery refusal |
| Terminal banner and run lock | no | no | no | `GameScreen.tsx:759` shows the raw session status badge; `BANKRUPT` blocks calls in `runner/dispatcher.ts:1206-1218`; no banner, explanation or recap link |
| One-time settlement confirmation | no | no | no | No settlement action exists; the engine posts it in the attempt manifest (`season/attempt.ts:155-186`, `554-572`); `get_insolvency_status` is read-only (`finance.ts:1657`) |
| Recap of decisive days with "what would have changed it" | partial | partial | no | `settlement-desk.tsx:673-720` Recap is obligations versus resources; `season-recap.tsx:86-152` is score and money, not a dated insolvency timeline |
| Estimate versus settled recovery | no | no | no | No component labels a range as an estimate; `terminalSettlementPayout` returns a settled payout and insolvency object (`scoring.ts:1731-1786`) |
| Honest unavailable step | partial | partial | no | Empty states say "not reported until an insolvency event exists" (`settlement-desk.tsx:602-605`, `653-656`); no per-step "not available in this build" |
| Neutral accessible presentation | partial | partial | no | Money is tabular and statuses are words; the terminal state has no neutral explanation, and the Priority/Covenant badges rely on uppercase colour variants (`finance-desk.tsx:174-189`) |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- No Distress surface projects the live conditions: `insolventDays`, `negativeCashDays`, `defaultedLoanId`, `mandatoryPaymentFailure` and the forced-liquidation haircut exist in engine state (`scoring.ts:1817-1836`, `1859-1900`) but only a deadline line reaches the dashboard.
- `get_insolvency_status` returns `insolvent`, `reason`, `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` and `advisoryOnly` (`finance.ts:1657-1700`), and no desk calls or renders it; the Money desk's action filter does not even match the tool name (`finance-desk.tsx:43-44`).
- The Settlement desk's four tabs are useful but read from entity records with regexes (`settlement-plan.ts:71-207`), so they can show a creditor band or a discharge step only if some record happens to carry the matching field; they cannot show the engine's actual `liquidationOrder`, `recoveredCents`, `dischargedCents` or `payoutCents`.
- No trigger checklist with met/not met and evidence; no FSA obligations readout; no election-day explainer beyond a deadline row.
- No estimated recovery range before settlement, and no settled figure beside it afterwards.
- No terminal banner, no "this ends the run" confirmation, no link to the recap, and no per-action terminal response in the UI.
- No second-settlement refusal linked to a receipt; the engine blocks post-terminal calls with `BANKRUPT` (`runner/dispatcher.ts:1206-1218`) but the player sees a bare code.
- The recap is generic and does not date the decisive decisions or state what would have changed the outcome.
- `get_insolvency_status` is advisory and neutral while solvent (`finance.ts:1657-1690`), which is exactly the quiet early state the Distress card should show - but nothing does.

## Proposed UX

- **Distress card (Finance desk, above Obligations):** a compact header with cash, payables due, secured, FSA and unsecured balances, runway in days, and a trigger chip ("1 of 3 conditions met") with an icon and word. While solvent it stays neutral and quiet ("No distress recorded"); the FSA section still lists the obligations carried.
- **FSA workspace:** opened from the Distress card, with tabs Priority, Recovery, Discharge and Recap, and a persistent FSA readout above them - obligations, support status and election day with one plain paragraph on what the program can and cannot do.
- **Trigger checklist:** each documented condition with met/not met, a badge, and the evidence line behind it (cash below zero for N days, payables more than 30 days overdue, a defaulted loan). Never one opaque "bankrupt" flag.
- **Priority waterfall:** one band per creditor class - secured, taxes, wages, operating line, unsecured, equity - with the amount claimed and the amount paid, ordered top to bottom, plus a one-line "why this order" expander.
- **Recovery panel:** the single recovery amount, its source lines, and the terminal payout it feeds; before settlement a range labelled "estimate", after settlement the settled figure beside it.
- **Discharge panel:** eligible debts, what was cleared and what remains, each with a source; a second attempt is refused with a link to the receipt.
- **Settlement confirmation:** a deliberate dialog that states "this ends the run", lists the estimated recovery range, the debts expected to be discharged and the ending-cash range, and requires a held or typed confirmation. If a step has no engine tool, the dialog says so instead of simulating it.
- **Terminal banner:** persistent, neutral, with the day and a link to the recap: "This run has ended on day 214. No further actions are available."
- **Recap:** a dated timeline of the decisive decisions and "what would have changed it" as a possibility, not a judgement; a fresh run button.
- **Primary flow:** read the FSA readout -> watch the trigger checklist -> try what remains -> confirm the settlement -> read the waterfall -> read the recap.

## Data and server needs

- Project the insolvency read into `TurnContext` (a typed `desks.distress` slice): trigger conditions with evidence, runway days, creditor balances, the recovery estimate range, the settled recovery and payout, the discharge lines and a terminal flag with its day.
- Reuse `get_insolvency_status` and `terminalSettlementPayout` as the single computation (`finance.ts:1657`, `scoring.ts:1731`); the UI must not recompute priority or recovery.
- Add the FSA election, acreage and payment deadlines with their enabling tools (already emitted at `observe-alerts.ts:900-935`).
- Link the settlement receipt to one key so a second settlement cannot post or display twice; surface the `BANKRUPT` refusal as a terminal state with a recap link.
- Keep the estimate range explicitly labelled until the settlement posts, and never overwrite the settled figure with an estimate.

## Accessibility

- Keyboard path: Finance desk -> Distress card -> tabs -> dialog -> confirm, with focus trapped and restored (`office-dialog.tsx:305`, `action-dialog.tsx:64`).
- No colour-only state: met, due, overdue, settled and terminal each carry an icon and a word.
- Money always has a currency symbol and tabular figures; the waterfall has a table alternative and a caption.
- Neutral language throughout - no flashing red, no shaming copy, no "you failed" framing.
- Reduced motion removes the waterfall and count-up animation; the settled numbers remain.
- 8th-grade copy; secured, unsecured, discharge and liquidation priority are glossary-linked on first use.

## Player mental model and learnability

- **Prerequisites:** debt has an order of priority; secured creditors are paid before unsecured ones; a settlement ends the run; a discharge clears eligible debt.
- **Likely misconception:** "Bankruptcy clears the debt and I keep playing." The confirmation must state that the run ends, and the terminal banner must persist afterwards.
- **First success:** reading the FSA statement and finally knowing who is owed what.
- **Teaching order:** read obligations -> watch the trigger -> try what remains -> settle -> read the waterfall -> read the recap.
- **Safe practice:** practice mode; the settlement requires a held or typed confirmation; the recap offers a fresh run.

## Usability risks

- **The terminal outcome is a surprise** - prevention: the trigger checklist is visible for days before and the confirm dialog says "this ends the run"; recovery: the recap and a restart.
- **The recovery is mistaken for cash in hand** - prevention: the receipt separates recovery, priority payments and ending cash; recovery: the waterfall shows where each dollar went.
- **The ending feels like shame** - prevention: neutral copy and a recap that treats the outcome as a case study; recovery: "what would have changed it" offered as learning.
- **Trust risk - an estimated recovery is read as final** - prevention: the range is labelled estimate until the settlement posts; recovery: the receipt shows the settled figure beside it.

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

## Core dependencies (out of scope)

- Trigger conditions, liquidation priority, recovery and debt discharge are engine authority (`fsa.ts:191-290`, `scoring.ts:1817-1836`).
- The terminal settlement posting, ledger balance and NAV are engine-owned (`season/attempt.ts:155-186`).
- FSA program rules, election dates and support eligibility are catalog and engine truth.
- The settlement helpers are not all provider-visible today; where a step has no tool, the UI must say so rather than simulate it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): workspace tabs; ~75 code sentences.
- **Still open:**
  - No Distress surface projects the live conditions: `insolventDays`, `negativeCashDays`, `defaultedLoanId`, `mandatoryPaymentFailure` and the forced-liquidation haircut exist in engine state (`scoring.ts:1817-1836`, `1859-1900`) but only a deadline line reaches the dashboard.
  - `get_insolvency_status` returns `insolvent`, `reason`, `liquidationOrder`, `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` and `advisoryOnly` (`finance.ts:1657-1700`), and no desk calls or renders it; the Money desk's action filter does not even match the tool name (`finance-desk.tsx:43-44`).
  - The Settlement desk's four tabs are useful but read from entity records with regexes (`settlement-plan.ts:71-207`), so they can show a creditor band or a discharge step only if some record happens to carry the matching field; they cannot show the engine's actual `liquidationOrder`, `recoveredCents`, `dischargedCents` or `payoutCents`.
  - No trigger checklist with met/not met and evidence; no FSA obligations readout; no election-day explainer beyond a deadline row.
  - No estimated recovery range before settlement, and no settled figure beside it afterwards.
  - No terminal banner, no "this ends the run" confirmation, no link to the recap, and no per-action terminal response in the UI.
  - No second-settlement refusal linked to a receipt; the engine blocks post-terminal calls with `BANKRUPT` (`runner/dispatcher.ts:1206-1218`) but the player sees a bare code.
  - The recap is generic and does not date the decisive decisions or state what would have changed the outcome.
  - `get_insolvency_status` is advisory and neutral while solvent (`finance.ts:1657-1690`), which is exactly the quiet early state the Distress card should show - but nothing does.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
