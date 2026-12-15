# Risk-first insurance and survival - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/16-risk-first-insurance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Money desk lists policies with coverage, premium, deductible, expiry and claim status, a guided claim wizard exists, and the Disaster desk carries notice clocks, document checklists, aid pools and a recovery ledger, but there is no Coverage board with key dates and lapse state, no solvency header with a coverage summary, no persistent incident card outside the Security desk, no aid receivable bucket and no insurance result in the season recap.

## What the prompt asks for

- A Finance desk with a Solvency header: cash, NAV, next payable with days, coverage summary and a "you are covered until X" line.
- A Coverage board, one card per policy, with coverage level, APH or limit, premium and subsidy, paid or due, key dates and a lapse badge.
- A Payable wall sorted by horizon with amount, due date, funding source and a pay action, where no high-severity item is silently truncated.
- Enrollment of crop and non-crop policies, an acreage report, and the sales-closing dates explained.
- Prevention that changes realized risk: upkeep, payroll, compliance filings and PPE.
- An Incident card with type, site, stage, deadline countdown, playbook actions with cost and effect, and the unmitigated-loss warning.
- A Claims tray: type, field or asset, status stage (draft, ready, filed, held, denied, appealed, paid), required documents, notice-window position and expected amount as an estimate.
- Crop loss, prevented planting, non-crop loss, disaster aid and grants, and an appeal path for a denial.
- A weather and event strip with forecast, extreme warnings, work windows and event stages.
- A season recap separating premiums, indemnities, aid, incident costs and net insurance result.
- Warnings: lapse in N days, notice window closing, unmitigated incident, overdue payable, aid stored as a receivable rather than cash.
- Never hide that a claim is not a payment, that an indemnity is an estimate until settled, or that a policy has lapsed.
- Keyboard path, icon-plus-word status, tabular money with units, written-out dates, text countdowns, chart table toggles, reduced motion, 8th-grade copy with APH, prevented planting, coinsurance, indemnity and appeal explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Solvency header with coverage summary | partial | partial | partial | The HUD shows cash and NAV (`farm-summary.tsx:231-233`), the Money tab KPI strip adds debt and solvency (`office-dialog.tsx:285-330`), and the Farm desk cash strip carries a 14-day payable projection and runway labelled estimate (`farm-desk.tsx:225-260`); no coverage summary or "covered until" line exists. |
| Coverage board with dates and lapse badge | partial | partial | partial | Policies are a table of coverage, premium, deductible, expiry day and claim status (`finance-desk.tsx:1876-1962`) with a detail drawer (`1964-1986`); no subsidy, sales-closing or acreage date, and no lapse badge. |
| Enroll a policy and file acreage | partial | yes | partial | `enroll-insurance` and `file-acreage` are catalog actions (`action-catalog.ts:1357-1361`, `1513-1518`); the forms are generic, with no APH or coverage-level explanation. |
| Payable wall | partial | partial | partial | Obligations sort by days left with amount, due date, severity and enabling verb (`finance-desk.tsx:1544-1612`, `finance-plan.ts:965-1019`), inside a 56-height scroll; the finance calendar marks loan, policy and capital-call days (`finance-desk.tsx:1640-1654`). |
| Persistent incident card | partial | yes | partial | Security incidents render in the Security desk with deadline, loss per day, response score and action buttons (`security-desk.tsx:120-270`) from the `incidents` slice (`protocol.ts:2370-2380`); nothing puts an open incident on the home surface. |
| Prevention that changes risk | partial | yes | partial | Upkeep and payroll are obligations, PPE is a catalog action (`action-catalog.ts:1506-1512`), and structures have the equipment desk; no card links a task to the risk it reduces. |
| Claims tray with stages and documents | partial | partial | partial | The guided wizard has Policy, Incident and Review steps (`insurance-claim-wizard.tsx:73-110`) and a preview from `insurance-plan.ts:154-232`; the disaster card lists documents, acre cap and notice deadline (`disaster-desk.tsx:90-155`); no unified tray shows stage, notice window and estimate per claim. |
| Denial and appeal path | no | partial | partial | Claim status is a policy-row badge (`finance-desk.tsx:1952-1955`); `appeal_insurance_denial` is a registry tool (`tools/registry/insurance.ts:948`) with no catalog card, and the only catalog appeal is for a contract default (`action-catalog.ts:1167-1171`). |
| Aid and indemnity receivables separate from cash | no | no | no | Aid is a remaining pool per kind (`disaster-desk.tsx:262-284`); the cash strip has no receivable bucket, and the only receivables are contract rows in the Contract Book (`protocol.ts:1284-1291`). |
| Weather and event strip | yes | n/a | n/a | `WeatherStrip` shows today's hazards, work windows and a 7-day outlook with estimate versus settled labels (`weather-strip.tsx:6`, `55-67`, `162-172`); `WorkWindowStrip` draws the optimum band and today (`work-window-strip.tsx:14`). |
| Season insurance recap | no | no | no | The recap has settled and estimated money rows plus score (`season-recap.tsx:112-208`), but no premiums, indemnities, aid, incident costs or net result. |
| Journal and inbox notices | partial | yes | partial | Journal codes are explained (`language.ts:103-108`, `231-232`); a denial, lapse or claim status has no dedicated notice card. |
| Accessible path | partial | partial | n/a | Dialogs trap focus (`action-dialog.tsx:132`); the policy table is semantic with a caption (`finance-desk.tsx:1880-1882`); countdowns are text; no insurance chart exists yet. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **No Coverage board.** Policies are a generic records table (`finance-desk.tsx:1876-1962`) with no card per policy, no coverage level, APH, subsidy, paid-versus-due, sales-closing, acreage or premium dates, and no lapse badge derived from expiry or status.
- **No "covered until X" statement.** The HUD and KPI strip carry cash, debt, NAV and solvency (`office-dialog.tsx:285-330`), never a coverage summary.
- **The payable wall is a scrolled list.** Obligations live on the Money tab (`finance-desk.tsx:1544-1612`) without a funding source; only the nearest deadline is pinned globally (`GameScreen.tsx:861-882`).
- **An open incident is in another room.** It renders in the Security desk (`security-desk.tsx:120-270`); a player who never opens that tab never sees the deadline or the daily loss.
- **The claim wizard stops at the form.** It chooses a matching action, prefills policy and acres, and says the engine prices the indemnity (`insurance-claim-wizard.tsx:45-72`, `90-100`); it lists no missing evidence, no notice-window position and no expected amount.
- **Appeal has no guided path.** `appeal_insurance_denial` (`tools/registry/insurance.ts:948`) is only a generic specialist form, and the denial reason is not a teaching card.
- **Aid is a pool, not a receivable.** A filed aid application gets no bucket of its own, so "aid counted as cash" cannot be prevented or recovered (`farm-desk.tsx:225-260`).
- **Crop loss is not in the catalog.** `report_crop_loss` exists (`tools/registry/insurance.ts:419`) but has no `action-catalog.ts` entry, so the guided claim cannot distinguish crop loss, prevented planting and non-crop loss beyond which tool it happens to match (`insurance-claim-wizard.tsx:16`).
- **No claims tray.** Claim status lives on a policy row and in the disaster card, so stages cannot be compared across claims.
- **No lapse countdown unless a deadline happens to exist.** `BAD_STATUS` is parsed (`insurance-plan.ts:41`) but only tints a line (`182-186`); `policyDetail` publishes `daysLeft` (`finance-plan.ts:524-557`) yet the board does not use it as a lapse badge.
- **The season recap omits the insurance story** (`season-recap.tsx:112-208`), so the year cannot close honestly against premiums and indemnities.
- **APH and indemnity sit in the Integrity desk** (`integrity-desk.tsx:1536-1592`; `integrity-plan.ts:232-257`), a different room from the policies they belong to.

## Proposed UX

- **Finance desk as the Risk desk:** a Solvency header with cash, NAV, next payable with days, policy count with premiums due, open incidents, and "Covered until March 15" when a policy is active. One line per fact, icon plus word.
- **Payable wall:** a horizon-sorted list of rent, payroll, tax, premium, loan and upkeep with amount, written-out due date, funding source and a pay verb; severity groups (overdue, this week, later), with the highest-severity item always visible above the scroll.
- **Coverage board:** one card per policy - crop or asset, coverage level, APH or limit, premium and subsidy, paid or due, sales-closing, acreage and premium dates - with a lapse badge and a "Fix this" verb that opens enrollment prefilled.
- **Claims tray:** a row per claim with a stage chip (draft, ready, filed, held, denied, appealed, paid), a document checklist, a notice-window position and an `estimate` marker on the expected amount. Selecting a row opens the wizard, which shows readiness and missing documents before the form.
- **Denial card:** amber, plain reason, the documents that would satisfy it, and an Appeal verb that previews the evidence requirements and shows the two-step decision path.
- **Incident card:** a persistent home-surface card while an incident is open - stage, days left as text, loss per day, playbook actions with cost and effect, and the unmitigated-loss line. It never collapses to a toast.
- **Aid bucket:** an "Aid receivable" row beside cash, never inside it, clearing visibly when paid.
- **Weather strip:** keep it; add a link from an extreme warning to the protection or claim action it enables.
- **Season recap:** an insurance section - premiums paid, indemnities received, aid, appeals, incidents and their costs, net result - plus one plain "what to change next year".
- **Empty state:** "No coverage yet. The Coverage board starts with one crop policy; the acreage report is what makes a claim possible."
- Progressive disclosure: solvency header and next payable always; the wall one layer down; the claims tray one layer; raw forms in Manual.

## Data and server needs

- Project a coverage view per policy with subsidy, coverage level, APH or limit, paid and due amounts, sales-closing, acreage and premium dates, lapse state and claim id from the insurance state, not only record fields.
- Project a claims view with stage, required and missing documents, notice-window position, expected amount plus estimate basis, denial code and appeal state.
- Project aid applications and indemnities as receivables with a clearing day, separate from cash; `ReceivableView` (`protocol.ts:1284-1291`) is contract-only today.
- Extend the incident slice (`protocol.ts:2370-2380`) with the policy or event it implicates and the next enabling action; keep the existing cost and loss fields.
- Add a season-insurance summary to the recap payload: premiums, indemnities, aid, incident costs and net.
- Keep `redactSeeds` in force: policy terms, claim status and posted amounts are player-facing; loss draws and adjuster internals stay sealed.
- Any value the engine does not publish keeps an honest unavailable state, never a UI estimate.

## Accessibility

- Keyboard path: Risk desk -> card -> dialog -> confirm, with focus trapped and restored (`action-dialog.tsx:132`); the payable wall is arrow-navigable.
- No colour-only status: covered, held, denied, overdue and lapsed each carry an icon and a word.
- Money is tabular with units and cents where appropriate; dates are written out ("March 14, 12 days away").
- Countdowns are text as well as visual; reduced motion turns off pulsing deadlines.
- The weather strip already has a text summary (`weather-strip.tsx:162-172`); any new chart needs a table toggle.
- 8th-grade copy; APH, prevented planting, coinsurance, indemnity and appeal get glossary entries on first use (`glossary.ts:380-401` has deductible, premium, APH and indemnity already).

## Player mental model and learnability

- **Prerequisites:** a loss can happen without warning; insurance trades a certain cost for coverage of an uncertain one; a claim needs evidence and a deadline.
- **Likely misconception:** that being insured means being paid, or that a filed claim is a settled payment. The claims tray must show stage chips and the estimate-versus-paid marker; the denial is a teaching moment, not a bug.
- **First success:** enrolling one policy and filing the acreage report, then seeing the coverage card turn complete.
- **Teaching order:** coverage -> acreage report -> payable wall -> one incident and response -> one crop-loss claim -> a denial and appeal -> aid.
- **Safe practice:** practice mode with a small insured field; a claim can be drafted and inspected before filing; an appeal previews its evidence requirements.

## Usability risks

- **Insurance is bought and then forgotten** - prevention: policy dates live on the Risk header with a lapse warning before it happens; recovery: the lapse card shows the consequence and the re-enrollment path.
- **A filed claim is read as money coming** - prevention: every claim row shows its stage and `estimate` until paid; recovery: the settlement entry reconciles the amount actually posted.
- **An incident deadline is missed because it lived in another room** - prevention: a persistent card with a countdown, never a toast; recovery: the escalation shows its cost and what can still be done.
- **Aid is counted as cash before it arrives** - prevention: the receivable sits in its own bucket; recovery: it clears visibly when paid.
- **A claim action is disabled with an invisible reason** - prevention: a greyed File claim button shows "Acreage report missing" or "Adjuster hold - 5 days" in the row; recovery: the missing-item list links each document's producer.
- **Trust risk - a missing expected amount reads as $0** - prevention: "amount not published", never $0.00; recovery: the settlement entry fills it once posted.

## Emotional experience and pacing

- **Before:** low-grade vigilance - the season's risks are known but not yet realized.
- **During:** deliberate calm under a deadline; the incident card is the spike, and answering it should feel like competence, not panic.
- **After:** relief when a claim settles; resolve when one is denied, with a clear next step instead of a dead end.
- **Peak and ending:** surviving a shock with the farm solvent is the peak; the season recap's "you were covered when it mattered" is the ending. Remove dread of the unknown: every risk shown has a next action.

## Juice and feedback moments

- **Policy secured** (level 2): the coverage card fills to "Covered" with its dates; reduced motion: static badge; sound: a soft seal click, opt-in.
- **Incident contained** (level 2): the incident stage advances, the deadline resets and the cost is shown; reduced motion: static stage change; sound: one steady note, opt-in.
- **Claim paid** (level 3): the indemnity counts to the settled value on the ticket and the cash row updates once; reduced motion: final amount; sound: quiet completion, opt-in.
- **Denial with appeal path** (level 2): the amber card names the reason and the enabling documents; reduced motion: static card; sound: one low note, opt-in.
- The payable wall, claim form and appeal preview stay at level 1: calm under a decision.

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
- Incident playbooks, action ids, escalation and unmitigated-loss charges are engine rules (`emergency-response.ts`).
- Disaster aid eligibility, document requirements, acre caps, shared pools and payment timing are engine and program rules.
- The Night finance order (insurance billing and settlement, obligations) and bankruptcy outcomes are engine authority.
- Any value the engine does not publish, such as a forecast of a claim's final indemnity, keeps an honest unavailable state instead of a UI estimate.
