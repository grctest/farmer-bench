# Government direct credit - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-11-government-direct-credit.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The bank said no, but a government-backed credit program might say yes - if you can show a real farm plan and a believable cash flow. You want the feeling of a fair second chance with paperwork you can actually understand, and the discipline of waiting for a decision and a disbursement instead of assuming money is already in the account.

## Goals

- Make the denial gate honest: the guaranteed product is a fallback after a commercial no, not a shortcut.
- Turn the farm plan and cash-flow evidence into a checklist a student can complete, not a mystery upload.
- Show the decision timeline and the disbursement lag, so a student plans around the wait.
- Guarantee one application, one decision, one disbursement and one debt record.
- Teach that guaranteed credit is still debt with terms, not a grant.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Credit` section. A `Government-backed credit` row appears when a commercial application has been denied or a `Farming finance` objective is active. The card shows eligibility, plan readiness, decision day and funds day. Events land in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Finance` -> credit application actions, with product picker, plan evidence picker and read-only status. `get_credit_status` sits beside the form.
- **AI cockpit:** an `Application tracker` panel with each application's product, denial evidence, plan checklist, decision, lag and disbursement, plus the model's calls.

## Core loop

1. The player applies to the bank and receives a denial, or sees the guaranteed product greyed out with `Requires a commercial decision first`.
2. They open the government credit card and read the checklist: farm plan, cash-flow statement, denial on record, product cap and lag.
3. They attach the farm plan from their records, review the cash-flow projection, and submit.
4. The card shows `Submitted - decision in N days` and then `Approved - funds on day M`.
5. On the funds day the cash appears once and a `Debt` row opens; the player sees the first payment date and the total cost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check eligibility | Credit card | Product | Shows whether a denial is recorded, plan is ready and cash-flow evidence exists |
| Build farm plan | Credit card > `Plan` | Plan template, fields | Saves plan evidence and shows missing items |
| Review cash flow | Credit card > `Cash flow` | Projection window | Read-only projected cash, shortfall and assumptions |
| Apply | Credit card > `Apply` | Product, amount, plan, confirm | Records one application with a decision day |
| Accept offer | Decision card | Amount, term, confirm | Schedules one disbursement |
| View disbursement | Debt row | None | Funds day, amount, debt id and first payment |
| Repay | Debt row | Amount | Posts a payment against the term loan |
| Compare products | Credit card | Products | Cap, rate, term, lag and requirements side by side |
| Set application amount | Apply step | Whole dollars, up to the product cap; default the need the plan identifies | Shows the first payment and total cost before submit |
| Attach plan evidence | Plan panel | Evidence picker from saved records, one item per requirement | Missing items stay listed with a `Fix` link |

## Screens and panels

- **Credit card header:** `Commercial: denied day 12`, `Guaranteed product: eligible`, `Plan: 4 of 5 items`, `Decision: day 20`, `Funds: day 34`.
- **Eligibility checklist:** four rows with `Done`, `Missing` or `Not needed` and a `Fix` link.
- **Farm plan panel:** a simple form with sections `What you grow`, `What you owe`, `What you expect`, and a saved-evidence list. The plan is persisted, not typed into a chat.
- **Cash-flow panel:** a small table of expected inflows and outflows with a projected low point and a `Stress test` toggle for a bad season.
- **Decision card:** `Approved`, `Declined` or `Pending`, with reasons and next steps.
- **Disbursement timeline:** applied -> decided -> accepted -> funds day, with the current step highlighted and dates.
- **Debt card after funding:** principal, rate, term, payment schedule and `Repay`.
- **Records > Credit:** every application with status and links.
- **Empty state:** "No government-backed credit. If your bank declines, you may be able to apply for a guaranteed product with a farm plan."

## Feedback and consequences

- **Before applying:** product cap, rate, term, lag, required plan items and what happens if the season ends before funds arrive.
- **Forged denial:** the player cannot type "denied" to unlock the product; the card reads the recorded commercial decision, and a manual attempt returns `Not verified`.
- **On submission:** one application id, one decision day, and a `pending` card with a cancel option if allowed.
- **On approval:** amount, rate, term and funds day are shown before acceptance.
- **On disbursement:** one cash line, one debt row, and a receipt naming the application.
- **On duplicate:** a second attempt is refused with `An application is already pending` and a link to the existing one.
- **If the lag passes the season end:** a warning before submission, with `Continue` only after reading it.
- **In-dialog receipt:** submission and acceptance stay on screen with the application id in a disclosure, decision day, funds day, plan version and - after funding - the debt id and first payment; the receipt links to Records > Credit.
- **Deal visible before commitment:** the review step repeats the product cap, rate, term, lag, first payment and total cost, and the accept step restates amount, rate and funds day next to the confirm.

## Progression and unlocks

- Unlocks after the first commercial credit denial, or in the `Beginning farmer` scenario.
- Tutorial 1: read a denial. Tutorial 2: complete the plan checklist. Tutorial 3: follow the lag to disbursement.
- Later: multiple products with caps, a comparison view, and a `Plan coach` suggestion that points at missing evidence.
- Mastery badge: "Completed the denial-to-disbursement path" and "Repaid the first guaranteed payment on time".

## Failure and recovery

- `No commercial denial on record.` Offers `Apply to the bank` and explains why the gate exists.
- `Your farm plan is missing: cash-flow statement.` Links to the plan panel with the exact field.
- `An application is already pending.` Shows its status and decision day.
- `The disbursement would arrive after your horizon.` Warns and offers a shorter-lag product if one exists.
- `A second disbursement was blocked.` Links to the existing debt and receipt.
- `Your repayment is short.` Shows the shortfall and the overdue path.
- A rejected step moves no cash and creates no debt.

## Workers and automation

- An `accountant` role can pre-fill plan sections from records and flag inconsistencies.
- A `banker` or `FSA officer` NPC can explain the product in a short conversation, with their advice marked advisory.
- A `bookkeeper` duty reconciles the disbursement and the debt.
- Automation can remind before the decision and funds days; applying and accepting always need a human confirm.
- The AI cockpit shows exactly which evidence the model relied on and what it submitted.

## Accessibility and comfort

- The timeline is a text list with dates as well as a visual stepper.
- Each checklist row states `Done` or `Missing` in words.
- Amounts include separators and units; `rate` is explained with one example.
- Keyboard path through the wizard, with the review step before submit.
- No colour-only status; icons and labels accompany every state.
- Reduced motion removes stepper animation only.
- At 360 px the plan form and the product comparison fit without horizontal scroll; the comparison becomes one product per row rather than a squeezed table.
- Axe reports no serious or critical violations on the credit card and the apply wizard; each `Fix` link names its missing item (`Fix: cash-flow statement`) so the name matches the visible row.

## Player mental model and learnability

- **Prerequisites:** the student knows a bank can deny credit and that a loan is still debt.
- **Likely misconception:** guaranteed credit is a grant. It is a loan with rate and term; the debt card and first payment must appear right after funding.
- **First success:** read a denial, complete the plan checklist, submit, and follow the timeline to funds day.
- **Teaching order:** the denial gate, the plan and cash flow, submission, decision and lag, disbursement and first payment.
- **Safe practice:** the beginning-farmer scenario with a small product cap keeps the first application small.

## Usability risks

- **Claiming a denial that does not exist** - prevention: eligibility reads the recorded commercial decision and a typed claim returns `Not verified`; recovery: the card offers `Apply to the bank`.
- **Missing a plan item** - prevention: the checklist shows `4 of 5 items` with each row `Done` or `Missing`; recovery: the `Fix` link opens the exact field.
- **Expecting funds before the season ends** - prevention: the lag and funds day are shown before submission and a warning appears when they pass season end; recovery: the player can pick a shorter-lag product or cancel while pending.
- **Double disbursement** - prevention: one application id and one accepted offer; recovery: a second attempt links the existing debt row.
- **A projected cash flow read as approved funds** - prevention: every projected figure carries an `estimate` label and only the decision card shows an approved amount; recovery: the decision card separates what was approved from what was projected.
- **`Requires a commercial decision first` with no way forward** - prevention: the disabled row names the gate and links `Apply to the bank`; recovery: once a denial is recorded the row flips to eligible without a reload.

## Emotional experience and pacing

- **Before:** the sting of a bank no, then cautious hope.
- **During:** purposeful paperwork and an impatient wait.
- **After:** relief at funding, tempered by the first payment date.
- **Peak and ending:** the funds-day cash line is the peak; the debt card with the first payment is the ending.

## Juice and feedback moments

- **Plan item complete** (level 2): the checklist row turns `Done` and the count rises; reduced motion: instant row; sound: none.
- **Decision arrives** (level 2): the decision card flips with its reason; reduced motion: static card; sound: none.
- **Funds day** (level 3): the cash line and the debt row appear together; reduced motion: final state; sound: none.
- **Lag warning** (level 1): the warning holds text beside `Continue`; reduced motion: same; sound: none.

## Open questions

- Is the denial gate understood as fairness or as an obstacle to argue with?
- Which plan section is hardest for a student to fill honestly?
- Should the wait for funds be skippable in a tutorial, or is the wait the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why the guaranteed product requires a commercial denial.
- [ ] The farm plan and cash-flow evidence are visible, editable and persisted.
- [ ] The decision and funds dates are shown before the player commits.
- [ ] Exactly one disbursement and one debt record are created.
- [ ] A forged denial claim or a duplicate application cannot mint cash.
- [ ] The AI cockpit can follow one application from denial to repayment.
- [ ] The application amount is bounded to the product cap, defaults from the plan, and is labelled in dollars.
- [ ] The decision and funds days, rate, term and first payment are on the review step before submit and before accept.
- [ ] Submission and acceptance end in an in-dialog receipt with the application id and the resulting debt row.
- [ ] The plan checklist uses `Done` / `Missing` words and each `Fix` link opens the exact field.
- [ ] A test names the behaviour: a second pending application is refused and links the existing one.

## Core dependencies (out of scope)

- Product caps, eligibility, denial authority and disbursement lag are engine-owned.
- The farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument.
- Night disbursement must create the cash and debt posting exactly once.
- The credit product catalogue and its terms need a read-only view the UI can compare.
- A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card.
