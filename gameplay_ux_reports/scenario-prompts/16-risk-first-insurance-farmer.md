# Risk-first / insurance-and-survival farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/16-risk-first-insurance-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current dashboard publishes the pieces of a solvency picture: policy rows with premium, deductible, claim status and indemnity on the Finance desk (`src/_astro/src/components/game/finance-desk.tsx:989-1081`, `:2072-2090`), an obligations list with a "~ = estimate · plain = settled" legend (`src/_astro/src/components/game/finance-desk.tsx:1670`, `:1680-1687`), an Integrity desk insurance table that says "APH and coverage as reported; indemnity may be..." (`src/_astro/src/components/game/integrity-desk.tsx:1553-1628`), and a Disaster desk with notice deadlines, document checklists, aid pools/acre caps and an incident recap carrying deadline, crew cost and loss per day (`src/_astro/src/components/game/disaster-desk.tsx:67-212`, `src/_elysia/app/src/protocol.ts:2758-2776`). The claim wizard warns about lapse, deadlines and missing evidence and labels indemnity an estimate (`src/_astro/src/game/insurance-plan.ts:183-222`). What is absent is the unified experience: no Solvency header or Coverage board with key dates and lapse chips, no horizon-sorted Payable wall that guarantees the highest-severity item is visible, no persistent incident card with priced playbook actions (the disaster view is an advisory recap), no claims tray with status stages/document readiness/appeal path, and no in-dialog receipts for enrolment, incident response or filing.

## What the prompt asks for

- See the real picture: insurance status, payable wall, cash projection, weather/event notices and work windows with actual deadlines.
- Be covered before it matters: enroll crop and non-crop policies, file acreage reports, know APH and sales-closing dates, see premiums/subsidies/lapse.
- Prevent before claiming: upkeep, payroll, compliance filings and PPE that change realized risk or penalties.
- Respond to incidents: open an incident, follow the playbook, act before the deadline, see cost and containment.
- File claims honestly: crop loss, prevented planting, non-crop loss, disaster aid and grants with evidence, notice windows and denial codes.
- Survive and close: premiums, indemnities, appeals, receivables, rent, payroll and tax settle once, ending solvent.
- A Finance desk with a Solvency header, Coverage board, Payable wall, Incident card, Claims tray and Seasonal weather strip, plus an Integrity desk for filings.
- Pickers with context beside names, acreage defaulted to planted acres, policy options bounded by the catalog band, and evidence as a dated document list, not free text.
- In-dialog receipts for enrolment, incident response and claim filing with coverage dates, incident stage and claim reference/status, plus "Do another".
- Warnings for lapse, claim notice window, unmitigated incident deadline, overdue payable and aid held as a receivable; never hide that a claim is not a payment or that an indemnity is an estimate until settled.
- Keyboard path with arrow-key payable wall, no colour-only status, text countdowns, 360 px one-column stacking, 44 px targets and axe-clean.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic desks, records or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Solvency header (cash, payable countdown, coverage) | partial | no | no | Generic cash/finance readouts; no unified solvency header (`src/_astro/src/components/game/finance-desk.tsx:1670`) |
| Policy cards with dates and lapse badge | partial | no | no | Policy rows show premium/deductible/status and indemnity (`src/_astro/src/components/game/finance-desk.tsx:989-1081`, `:2072-2090`) |
| APH / coverage honesty | yes | no | no | "APH and coverage as reported; indemnity may be..." (`src/_astro/src/components/game/integrity-desk.tsx:1553-1628`) |
| Crop enrollment with subsidy/deadlines | partial | partial | no | Wizard warning keys include insured acres, deadlines and evidence (`src/_astro/src/game/insurance-plan.ts:188-208`) |
| Acreage report / filings | partial | partial | no | Report/Reported controls on record rows (`src/_astro/src/components/game/integrity-desk.tsx:1192-1214`) |
| Payable wall horizon-sorted, severity visible | partial | no | no | Obligations list with estimate legend (`src/_astro/src/components/game/finance-desk.tsx:1680-1687`) |
| Persistent incident card with playbook costs | partial | no | no | Advisory response recap with deadline, crew cost, loss/day and remaining actions (`src/_astro/src/components/game/disaster-desk.tsx:158-212`) |
| Incident actions priced in the projection | yes | no | no | `remainingActionOptions` with `costCents` on the wire (`src/_elysia/app/src/protocol.ts:2767-2771`) |
| Claim tray with status stages | no | no | no | Claim status is a row word only (`src/_astro/src/components/game/finance-desk.tsx:1013-1015`) |
| Disaster aid documents and notice deadline | yes | partial | no | Notice countdown, document checklist, missing documents, pool and acre cap (`src/_astro/src/components/game/disaster-desk.tsx:67-150`, `:228-280`) |
| Appeal path for denial | no | no | no | No appeal card; denial copy only (`src/_astro/src/game/language.ts:108`, `:663-668`) |
| Estimate vs settled marker | yes | no | no | "~ = estimate · plain = settled"; indemnity labelled estimate (`src/_astro/src/game/finance-desk.tsx:1670`, `src/_astro/src/game/insurance-plan.ts:209-222`) |
| In-dialog receipts for enrolment/incident/claim | no | no | no | Claim wizard closes into a generic form (`src/_astro/src/components/game/insurance-claim-wizard.tsx:59-73`); receipts are generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`) |
| Empty / honest states | yes | no | no | "No incident is open this season" and "No state-backed filing yet" (`src/_astro/src/components/game/disaster-desk.tsx:150-181`) |

## Gaps

- No unified Solvency header; coverage dates, payable countdown and open incidents are spread across desks, so "you are covered until X" cannot be stated in one line.
- No Coverage board with premium, subsidy, net cost, sales-closing/acreage/premium-due dates and a lapse chip; `insurancePlan` warns about deadline keys (`src/_astro/src/game/insurance-plan.ts:188-196`) but does not render a date table.
- No horizon-sorted Payable wall with a guarantee that the highest-severity item is never truncated; obligations are a flat list (`src/_astro/src/components/game/finance-desk.tsx:1680-1687`).
- The incident surface is an advisory recap (`src/_astro/src/components/game/disaster-desk.tsx:158-167`), not a persistent actionable card with a countdown and priced playbook buttons, even though `remainingActionOptions` carries costs (`src/_elysia/app/src/protocol.ts:2767-2771`).
- No claims tray with draft/ready/filed/held/denied/appealed/paid stages, required-document checkmarks, notice-window position and an estimate marker per row.
- No appeal flow or denial card with a plain reason and the documents that would satisfy it; `language.ts:108`, `:663-668` are copy strings only.
- No non-crop claim path in the wizard; `CLAIM_ACTION` is generic and causes come from a fixed local list (`src/_astro/src/components/game/insurance-claim-wizard.tsx:17`, `:33-39`).
- Enrolment, incident response and claim filing do not end in receipts; the wizard calls `onOpenAction` then `onClose` (`src/_astro/src/components/game/insurance-claim-wizard.tsx:71-72`).
- Aid is not visibly separated as a receivable until posted; there is no "aid receivable" bucket.
- A missing expected amount could read as $0; there is no "amount not published" rule for claim estimates.

## Proposed UX

- Reuse the **Finance desk** shell for a Solvency header (cash, NAV, next payable with days, coverage summary, open incidents, "covered until X") and add a Coverage board, Payable wall and Claims tray as tabs/sections. Keep the Integrity desk for filings.
- **Coverage board**: one card per policy with coverage level, APH/limit, premium and subsidy, paid/due, sales-closing/acreage/premium-due dates and a lapse chip. Enrol opens the shared action dialog with a preview of premium, subsidy, net cost, deadline, what lapses and cash before → after; the dialog ends in a receipt with coverage dates.
- **Payable wall**: horizon-sorted rows for rent, payroll, tax, premium, loan and upkeep with amount, due date, funding source and pay action; the highest-severity item stays visible at 360 px and every row is arrow-key navigable. Upkeep posts cost and the risk it reduces.
- **Incident card**: promote the disaster recap into a persistent card with type, site, stage, a text countdown, playbook actions with `costCents` from the projection, containment effect and the unmitigated-loss warning. Never a disappearing toast. An `Open incident` and `Act` pair opens the action dialog with a receipt showing stage and cost.
- **Claims tray**: one row per claim with type, field/asset, status stage, required-document checkmarks, notice-window position and expected amount marked "estimate" or "not published". Filing consumes a dated document list, not free text; file, prevented-planting, non-crop, aid and grant claims each open through `InsuranceClaimWizard`, extended to end in a receipt with a claim reference and status.
- **Denial card**: plain reason, denial code in plain language, the documents that would satisfy it and a working `Appeal` action with a preview of evidence requirements. Aid receivables sit in a separate bucket until posted.
- **Season recap**: premiums paid, indemnities received, aid, incidents and costs, net insurance result and "what to change next year", reusing Records and the season recap shell.
- **Suggestions/inbox/journal**: deadlines and notices surface through the existing suggestions panel and inbox; every filing and posting gets a plain-language journal line.
- No new desk is required; the Finance desk, Integrity desk, Disaster desk, action dialog and Records cover the loop.

## Data and server needs

- Add typed `CoveragePolicyView`, `PayableItemView`, `IncidentView` and `ClaimView` slices to `DeskViews` (`src/_elysia/app/src/protocol.ts:2735-2839`): dates, subsidy, status, severity, documents, notice window, status stage, estimate flag and denial/appeal reason.
- Publish priced incident playbook actions as `remainingActionOptions` already does (`src/_elysia/app/src/protocol.ts:2767-2771`), plus containment effect and unmitigated loss.
- Publish claim status stages and a `not published` state when the engine has no expected amount; never let a blank render as $0.
- Publish aid/grant receivables separately from cash with a posting date.
- Publish a per-provider or per-program appeal path with evidence requirements and decision timing.
- Redaction: policy, field, claim and incident ids stay internal; pickers show human names with context. Claims and indemnities remain engine estimates until the Night posting.

## Accessibility

- Keyboard path: Finance desk → card → dialog → confirm, with focus trapped and restored; the payable wall is arrow-key navigable (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only status: covered, held, denied and overdue each carry an icon and a word; status tones in `insurancePlan` are supplemental (`src/_astro/src/game/insurance-plan.ts:165-170`).
- Money is tabular with $ units and cents where appropriate; dates are written out ("March 14, 12 days away"); countdowns are text as well as visual.
- Reduced motion turns off pulsing deadlines and count-ups; values stay (`src/_astro/src/styles/global.css:216-217`).
- The weather strip has a text summary and charts have table toggles; 8th-grade copy for APH, prevented planting, coinsurance, indemnity and appeal via the glossary.
- At 360 px the Coverage board, Payable wall, Incident card and Claims tray stack in one column with the payable list wrapping to amount/due-date lines; every row action is a 44 px target and the desk is axe-clean, with claim status names matching visible words.

## Player mental model and learnability

- **Prerequisites:** a loss can happen without warning; insurance trades a certain cost for uncertain coverage; a claim needs evidence and a deadline.
- **Likely misconception:** being insured means being paid, or a filed claim is a settled payment. Show status stages (filed, held, denied, appealed, paid) and the estimate-versus-settled marker; the denial is the teaching moment, not a bug.
- **First success:** enrolling one policy, filing the acreage report and seeing the coverage card turn complete.
- **Teaching order:** coverage → acreage report → payable wall → one incident and response → one crop-loss claim → a denial and appeal → aid.
- **Safe practice:** practice mode with a small insured field; claims drafted and inspected before filing; appeal previews evidence requirements.

## Usability risks

- **Insurance is bought and then forgotten** - prevention: coverage dates on the desk header and a pre-lapse warning; recovery: the lapse card shows the consequence and re-enrollment (`src/_astro/src/game/language.ts:665-670`).
- **A filed claim is read as money coming** - prevention: every row shows status and "estimate" until paid; recovery: the settlement entry reconciles the posted amount.
- **An incident deadline is missed because it was a toast** - prevention: a persistent card with a countdown; recovery: escalation shows cost and remaining actions (`src/_astro/src/components/game/disaster-desk.tsx:67-212`).
- **Aid is counted as cash before arrival** - prevention: a separate receivable bucket; recovery: the receivable clears visibly when paid.
- **Trust risk - a missing expected amount reads as $0** - prevention: "amount not published", never $0.00; recovery: the settlement entry fills it once posted.
- **A claim action is disabled with an invisible reason** - prevention: the greyed File claim shows "Acreage report missing" or "Adjuster hold - 5 days" in the row; recovery: the missing-item list links each document's producer.

## Emotional experience and pacing

- **Before:** low-grade vigilance - the season's risks are known but not realized.
- **During:** deliberate calm under a deadline; the incident card is the spike, and answering it should feel like competence, not panic.
- **After:** relief when a claim settles; resolve when denied, with a clear next step instead of a dead end.
- **Peak and ending:** surviving a shock solvent is the peak; the recap's "you were covered when it mattered" is the ending. Remove dread of the unknown: every risk shown has a next action.

## Juice and feedback moments

- **Policy secured** (level 2): the coverage card fills to "Covered" with dates; reduced motion: static badge; sound: a soft seal click, opt-in.
- **Incident contained** (level 2): the stage advances and the deadline resets with cost shown; reduced motion: static stage; sound: one steady note, opt-in.
- **Claim paid** (level 3): the indemnity counts to the settled value on the ticket and cash updates once; reduced motion: final amount; sound: quiet completion, opt-in.
- **Denial with appeal path** (level 2): an amber card names the reason and enabling documents; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces stay at level 1; no celebration plays over the claim or appeal form.

## Open questions

- Should the player see expected claim value before filing, or learn it from the settlement?
- Is the payable wall or the coverage board the better first screen for a student who has never run a business?
- How should an unmitigated loss be shown so it teaches without feeling punitive?
- Can the engine publish claim status stages and appeal outcomes, or must the tray stay a set of "not published" cells?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A policy card shows coverage, premium, subsidy, key dates and a lapse state.
- [ ] A claim row shows its status stage, required documents, notice window and estimate-versus-paid marker.
- [ ] A denial is shown with a plain-language reason and a working appeal path.
- [ ] An open incident is a persistent card with a countdown, playbook actions and costs - never only a toast.
- [ ] Aid and indemnity receivables are separate from cash until posted; the payable wall shows every obligation with its date.
- [ ] The season recap separates premiums, indemnities, aid, incident costs and net result.
- [ ] No raw tool name, JSON or policy/field/claim id appears on the desk; pickers show human names with context.
- [ ] Acreage is bounded/defaulted to planted acres; money is $ unit-labelled and tabular; a missing estimate says "not published", never $0.
- [ ] Premium and claim dialogs show current state next to the choice and the full deal before commitment, ending in an in-dialog receipt.
- [ ] The Finance desk is axe-clean at 360 px with no horizontal overflow; a test names the claim status marker and the persistent incident countdown.

## Core dependencies (out of scope)

- APH, price derivation, indemnity math, prevented-planting settlement, policy limits, coinsurance and lapse rules are engine authority; the UI displays them.
- Incident playbooks, action ids, escalation and unmitigated-loss charges are engine rules.
- Disaster aid eligibility, document requirements, acre caps, shared pools and payment timing are engine/program rules.
- The Night finance order (insurance billing and settlement, obligations) and bankruptcy outcomes are engine authority.
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate.
