# Risk-first / insurance-and-survival farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/16-risk-first-insurance-farmer.md`. Focus: the Guided Farm experience of surviving a season through coverage, prevention, incident response and claims.

## Player fantasy

You are not chasing the biggest yield - you are the farmer who is still standing in December. You want to feel the quiet competence of a farm that is covered, current and ready: the policy read before the storm, the incident answered in time, the claim filed with every document, the payable wall paid.

## Goals

- **See the real picture:** the insurance status, the payable wall, the cash projection, the weather and event notices, and the work windows - with actual deadlines, not vague warnings.
- **Be covered before it matters:** enroll crop and non-crop policies, file acreage reports, know the APH and sales-closing dates, and see premiums, subsidies and lapse behavior.
- **Prevent before you claim:** upkeep, payroll, compliance filings and PPE that change realized risk or penalties rather than just recording intent.
- **Respond to incidents well:** open an incident, follow the playbook, act before the deadline, and see the cost and containment of each action.
- **File claims honestly and on time:** crop loss, prevented planting, non-crop loss, disaster aid and grants - with evidence, notice windows and denial codes.
- **Survive and close:** premiums, indemnities, appeals, receivables, rent, payroll and tax all settle once, and the season ends solvent.

## Where it appears

- **Guided Farm:** the Finance desk with a "Solvency" header, the Coverage board, the Payable wall, the Incident card, the Claims tray and the Seasonal weather strip; the Integrity desk for filings; journal and inbox for every notice.
- **Manual:** the insurance, disaster-aid, programs, emergency-response and finance tool groups - brief here.
- **AI cockpit:** a job view showing each notice, claim or incident call, its state delta and any rejection code, with the next enabling tool - brief here.

## Core loop

1. **Notice** the Finance desk: cash, days to the next payable, any open incident, any policy deadline, the weather strip.
2. **Choose** the next move that matters most: renew coverage, complete upkeep, respond to an incident, file a claim, appeal a denial.
3. **Confirm** after a preview that names cost, deadline, the evidence required and the expected outcome if any.
4. **See** the result: an obligation cleared, an incident contained, a claim filed with a reference number, an indemnity or denial posted.
5. **Plan** the rest of the season: the next policy date and payable on the plan queue, and a what-if of cash if a shock lands.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Enroll crop insurance | Coverage board > Enroll | Crop profile, policy options | Creates a policy with premium, subsidy, coverage level and deadlines |
| Enroll / renew a non-crop policy | Coverage board > Assets | Asset-backed policy type | Covers structures or equipment; shows limits and coinsurance |
| File an acreage report | Integrity desk > Filings | Crop year, crop, acres | Records the report; late filing consequences shown |
| Complete upkeep | Payable wall > Upkeep | Task | Posts cost and reduces the risk it addresses |
| Open an incident | Incident card > Open | Incident type, site | Starts the playbook with its first deadline |
| Respond to an incident | Incident card > Act | Playbook action | Posts cost, changes containment, resets or advances the deadline |
| Report a crop loss | Claims tray > Crop loss | Field, event, evidence | Starts the claim; shows readiness and adjuster holds |
| Claim prevented planting | Claims tray > Prevented | Field, evidence | Prepares the claim for settlement at the engine date |
| Appeal a denial | Claims tray > Denial > Appeal | Reason, evidence | Records the appeal and its decision path |
| Claim non-crop loss | Claims tray > Asset loss | Asset, event | Files against the non-crop policy limit |
| Claim disaster aid / apply for a grant | Claims tray > Aid | Program, documents | Creates an application and its receivable timeline |
| Pay the next obligation | Payable wall | Item | Clears the item and posts cash once |

- Crop, policy, field, asset and program fields are pickers with the relevant context beside the name ("Corn 2026 - 240 ac insured", "Machine shed - $40,000"), never typed ids; acreage is a bounded whole number defaulted to the field's planted acres, policy options are bounded by the catalog band, and the evidence upload is a dated document list with each required item's picker - not a free-text box. Claim amounts are always read from the engine with a $ unit and tabular figures; no field lets the player type a price.

## Screens and panels

- **Solvency header:** cash, NAV, next payable with days, coverage summary (policies, premiums due), open incidents, and a one-line "you are covered until X" statement.
- **Coverage board:** one card per policy - crop or asset, coverage level, APH or limit, premium and subsidy, paid or due, key dates (sales closing, acreage, premium due), and a lapse badge if it is at risk.
- **Payable wall:** a horizon-sorted list of rent, payroll, tax, premium, loan and upkeep items with amount, due date, funding source and a pay action. Nothing is truncated away silently - the highest-severity item is always visible.
- **Incident card:** incident type, site, stage, deadline countdown, playbook actions with cost and effect, and the unmitigated-loss warning.
- **Claims tray:** each claim as a row: type, field or asset, status (draft, ready, filed, held, denied, appealed, paid), required documents with checkmarks, notice-window position, and expected amount as an estimate.
- **Weather and event strip:** forecast, extreme warnings, work windows, and the event stages that can trigger a claim.
- **Season recap:** premiums paid, indemnities received, aid, appeals, incidents and their costs, and net insurance result - with a plain "what to change next year".
- **Empty state:** "No coverage yet. The Coverage board starts with one crop policy; the acreage report is what makes a claim possible."

## Feedback and consequences

- **Before commitment:** premium and subsidy, deadline and what lapses if missed, upkeep cost and the risk it reduces, incident action cost and deadline, claim readiness with missing documents.
- **After commitment:** policy card updated, payable cleared, incident stage changed, claim reference with a status, indemnity or denial posted with a code and a journal line in plain language.
- **Warnings:** policy lapse in N days, claim notice window closing, unmitigated incident deadline, payable overdue, storage of an aid payment as a receivable not cash.
- **Never hide:** that a claim is not a payment, that an indemnity is an engine estimate until settled, that an appeal may take time, or that a policy has lapsed.
- **In-dialog receipt:** enrolling a policy, responding to an incident and filing a claim each end on a receipt stage inside the dialog - coverage dates, the incident stage, the claim reference and status - with "Do another" or "Back to the desk", instead of closing to a toast.
- **Deal visible before commitment:** the premium dialog shows premium, subsidy, net cost, deadline and cash before -> after; the claim dialog shows readiness, missing documents and the estimated amount labelled estimate in the same order the settlement will use.

## Progression and unlocks

- **New player:** one crop policy and the acreage report - "Cover your crop" then "File your acreage report".
- **Mid game:** a non-crop policy, the payable wall, the first incident and claim, the first denial and appeal.
- **Later:** disaster aid and grants, multiple policies, emergency micro credit, and a full solvency plan across a year with a shock.

## Failure and recovery

- "The sales closing date has passed; this policy cannot be enrolled this year." -> show the date and the next year's option.
- "This claim is missing a loss notice or a field inspection document." -> list each missing item with a link to produce it.
- "The incident deadline passed; an unmitigated loss was charged." -> show the amount, the escalation, and the remaining recovery actions.
- "This appeal was denied: evidence did not match the policy type." -> show the denial code in plain language and the documents that would satisfy it.
- "Cash is short for the premium; the policy may lapse." -> offer the funding options or show the lapse consequence.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Payroll and workers' compensation appear as posted lines on the payable wall with a plain total and reason.
- Upkeep tasks can be assigned to crew; the card shows who is assigned and what happens if nobody is free.
- No automation files a claim or appeals for the player - the cockpit may suggest, but the confirm is the player's.

## Accessibility and comfort

- Keyboard path: Finance desk -> card -> dialog -> confirm; focus is trapped and restored, and the payable wall is fully navigable by arrow keys.
- No color-only status: covered, held, denied and overdue each carry an icon and a word.
- Money is tabular with units and cents as appropriate; dates are written out ("March 14, 12 days away").
- Countdowns are text as well as visual; reduced motion turns off pulsing deadlines.
- The weather strip has a text summary; charts have table toggles.
- 8th-grade copy; "APH", "prevented planting", "coinsurance", "indemnity" and "appeal" are explained on first use.
- At 360 px the Coverage board, Payable wall, Incident card and Claims tray stack in one column and the payable wall's horizon list wraps each item to amount and due date lines with no horizontal overflow; every row action is a 44 px target, and the desk is axe-clean (no serious/critical violations) with the claim status stages' accessible names matching their visible words.

## Player mental model and learnability

- **Prerequisites:** a loss can happen without warning; insurance trades a certain cost for coverage of an uncertain one; a claim needs evidence and a deadline.
- **Likely misconception:** that being insured means being paid, or that a filed claim is a settled payment. The claims tray must show status stages - filed, held, denied, appealed, paid - and the estimate-versus-settled marker; the denial is the teaching moment, not a bug.
- **First success:** enrolling one policy and filing the acreage report, then seeing the coverage card turn complete.
- **Teaching order:** coverage -> acreage report -> payable wall -> one incident and response -> one crop-loss claim -> a denial and appeal -> aid.
- **Safe practice:** practice mode with a small insured field; a claim can be drafted and inspected before filing; an appeal previews its evidence requirements.

## Usability risks

- **Insurance is bought and then forgotten** - prevention: the coverage board dates live on the desk header and a lapse warning appears before it happens; recovery: the lapse card shows the consequence and the re-enrollment path.
- **A filed claim is read as money coming** - prevention: every claim row shows status and "estimate" until it is paid; recovery: the settlement entry reconciles the amount actually posted.
- **An incident deadline is missed because it was a toast** - prevention: an open incident is a persistent card with a countdown, never a disappearing toast; recovery: the escalation is shown with its cost and what can still be done.
- **Aid is counted as cash before it arrives** - prevention: the aid receivable is shown in a separate bucket, not in cash; recovery: the receivable clears visibly when paid.
- **A claim action is disabled with an invisible reason** - prevention: a greyed File claim button shows "Acreage report missing" or "Adjuster hold - 5 days" in the row; recovery: the missing-item list links each document's producer.
- **A missing expected amount reads as $0** - prevention: when the engine has no estimate the claim row says "amount not published", never $0.00; recovery: the settlement entry fills it once posted.

## Emotional experience and pacing

- **Before:** a low-grade vigilance - the season's risks are known but not yet realized.
- **During:** deliberate calm under a deadline; the incident card is the spike, and answering it should feel like competence, not panic.
- **After:** relief when a claim settles; resolve when one is denied, with a clear next step instead of a dead end.
- **Peak and ending:** surviving a shock with the farm solvent is the peak; the season recap's "you were covered when it mattered" is the ending. Remove dread of the unknown: every risk shown has a next action.

## Juice and feedback moments

- **Policy secured** (level 2): the coverage card fills to "Covered" with the dates; reduced motion: static badge; sound: a soft seal click, opt-in.
- **Incident contained** (level 2): the incident card's stage advances and the deadline resets, with the cost shown; reduced motion: static stage change; sound: one steady note, opt-in.
- **Claim paid** (level 3): the indemnity counts to the settled value on the ticket and the cash row updates once; reduced motion: final amount; sound: quiet completion, opt-in.
- **Denial with appeal path** (level 2): the amber card names the reason and the enabling documents; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see expected claim value before filing, or learn it from the settlement?
- Is the payable wall or the coverage board the better first screen for a student who has never run a business?
- How should an unmitigated loss be shown so it teaches without feeling punitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A policy card shows coverage, premium, subsidy, key dates and a lapse state.
- [ ] A claim row shows its status stage, required documents, notice window and estimate-versus-paid marker.
- [ ] A denial is shown with a plain-language reason and a working appeal path.
- [ ] An open incident is a persistent card with a countdown, playbook actions and their costs - never only a toast.
- [ ] Aid and indemnity receivables are separate from cash until posted.
- [ ] The payable wall shows every obligation with its date, and no high-severity item is truncated away.
- [ ] The season recap separates premiums, indemnities, aid, incident costs and net insurance result.
- [ ] No raw tool name, JSON or policy/field/claim id appears on the desk; policy, field and asset pickers show human names with their context.
- [ ] Acreage is bounded and defaulted to planted acres; every money figure is unit-labelled ($) with tabular figures; a missing estimate says "not published", never $0.
- [ ] The premium and claim dialogs show current state (coverage dates, readiness, hold) next to the choice and the full deal before commitment.
- [ ] Enroll, incident and claim dialogs end in an in-dialog receipt, and the Finance desk is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: a claim row's status stage and estimate-versus-paid marker, and the persistent incident countdown card.

## Core dependencies (out of scope)

- APH, price derivation, indemnity math, prevented-planting settlement, policy limits, coinsurance and lapse rules are engine authority; the UI displays them.
- Incident playbooks, action ids, escalation and unmitigated-loss charges are engine rules.
- Disaster aid eligibility, document requirements, acre caps, shared pools and payment timing are engine/program rules.
- The Night finance order (insurance billing and settlement, obligations) and bankruptcy outcomes are engine authority.
- Any value the engine does not publish (for example a forecast of a claim's final indemnity) keeps an honest unavailable state instead of a UI estimate.
