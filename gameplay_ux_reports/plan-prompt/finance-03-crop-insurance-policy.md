# Crop insurance policy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-03-crop-insurance-policy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - policies appear in a table with a detail drawer (coverage, premium, deductible, expiry, claim status, APH, estimated indemnity, appeal days), the live RMA deadlines reach the deadline rail, and a three-step claim wizard exists, but there is no per-crop policy card with three deadline rows, no indemnity math, no adjuster report or appeal panel, and no true claim preview because insurance tools are not dry-runnable.

## What the prompt asks for

- One policy per crop, understandable: coverage, premium, deadlines, what is covered, what is not.
- The three deadlines (sales / acreage / report) from the live policy, with reminders before each.
- The prevented-planting path (55% factor) as a separate claim path.
- The indemnity calculation shown when a claim is filed, with the numbers.
- The whole policy life: buy, report, claim, adjust, appeal, settle, renew.
- Premium billing and cash consequences clear.
- Deadlines and claim status impossible to miss.
- Guided Farm: Finance card "Crop insurance", Plan-queue "Insure corn", field quick action "File a claim", Inbox reminders and claim updates, journal, suggestion "Acreage report due in 5 days".
- Manual: insurance tools (create, report acreage, file claim, appeal, inspect), policy detail, ledger.
- AI cockpit: trace of the policy choice, deadline actions, claim and settlement.
- A policy card, a deadline rail with one-click actions, policy detail with exclusions, a claim wizard with a review page, an adjuster report, an appeal panel and a ledger.
- Before: coverage vs premium, what is covered, the deadline calendar.
- After: "Acreage reported - 120 acres of corn on day 74 of 74."
- Deadline: amber at 7 days, red at 1 day.
- Claim: filed status and inspection day; a line-by-line indemnity; denial reason plus appeal; a fraud notice in plain language.
- One source of truth: the live policy record's dates, never old promotional dates.
- Tutorial chain: buy a policy → report acreage → read the premium line.
- Accessibility: keyboard wizard and deadline actions, dates and amounts with units, claim status icon+text, field hints and error links, reduced motion, step announcements.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card per crop with countdown | partial | partial | no | Policies table (`finance-desk.tsx:1314-1421`) and detail drawer (`finance-desk.tsx:1397-1420`); no status card with a deadline countdown |
| Three deadlines from the live policy, one-click | partial | partial | no | Deadline rail groups them in Play (`evidence-lists.tsx:272-340`); RMA and per-policy deadlines come from policy fields (`observe-alerts.ts:626-675`); only the acreage and premium rows carry enabling tools |
| Coverage, premium, deductible before buying | partial | partial | no | The policy record shows them after enrollment (`finance-desk.tsx:1324-1391`); the enroll form (`insurance.ts:181-410`) has no coverage-vs-premium comparison |
| Exclusions and what is not covered | no | no | no | No exclusions view exists |
| Claim wizard with review and estimate | partial | partial | no | Three steps with policy, cause chips, acres, note and estimate preview (`insurance-claim-wizard.tsx:73-111`, `148-196`); the estimate is client-derived (`insurance-plan.ts:154-232`), not an engine quote |
| Prevented planting as a separate explained path | partial | partial | no | Catalog action `pp-claim` (`action-catalog.ts:915-920`) and `claim_prevented_planting` (`insurance.ts:693`); the 55% factor is engine-side (`calibrated-finance.ts:146-208`, `insurance-engine.ts:423`) and never explained on screen |
| Indemnity math visible | partial | partial | no | One number labelled estimate in the drawer (`finance-desk.tsx:444-451`) and the wizard (`insurance-plan.ts:208-221`); no line-by-line expected production × price × coverage − actual |
| Adjuster report and status | partial | partial | no | Claim status is a badge (`finance-desk.tsx:1384-1390`) and a field; `report_crop_loss` starts a 7-day adjuster hold (`insurance.ts:419-440`, `calibrated-finance.ts:225`) but no timeline is shown |
| Appeal path | partial | partial | no | `appeal_insurance_denial` (`insurance.ts:948`) and appeal days left in the drawer (`finance-desk.tsx:452-459`); no appeal panel with grounds and timeline |
| Premium billing and cash consequence | partial | partial | no | Premium deadline carries the amount (`observe-alerts.ts:670-675`); the Night pass bills it, and no card shows paid/unpaid |
| Renew | partial | partial | no | `enroll_insurance` action=renew (`insurance.ts:181-186`); non-crop uses `renew_non_crop_policy` (`insurance.ts:1405`); no renewal card |
| Live policy dates only | yes | yes | no | Per-policy sales/acreage/premium days are read from the policy record (`observe-alerts.ts:658-675`, `insurance-engine.ts:271-282`) |
| AI trace of policy, deadlines, claim, settlement | no | no | no | Trace groups tool calls by round and domain (`decision-trace.ts:166-241`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- There is no policy card: the Policies table plus a drawer (`finance-desk.tsx:1314-1420`) does not give each crop a status, countdown and next action at a glance.
- The three deadlines are not presented as a per-policy rail with three rows; the global deadline list mixes insurance with leases and filings (`evidence-lists.tsx:272-340`), and the sales-closing row has no enabling tool while the acreage row points at the FSA `file_acreage_report` tool (`observe-alerts.ts:626-641`), not at an insurance report.
- The claim wizard's numbers are not engine numbers. Insurance is absent from `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so the preview cannot run `report_crop_loss`; the wizard assembles an estimate from record fields (`insurance-plan.ts:154-232`) and then opens the raw form.
- No exclusions view exists, so "what is covered, what is not" is unanswerable before a claim is denied.
- The indemnity is a single estimate line (`finance-desk.tsx:444-451`); the formula's inputs are not shown.
- Prevented planting is a generic action with a 55% factor hidden in the engine (`calibrated-finance.ts:146-208`); nothing explains the difference from a normal loss.
- There is no adjuster timeline, no fraud-notice surface and no appeal panel; the appeal is a raw tool (`insurance.ts:948`).
- Premium paid/unpaid state is not shown; only the due amount on the deadline row (`observe-alerts.ts:670-675`).
- The flower crops have no RMA bushel policy (`insurance-engine.ts:44-49`), a scope fact the enroll form should state rather than refuse silently.

## Proposed UX

- **Policy card** in the Money desk, one per crop: crop, coverage level, acres, premium, status (`active` / `lapsed` / `claim open`), a three-row deadline rail (`Sales closing · day 74 · closed`, `Acreage report · day 196 · 12 days · Report`, `Premium · day 227 · $1,840 · Pay`) and a claim chip.
- **Policy detail drawer**: coverage summary, premium schedule, exclusions in plain language, prevented-planting note (`55% of your coverage, a separate path`), and the claim history.
- **Claim wizard**: cause → affected acres → evidence checklist → review with an `Estimated indemnity` block that always prints the formula line by line, labelled `estimate until the adjuster settles`, and a `This is not a quote` note while insurance preview is unavailable.
- **Adjuster report**: inspection findings, approved/denied reason and the indemnity math, with a status timeline (filed → inspected → approved/denied → settled).
- **Appeal panel**: grounds, timeline, days left and status, opened from a denial.
- **Prevented-planting card**: explains the 55% factor with a worked example beside a normal-loss example.
- **Renewal card**: last season's premium and indemnity, next-season coverage choice, and the sales-closing date.
- **Primary flow:** plant an insurable crop → open the policy card → choose coverage → report acreage before day 196 → file a claim when loss occurs → read the adjuster's math → settle or appeal → renew.
- **Mode labels:** an agent explanation reads `Human + advisor`; filing reads `Human`; the cockpit replay reads `AI`.

## Data and server needs

- Extend the policy projection with per-crop status, all three live deadline days, premium paid state, claim stage, adjuster findings and indemnity inputs; the record currently carries flat fields (`protocol.ts:1160-1180` style records; `finance-plan.ts:530-560`).
- Add an insurance preview path (or a read-only quote tool) so the wizard shows engine numbers; today insurance is not in `DRY_RUN_DOMAINS` (`registry.ts:218-230`).
- Project the indemnity formula inputs (expected production, projected price, coverage, actual production) as labelled fields, never a caller-entered value.
- Include the policy's own deadlines only (`insurance-engine.ts:271-282`), keeping older catalog dates out of the UI.
- Carry the 55% prevented-planting factor and a one-line explanation from the server (`calibrated-finance.ts:247`).
- Expose the appeal deadline and denial reason from the claim record (`insurance.ts:948`).
- Add claim lifecycle events to the inbox projection so the wizard's outcome is inspectable.

## Accessibility

- Keyboard: wizard steps, cause chips, acres field, deadline actions and appeal; step changes are announced.
- Dates and amounts with units (`day 196 · 12 days`, `$1,840`).
- Claim status is icon plus text (`Filed`, `Adjuster hold`, `Denied · appealable`).
- Form fields have hints and error links back to the field.
- Reduced motion: settlement lines appear at once; no counting animation required for meaning.
- Screen-reader captions on the policy and deadline tables.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop can fail and that a policy is a contract with dates and exclusions.
- **Likely misconception:** insurance pays for any loss automatically. A claim needs a covered cause, evidence and an adjuster, and the indemnity uses expected production, price and coverage.
- **First success:** buy a policy, report acreage before the deadline and read the premium line in the ledger.
- **Teaching order:** coverage and premium → the three deadlines → reporting acreage → filing a claim → the indemnity math → appeal and renewal.
- **Safe practice:** a practice policy on a small acreage lets the first report and claim run without risking the season.

## Usability risks

- **Missing a deadline** - prevention: the three-row rail counts down each date, amber at 7 days and red at 1; recovery: "Coverage lapsed" explains renewal or the risk accepted.
- **Assuming prevented planting pays like a normal loss** - prevention: the claim type shows the 55% factor as a separate path with a worked example; recovery: the adjuster report shows the calculation.
- **Trust risk: reading an old promotional date** - prevention: the card shows only live policy dates; recovery: the detail links each date to the policy record.
- **Treating a denial as final** - prevention: every denial carries a reason and an appeal button; recovery: the appeal panel keeps grounds and timeline.

## Emotional experience and pacing

- **Before:** caution and a little paperwork dread.
- **During:** attentiveness around deadlines; worry when a loss appears.
- **After:** fairness when a claim settles; resolve when it is denied.
- **Peak and ending:** the adjuster's indemnity number is the peak; the renewal decision is the ending. Remove the feeling that the policy is a mystery box.

## Juice and feedback moments

- **Acreage reported** (level 2): the deadline row stamps "reported" and the countdown stops; reduced motion: instant stamp; sound: paper stamp, opt-in.
- **Claim filed** (level 1, decision surface): the wizard closes into a status timeline; reduced motion: same; sound: none.
- **Indemnity settled** (level 3, milestone): the calculation lines reveal one by one and the net lands; reduced motion: full calculation at once; sound: none.
- **Deadline warning** (level 1): the amber-then-red row holds text, not just colour; reduced motion: same; sound: none.

## Open questions

- Are three deadlines too many for a first policy, and which should the tutorial show?
- Does the 55% prevented-planting factor need a worked example before it is understood?
- What makes an appeal feel fair rather than a gamble?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, report, claim and read the settlement without JSON.
- [ ] The three deadlines are shown from the live policy and can be acted on.
- [ ] Coverage, premium and exclusions are clear before buying.
- [ ] Prevented planting is a separate, explained path.
- [ ] The indemnity math is visible at settlement and labelled as an estimate before it.
- [ ] Denials are explained and appealable.
- [ ] Premium billing and indemnity receipts post once.
- [ ] No stale catalog date can appear beside a live policy date.

## Core dependencies (out of scope)

- Coverage, premium, indemnity and prevented-planting math live in the engine (`insurance-engine.ts`, `calibrated-finance.ts:146-208`).
- Legacy and live deadline dates have differed; the UI displays the live policy dates only (`insurance-engine.ts:271-282`).
- Adjuster standing and fraud-fine handling are engine fairness rules; the UI can only report the outcome.
- Dry-run support for insurance tools is a core capability gap (`registry.ts:218-230`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - There is no policy card: the Policies table plus a drawer (`finance-desk.tsx:1314-1420`) does not give each crop a status, countdown and next action at a glance. - still open
  - The three deadlines are not presented as a per-policy rail with three rows; the global deadline list mixes insurance with leases and filings (`evidence-lists.tsx:272-340`), and the sales-closing row has no enabling tool while the acreage row points at the FSA `file_acreage_report` tool (`observe-alerts.ts:626-641`), not at an insurance report. - still open
  - The claim wizard's numbers are not engine numbers. Insurance is absent from `DRY_RUN_DOMAINS` (`registry.ts:218-230`), so the preview cannot run `report_crop_loss`; the wizard assembles an estimate from record fields (`insurance-plan.ts:154-232`) and then opens the raw form. - still open
  - No exclusions view exists, so "what is covered, what is not" is unanswerable before a claim is denied. - still open
  - The indemnity is a single estimate line (`finance-desk.tsx:444-451`); the formula's inputs are not shown. - still open
  - Prevented planting is a generic action with a 55% factor hidden in the engine (`calibrated-finance.ts:146-208`); nothing explains the difference from a normal loss. - still open
  - There is no adjuster timeline, no fraud-notice surface and no appeal panel; the appeal is a raw tool (`insurance.ts:948`). - still open
  - Premium paid/unpaid state is not shown; only the due amount on the deadline row (`observe-alerts.ts:670-675`). - still open
  - The flower crops have no RMA bushel policy (`insurance-engine.ts:44-49`), a scope fact the enroll form should state rather than refuse silently. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
