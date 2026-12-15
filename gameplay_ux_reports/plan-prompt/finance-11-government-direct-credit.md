# Government direct credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-11-government-direct-credit.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already enforces the denial gate, product caps, processing lag and one disbursement per product, and the Money desk carries a farm-plan panel, a lender shelf and quick actions for `request_credit`, `get_credit_status` and `file_lender_package`, but there is no government-backed credit card, no eligibility checklist, no decision or funds timeline and no application tracker, so nothing player-facing shows the denial-to-disbursement path.

## What the prompt asks for

- An honest denial gate: the guaranteed product is a fallback after a recorded commercial no, never a shortcut or a typed claim.
- Farm-plan and cash-flow evidence presented as a checklist a student can complete, not a mystery upload.
- The decision timeline and disbursement lag visible before committing, so the player plans around the wait.
- Exactly one application, one decision, one disbursement and one debt record.
- Teach that guaranteed credit is still debt with rate and term, not a grant.
- Guided Farm: a `Money desk` `Credit` section with a `Government-backed credit` row showing eligibility, plan readiness, decision day and funds day; events in Inbox and on the deadline wall.
- Manual: credit application actions with a product picker, plan evidence picker, read-only status and `get_credit_status` beside the form.
- AI cockpit: an `Application tracker` with product, denial evidence, plan checklist, decision, lag, disbursement and the model's calls.
- A plan panel that persists evidence, a cash-flow panel with a projected low point and stress toggle, a decision card, a disbursement timeline and a debt card after funding.
- Failure messages for no denial, missing plan item, pending duplicate, horizon overrun, second disbursement and short repayment; a rejected step moves no cash and creates no debt.
- Accessibility: timeline as text, `Done`/`Missing` in words, units and a rate example, keyboard wizard with a review step, no colour-only status, 360 px plan and comparison, axe-clean with each `Fix` link naming its item.

## Current UX support

Legend: yes = the surface does the job today; partial = something adjacent exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honest denial gate | no | partial | no | The engine reads `commercial_denial:<product>` markers (`credit.ts:846-849`, `:919-925`) written only by an adverse `request_credit` (`finance-credit.ts:335-346`); `get_credit_status` reports `denialOnRecord` (`registry/finance.ts:1270-1273`, `:1405-1414`) but no desk shows it |
| Farm-plan evidence | partial | partial | no | `FarmPlanCard` lists the filed budget and acreage and offers a variance action (`finance-desk.tsx:700-828`, `:1230-1234`); no credit-specific checklist exists |
| Cash-flow projection evidence | no | partial | no | `file_lender_package` needs a verified accountant artifact id (`finance-credit.ts:598-660`); the plan card never mentions it |
| Decision day and funds day before commit | no | partial | no | `request_credit` schedules a disbursement and returns both days (`finance-credit.ts:489-594`); the form shows neither beforehand |
| One application, disbursement and debt | partial | partial | partial | Duplicate guard per product per year (`finance-credit.ts:208-226`); Night issues one term loan per disbursement (`finance.ts:967-1010`); pending items are not records |
| Guaranteed credit is debt | partial | partial | no | Funded credit lands as a term loan in the Loans table (`finance-desk.tsx:1795-1876`); no first-payment receipt at funding |
| Apply with product, amount and cap | partial | yes | partial | `request_credit` is a specialist action (`action-catalog.ts:2674-2705`); only the amount is required (`registry.ts:552`), so the product picker hides under `More options` (`action-dialog.tsx:588-597`); the cap is applied silently (`finance-credit.ts:274-275`, `:576-581`) |
| Compare products (cap, rate, term, lag) | no | no | no | No comparison surface; `get_credit_status` accepts what-if overrides only (`registry/finance.ts:1334-1345`, `:1424-1436`) |
| Records > Credit | partial | partial | no | Applications are strings in `programsState`, not entity records (`records.ts:246-306`); the Portfolio groups only loan/policy records (`finance-desk.tsx:1579-1621`) |
| AI application tracker | no | no | no | The cockpit streams logs and a timeline (`AIScreen.tsx:792-803`); the decision trace lives in the run detail (`RunDetail.tsx:580`) |

## Gaps

- No government-backed credit surface exists at all: `_astro/src` contains no `government` string, and the Money desk's credit-area panels are Credit line, Lender shelf, Farm plan, Emergency credit, Borrowing base and Co-op capital (`finance-desk.tsx:1176-1388`).
- The denial gate is invisible. The marker lives in `programsState.applications` (`credit.ts:846-849`), which is not projected as records (`records.ts:18-31`), and the only way to learn it is to open `get_credit_status` in a dialog (`registry/finance.ts:1263-1275`).
- `record_credit_denial` looks like a way to unlock the product but is deliberately advisory and writes `unverified_denial_claim:` instead (`finance-credit.ts:744-787`, `credit.ts:848-849`); no UI copy distinguishes the two markers.
- There is no `Requires a commercial decision first` disabled state, no `Apply to the bank` link, and no eligibility checklist with `Done`/`Missing`/`Fix` rows; the prompt's header chips have no home.
- The plan panel is a read-only budget table (`finance-desk.tsx:750-800`). It does not show which plan items a credit application needs, and variance is only a button (`finance-desk.tsx:804-825`, `farm-plan-panel.ts:27-33`, `:79-80`).
- The cash-flow projection is not reachable from the plan: it requires a consultant artifact id (`finance-credit.ts:620-660`), and nothing in the Money desk links the two.
- The apply form hides the product picker and shows no deal. `request_credit` is a specialist action, so `actionSummaryLines` has no branch for it (`action-summary.ts:470-487`) and the rate, term, lag, first payment and total cost appear only in the result.
- There is no decision card and no funds timeline. A pending disbursement is a `scheduled` item that records skip (`records.ts:18-31`) and that reaches deadlines only when it is within 3 days (`observe-views.ts:5141-5144`); otherwise the player must re-open `get_credit_status`.
- The cap is applied to the requested amount but the form does not show the cap beforehand (`finance-credit.ts:274-275`, `:576-581`).
- No product comparison exists even though the credit module publishes caps, lags and spreads per product (`credit.ts:60-70`, `:87-115`).
- Funding leaves no application receipt: the disbursement creates `CREDIT-<product>-<scheduledId>` (`finance.ts:967-1010`) and the Loans table shows it (`finance-desk.tsx:1795-1876`), but the application id is never named to the player.
- `LEAD_TIME_EXCEEDS_HORIZON` and `DUPLICATE_CREDIT_REQUEST` have no `language.ts` copy, while `CREDIT_DENIED` and `NO_NEW_CREDIT` do (`language.ts:223-226`).

## Proposed UX

- **Government-backed credit panel** in the Money desk, placed under the Farm plan and above Emergency credit, shown when a commercial denial is on record or a `Farming finance` objective is active; otherwise one quiet row: `If your bank declines, a guaranteed product may be available with a farm plan.`
- **Header chips**: `Commercial: denied day 12`, `Guaranteed: eligible`, `Plan: 4 of 5`, `Decision: day 20`, `Funds: day 34` - each chip with a text state, never colour alone.
- **Eligibility checklist**: four rows (`Commercial decision`, `Farm plan`, `Cash-flow statement`, `Product terms`) each `Done`, `Missing` or `Not needed`, with a `Fix: cash-flow statement` link that opens the exact field or tool.
- **Plan panel upgrade**: prefill plan sections from records, show missing items inline, and a `File cash-flow projection` row that explains the accountant artifact requirement before opening the tool.
- **Apply sheet**: product picker first (one row per product with cap, rate, term, lag), amount defaulted from the plan's capital intent, then `What this costs` - first payment, total interest, funds day - above the confirm; the confirm restates `Apply $8,000 · government direct · funds day 34`.
- **Decision card**: `Approved`, `Declined` or `Pending` with the reason and next step; approval repeats amount, rate, term and funds day before `Accept`.
- **Disbursement timeline**: a text list `Applied D12 → Decided D20 → Accepted D20 → Funds D34` with dates, current step marked by text as well as shape.
- **Debt card after funding**: principal, rate, term, first payment day and `Repay`, linked to the application id.
- **Records > Credit**: every application with product, requested and approved amounts, status, decision day, funds day and links to the debt row and ledger.
- **Manual**: a read-only status strip above the tool form (denial, plan, projection, pending disbursement, lag) and `get_credit_status` as a side panel rather than the only entry.
- **AI cockpit**: an application tracker fed by a new desk slice - one row per application with product, denial evidence, plan checklist, decision, lag, disbursement and the model's calls.

Primary flow: the bank declines → the panel appears with the denial chip and a checklist → the student fixes the missing plan item → the plan is filed → Apply shows the product terms, amount and funds day → Review repeats cost and dates → confirm returns a pending receipt naming the application → the timeline counts to the decision → accept → funds day posts one cash line and one debt row → the debt card shows the first payment.

## Data and server needs

- Publish a credit-application desk slice in the observation: denial product and day, plan and projection filed booleans, credit rating, per-product cap/rate/term/lag, pending disbursements (id, product, amount, rate, funds day) and the last decision. Today `desks.finance` carries only cash, debt, line, NAV and `emergencyLoan` (`protocol.ts:1633-1639`), while `get_credit_status` computes the rest per call (`registry/finance.ts:1254-1485`).
- Expose scheduled `credit_disbursement` items so a funded-but-not-arrived application is visible before the 3-day deadline window (`observe-views.ts:5141-5144`).
- Add a product-terms table to the protocol from the engine's caps, lags and spread tables (`credit.ts:60-115`).
- Add `language.ts` entries for `LEAD_TIME_EXCEEDS_HORIZON` and `DUPLICATE_CREDIT_REQUEST`, and a sentence for `NO_COMMERCIAL_DENIAL`.
- Name the application id on the debt receipt; the term loan id already contains the scheduled id (`finance.ts:1000-1010`).
- Keep the plan and projection as persisted state (already true: `record_farm_plan`, `file_lender_package`) and expose a plan-completeness readout instead of free booleans.
- For the cockpit, carry tool arguments and result codes in the transcript entry, not only names.

## Accessibility

- The timeline is a text list with dates as well as a visual stepper; each step states its status in words.
- Checklist rows say `Done` or `Missing`, and every `Fix` link's accessible name includes the missing item (`Fix: cash-flow statement`).
- Amounts keep separators and units; the rate line carries one worked example from the published FSA direct rate (`$8,000 at 5.375% costs about $430 a year`).
- The wizard keeps the review step before submit and returns focus to the invoking button; Escape closes with a discard guard (`action-dialog.tsx:215-235`).
- Status uses an icon and a word, not colour alone; the projection-low-point chart needs a table alternative.
- At 360 px the plan form and the product comparison stack one product per row; the comparison table becomes labelled sections instead of horizontal scroll.
- Reduced motion removes only the stepper and card transitions; the decision and funds values appear instantly.
- Axe must be clean on the panel and the apply wizard.

## Player mental model and learnability

- **Prerequisites:** a bank can deny credit, a denial is a decision rather than a mood, and a guaranteed loan is still debt.
- **Likely misconception:** guaranteed credit is a grant. The panel must show the rate, term and first payment before acceptance, and the debt card right after funding.
- **First success:** read the denial, complete the plan checklist, submit, and follow the timeline to funds day.
- **Teaching order:** the denial gate, the plan and cash flow, submission, decision and lag, disbursement and first payment.
- **Safe practice:** the beginning-farmer scenario with a small product cap, so the first application is small and the wait is short.

## Usability risks

- **Claiming a denial that does not exist** - prevention: the panel reads the recorded decision, and `record_credit_denial` is labelled advisory; recovery: the panel offers `Apply to the bank`.
- **Missing a plan item** - prevention: `4 of 5 items` with each row `Done` or `Missing`; recovery: the `Fix` link opens the exact field.
- **Expecting funds before the season ends** - prevention: lag and funds day shown before submission and a warning when they pass season end (`finance-credit.ts:382-409`); recovery: pick a shorter-lag product or cancel while pending.
- **Double disbursement** - prevention: one application id and one accepted offer (`finance-credit.ts:208-226`); recovery: a second attempt links the existing pending id.
- **Reading a projected cash flow as approved funds** - prevention: every projected figure is labelled `estimate`, and only the decision card shows an approved amount; recovery: the decision card separates approved from projected.
- **A disabled `Guaranteed product` row with no way forward** - prevention: the row names the gate and links `Apply to the bank`; recovery: once the denial is recorded the row flips to eligible without a reload.

## Emotional experience and pacing

- **Before:** the sting of a bank no, then cautious hope that a plan can reopen the door.
- **During:** purposeful paperwork - the plan sections, the projection, the review - then an impatient wait through the lag.
- **After:** relief at funding, tempered by the first payment date and the debt row.
- **Peak and ending:** the funds-day cash line is the peak; the debt card with its first payment is the ending.

## Juice and feedback moments

- **Plan item complete** (level 2): the checklist row turns `Done` and the count rises with a single soft tick; reduced motion: instant row; sound: none.
- **Decision arrives** (level 2): the decision card flips with its reason in words; reduced motion: static card; sound: none.
- **Funds day** (level 3): the cash line and the debt row appear together, with the amount counting to the settled value; reduced motion: final state; sound: opt-in paper rustle.
- **Lag warning** (level 1): the warning holds text beside `Continue`; reduced motion: same; sound: none.

## Open questions

- Is the denial gate understood as fairness or as an obstacle to argue with?
- Which plan section is hardest for a student to fill honestly?
- Should the wait for funds be skippable in a tutorial, or is the wait the lesson?

## Acceptance criteria

- [x] A student can complete the core task without reading JSON - applies only through tool dialogs today.
- [ ] Every expensive or irreversible action has a preview and a confirmation - a generic dry run exists (`action-dialog.tsx:433-458`), but no credit deal preview.
- [x] The result is visible in the journal/inbox and inspectable - notices and ledger lines exist.
- [ ] A student can explain why the guaranteed product requires a commercial denial.
- [ ] The farm plan and cash-flow evidence are visible, editable and persisted - the plan is; the projection link is not.
- [ ] The decision and funds dates are shown before the player commits.
- [x] Exactly one disbursement and one debt record are created - engine-enforced (`finance-credit.ts:208-226`, `finance.ts:967-1010`).
- [x] A forged denial claim or a duplicate application cannot mint cash - `record_credit_denial` is advisory (`finance-credit.ts:744-787`).
- [ ] The AI cockpit can follow one application from denial to repayment.
- [ ] The application amount is bounded to the product cap, defaults from the plan, and is labelled in dollars - bounded, but no plan default and no cap shown.
- [ ] The decision and funds days, rate, term and first payment are on the review step before submit and before accept.
- [ ] Submission and acceptance end in an in-dialog receipt with the application id and the resulting debt row.
- [ ] The plan checklist uses `Done`/`Missing` words and each `Fix` link opens the exact field.
- [x] A test names the behaviour: a second pending application is refused - `DUPLICATE_CREDIT_REQUEST` (`finance-credit.ts:208-226`).

## Core dependencies (out of scope)

- Product caps, eligibility, denial authority and disbursement lag are engine-owned (`credit.ts:60-115`, `:348-460`).
- The farm-plan and cash-flow evidence must stay persisted state, not free text in a tool argument (`registry/farm-plan.ts:22-58`, `finance-credit.ts:598-660`).
- Night disbursement must create the cash and debt posting exactly once (`finance.ts:967-1010`).
- The credit product catalogue and its terms need a read-only view the UI can compare.
- A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card (`registry/finance-credit.ts:151-165`).
