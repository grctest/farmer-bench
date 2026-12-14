# Risk-first / insurance-and-survival farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/16-risk-first-insurance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Finance desk already shows policy terms, a Guided claim wizard, obligations and a finance calendar, the Integrity desk links insurance evidence to indemnity, and incidents exist as engine state and tools; but there is no Solvency header, Coverage board, Incident card, Claims tray, aid receivable bucket or insurance-line season recap.

## What the prompt asks for

- See the real picture in one read: insurance status, payable wall, cash projection, weather and event notices, and work windows with actual deadlines.
- Be covered before it matters: enroll crop and non-crop policies, file acreage reports, know APH and sales-closing dates, and see premiums, subsidies and lapse behavior.
- Prevent before claiming: upkeep, payroll, compliance filings and PPE that change realized risk or penalties rather than recording intent.
- Respond to incidents: open an incident, follow the playbook, act before the deadline, and see the cost and containment of each action.
- File claims honestly and on time: crop loss, prevented planting, non-crop loss, disaster aid and grants, with evidence, notice windows and denial codes.
- Survive and close: premiums, indemnities, appeals, receivables, rent, payroll and tax settle once, and the season ends solvent.
- A Finance desk with a Solvency header, Coverage board, Payable wall, Incident card, Claims tray, Seasonal weather strip, and the Integrity desk for filings.
- Preview before commitment: premium and subsidy, the deadline and what lapses, upkeep cost and the risk it reduces, incident action cost and deadline, claim readiness with missing documents.
- Never hide that a claim is not a payment, that an indemnity is an estimate until settled, that an appeal may take time, or that a policy has lapsed.
- Accessibility: keyboard desk -> card -> dialog -> confirm, no color-only status, written-out dates, text countdowns, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Solvency header: cash, NAV, next payable, coverage summary, open incidents | partial | partial | partial | `finance-desk.tsx:480-488` chips cash/debt/NAV/operating line/nearest deadline; no coverage summary, incident count or "covered until X" |
| Coverage board with one card per policy | partial | partial | partial | "Policies" table and detail drawer (`finance-desk.tsx:1314-1424`); rows from `policyRows` (`finance-plan.ts:479-514`) and `policyDetail` (516-575); fields appear only if the record reports them |
| Enroll crop insurance with options | partial | yes | partial | `enroll-insurance` (`action-catalog.ts:921-927`); no policy-option comparison screen |
| Enroll or renew a non-crop policy | partial | partial | partial | Same generic policy table; `noncrop-claim` (`action-catalog.ts:907-913`) |
| File an acreage report | partial | yes | partial | `integrity-desk.tsx:45-49` draws an "Insurance evidence -> indemnity" chain over generic records; no acreage-report flow or late-filing consequence |
| Payable wall with pay action and funding source | partial | partial | partial | Obligations list (`finance-desk.tsx:1020-1044`) and finance calendar (1071-1085); no per-item Pay verb or funding source |
| Incident card with playbook and countdown | no | no | no | Incident tools exist (`emergency-response.ts:23,47,100`) and incidents are projected (`observe-views.ts:1718-1737`), but the only UI mention is a wizard step label (`insurance-claim-wizard.tsx:76-81,151`) |
| Claims tray with status stages, documents, window, estimate | partial | partial | partial | `claimStatus` badge in the policy table (`finance-desk.tsx:1385-1390`); the wizard files one claim; no stages, document checklist or notice-window position |
| Guided claim flow | partial | yes | no | "Guided claim" button (`finance-desk.tsx:503-521`) opens `InsuranceClaimWizard` with Policy, Incident and Review steps (`insurance-claim-wizard.tsx:76-81`) |
| Claim readiness and missing documents | partial | partial | no | `insurancePlan` warns on status, deadline, acres over insured and empty evidence (`insurance-plan.ts:154-232`) |
| Appeal a denial with a path | partial | yes | partial | `appealDaysLeft` is surfaced (`finance-plan.ts:548`); the engine has `appeal_insurance_denial` (`insurance.ts:948-1007`) but the catalog only offers `appeal-default` for contract default (`action-catalog.ts:769-773`) |
| Disaster aid / grant application | partial | yes | partial | Programs desk with applications, financials, timeline, spot check and audit (`programs-desk.tsx:30-32,107-148`); `ProgramApplicationWizard` steps (`program-application-wizard.tsx:90-96`) |
| Aid receivable kept separate from cash | no | no | no | No receivable bucket in the Finance desk; NAV buckets only (`finance-plan.ts:397-474`) |
| Seasonal weather and event strip | partial | partial | partial | `farm-summary.tsx:83-87` shows today's high/low/rain only; market events live in the Market desk |
| Season recap of premiums, indemnities, aid, incidents | partial | partial | partial | `season-recap.ts:139-163` separates settled and estimated money rows but has no insurance lines |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- `src/_astro/src/components/game/finance-desk.tsx` has no Solvency header, Coverage board, Claims tray or Incident card; it is a portfolio browser plus separate panels.
- No incident surface exists in `src/_astro/src/components/game/`, even though the engine has open/respond/status tools and a typed incident projection with deadline, remaining actions and daily loss.
- No claims tray: `PolicyRow.claimStatus` (`finance-plan.ts:57`) is one string, and the wizard (`insurance-claim-wizard.tsx`) files a single claim with no document checklist, notice-window position or estimate-versus-paid marker.
- No acreage-report flow. `integrity-desk.tsx` is a generic record-chain desk and never says the report is what makes a claim possible.
- No payable wall with horizon sorting, funding source and a Pay verb. The Finance desk lists deadlines and a calendar but has no action per item and no severity pinning.
- No aid receivable bucket: `navBreakdown` (`finance-plan.ts:441-474`) groups reported asset/liability fields, but a pending aid payment is not separated from cash anywhere.
- No seasonal weather strip with event stages or work windows; `farm-summary.tsx:83-87` shows only today.
- The season recap (`season-recap.ts:139-163`) has no premium, indemnity, aid, incident-cost or net-insurance line.
- `DeskViews.finance` is `unknown` (`protocol.ts:934`), so the desk reads raw record fields by regex and cannot guarantee a lapse badge, coverage level or subsidy.

## Proposed UX

- **Solvency header:** cash, NAV, next payable with days, coverage summary (policies, premiums due), open incidents, and one line - "You are covered until March 14" - each number engine-settled or labeled estimate.
- **Coverage board:** one card per policy - crop or asset, coverage level, APH or limit, premium and subsidy, paid or due, key dates (sales closing, acreage, premium due) and a lapse badge with the consequence.
- **Payable wall:** horizon-sorted rent, payroll, tax, premium, loan and upkeep rows with amount, due date, funding source and a Pay action; the highest-severity item is pinned and nothing is truncated silently.
- **Incident card:** type, site, stage, deadline countdown, playbook actions with cost and effect, and the unmitigated-loss warning. It persists until resolved and is never a toast.
- **Claims tray:** one row per claim - type, field or asset, status stage (draft, ready, filed, held, denied, appealed, paid), required documents with checkmarks, notice-window position and expected amount marked estimate until paid. A denial row names the reason in plain language and links the appeal.
- **Weather and event strip:** forecast, extreme warnings, work windows, and the event stages that can trigger a claim, with a text summary.
- **Season recap:** premiums paid, indemnities received, aid, appeals, incident costs and the net insurance result, plus a plain "what to change next year".
- **Primary flow:** Finance desk -> Solvency header -> Coverage board -> Enroll -> compare options -> read premium, subsidy and dates -> confirm -> card turns Covered. Then Claims tray -> New claim -> field and cause -> readiness checklist -> file -> reference number in the journal.
- **Empty state:** "No coverage yet. The Coverage board starts with one crop policy; the acreage report is what makes a claim possible."

## Data and server needs

- Type the `finance` desk slice (`protocol.ts:934`) or add an `insurance` block: policies with coverage level, APH, premium, subsidy, paid/due, key dates and lapse state; claims with stage, documents, notice window, estimate and paid amount; incidents with stage, deadline and playbook actions.
- Add an `incidents` list and an `aidReceivables` list to `TurnContext`, kept separate from `finance.cashCents`, and project the existing incident observation (`observe-views.ts:1718-1737`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for enrollment, upkeep, incident actions and claims with cost, deadline and evidence lines.
- Add a denial code and appeal path to the claim projection, and reuse `InboxEntryView` for notices and reference numbers.
- Map `open_incident`, `respond_to_incident`, `get_incident_status` and `appeal_insurance_denial` into `action-catalog.ts` with guided verbs and targets.
- Keep `redactSeeds`; ensure policy limits and claim amounts survive redaction where intended.

## Accessibility

- Keyboard path: Finance tab -> policy card -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs, and the payable wall needs arrow-key navigation.
- No color-only status: covered, held, denied and overdue each carry an icon and a word.
- Money is tabular with units; dates are written out ("March 14, 12 days away") rather than day ordinals alone.
- Countdowns are text as well as visual; reduced motion turns off pulsing deadlines (`juice.ts:8-12` keeps AI at 0-1 and Manual at 1).
- The weather strip has a text summary; any chart has a table toggle.
- 8th-grade copy; APH, prevented planting, coinsurance, indemnity and appeal are explained on first use (`glossary.ts:257-278`).

## Player mental model and learnability

- **Prerequisites:** a loss can happen without warning; insurance trades a certain cost for coverage of an uncertain one; a claim needs evidence and a deadline.
- **Likely misconception:** being insured means being paid, or a filed claim is a settled payment. The claims tray must show filed, held, denied, appealed and paid stages and an estimate-versus-settled marker; the denial is the teaching moment, not a bug.
- **First success:** enrolling one policy and filing the acreage report, then seeing the coverage card turn complete.
- **Teaching order:** coverage -> acreage report -> payable wall -> one incident and response -> one crop-loss claim -> a denial and appeal -> aid.
- **Safe practice:** practice mode with a small insured field; a claim can be drafted and inspected before filing; an appeal previews its evidence requirements.

## Usability risks

- **Insurance is bought and then forgotten** - prevention: policy dates live on the desk header and a lapse warning appears before it happens; recovery: the lapse card shows the consequence and the re-enrollment path.
- **A filed claim is read as money coming** - prevention: every claim row shows status and "estimate" until paid; recovery: the settlement entry reconciles the amount actually posted.
- **An incident deadline is missed because it was a toast** - prevention: an open incident is a persistent card with a countdown; recovery: the escalation is shown with its cost and what can still be done.
- **Aid is counted as cash before it arrives** - prevention: the aid receivable sits in its own bucket, not cash; recovery: the receivable clears visibly when paid.

## Emotional experience and pacing

- **Before:** low-grade vigilance - the season's risks are known but not yet realized.
- **During:** deliberate calm under a deadline; the incident card is the spike, and answering it should feel like competence, not panic.
- **After:** relief when a claim settles; resolve when one is denied, with a clear next step instead of a dead end.
- **Peak and ending:** surviving a shock with the farm solvent is the peak; the season recap's "you were covered when it mattered" is the ending. Remove dread of the unknown: every risk shown has a next action.

## Juice and feedback moments

- **Policy secured** (level 2): the coverage card fills to "Covered" with its dates; reduced motion: static badge; sound: a soft seal click, opt-in.
- **Incident contained** (level 2): the stage advances and the deadline resets with the cost shown; reduced motion: static stage change; sound: one steady note, opt-in.
- **Claim paid** (level 3): the indemnity counts to the settled value and the cash row updates once; reduced motion: final amount; sound: quiet completion, opt-in.
- **Denial with appeal path** (level 2): an amber card names the reason and the enabling documents; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see the expected claim value before filing, or learn it from the settlement?
- Is the payable wall or the coverage board the better first screen for a student who has never run a business?
- How should an unmitigated loss be shown so it teaches without feeling punitive?
- Does the incident projection need an explicit "site" and "stage" field before the Incident card can be built, or can it start from kind and remaining actions?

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

## Core dependencies (out of scope)

- APH, price derivation, indemnity math, prevented-planting settlement, policy limits, coinsurance and lapse rules are engine authority; the UI displays them.
- Incident playbooks, action ids, escalation and unmitigated-loss charges are engine rules.
- Disaster aid eligibility, document requirements, acre caps, shared pools and payment timing are engine/program rules.
- The Night finance order (insurance billing and settlement, obligations) and bankruptcy outcomes are engine authority.
- Any value the engine does not publish (for example a forecast of a claim's final indemnity) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `src/_astro/src/components/game/finance-desk.tsx` has no Solvency header, Coverage board, Claims tray or Incident card; it is a portfolio browser plus separate panels.
  - No incident surface exists in `src/_astro/src/components/game/`, even though the engine has open/respond/status tools and a typed incident projection with deadline, remaining actions and daily loss.
  - No claims tray: `PolicyRow.claimStatus` (`finance-plan.ts:57`) is one string, and the wizard (`insurance-claim-wizard.tsx`) files a single claim with no document checklist, notice-window position or estimate-versus-paid marker.
  - No acreage-report flow. `integrity-desk.tsx` is a generic record-chain desk and never says the report is what makes a claim possible.
  - No payable wall with horizon sorting, funding source and a Pay verb. The Finance desk lists deadlines and a calendar but has no action per item and no severity pinning.
  - No aid receivable bucket: `navBreakdown` (`finance-plan.ts:441-474`) groups reported asset/liability fields, but a pending aid payment is not separated from cash anywhere.
  - No seasonal weather strip with event stages or work windows; `farm-summary.tsx:83-87` shows only today.
  - The season recap (`season-recap.ts:139-163`) has no premium, indemnity, aid, incident-cost or net-insurance line.
  - `DeskViews.finance` is `unknown` (`protocol.ts:934`), so the desk reads raw record fields by regex and cannot guarantee a lapse badge, coverage level or subsidy.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
