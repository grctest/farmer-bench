# Crop insurance policy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-03-crop-insurance-policy.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Policies table shows coverage, premium, deductible, expiry day and claim status with an in-place detail drawer (`finance-desk.tsx:2016-2123`), and a real 3-step Insurance claim wizard (Policy → Incident → Review) previews the policy, cause, acres, warnings and an indemnity explicitly labelled "estimate at adjuster review" (`insurance-claim-wizard.tsx:19-202`, `insurance-plan.ts:155-233`). Curated actions cover enrolling, filing a prevented-planting claim and filing the acreage report (`action-catalog.ts:1346-1366`, `:1536-1542`). What is missing is the deadline system as a first-class surface: there is no three-deadline rail (sales/acreage/report) read from the live policy, no 55% prevented-planting explanation in the wizard, no adjuster status timeline or appeal panel, and no buying dialog that shows coverage against premium and exclusions before commitment. The policy id is printed raw in the wizard.

## What the prompt asks for

- Make one policy per crop understandable: coverage, premium, deadlines, covered and excluded causes.
- Teach the three deadlines from the live policy, with reminders before each.
- Make the prevented-planting path real (55% factor) as a separate claim path.
- Show the indemnity calculation when a claim is filed, with the numbers.
- Support buy, report, claim, adjust, appeal, settle and renew.
- Keep premium billing and cash consequences clear; deadlines and claim status impossible to miss.
- Guided Farm: Finance card, "Insure corn" chore, "File a claim" field action, Inbox reminders, journal, acreage suggestion.
- Manual: create policy, report acreage, file claim, appeal, inspect policy, ledger.
- AI cockpit: trace policy choice, deadline actions, claim and settlement.
- Crop from planted crops, coverage level showing premium per level, acres bounded, three dates read-only from the live policy.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy rows with coverage, premium, deductible, expiry, claim status | yes | yes | no | Policies table with caption and detail drawer (`finance-desk.tsx:2016-2123`) |
| Policy detail terms | partial | partial | no | `MetricList` drawer from published fields (`finance-desk.tsx:2099-2122`) |
| Enroll / renew actions | partial | partial | no | "Enroll insurance" curated (`action-catalog.ts:1360-1366`); generic form |
| Three-deadline rail from the live policy | no | no | no | No deadline-rail symbol for policies; obligations are generic (`finance-desk.tsx:1679-1747`) |
| Deadline countdown with amber/red | partial | partial | no | `insurancePlan` warns only for dates within 14 days (`insurance-plan.ts:188-196`) |
| Acreage report action | partial | partial | no | "File the acreage report" curated (`action-catalog.ts:1536-1542`) |
| Claim wizard with policy, cause, acres, note | yes | yes | no | `InsuranceClaimWizard` 3-step flow (`insurance-claim-wizard.tsx:75-115`, `:116-199`) |
| Indemnity labelled estimate | yes | yes | no | "estimate at adjuster review" preview line (`insurance-plan.ts:209-222`) |
| Claim warnings (lapsed, acres, evidence, deadline) | yes | yes | no | Warning lines in `insurancePlan` (`insurance-plan.ts:183-208`) |
| Prevented-planting path | partial | partial | no | "File a prevented-planting claim" action (`action-catalog.ts:1353-1359`); no 55% explanation in UI |
| Adjuster status / appeal timeline | no | partial | no | Claim status published as a badge (`finance-desk.tsx:2086-2092`); no appeal panel |
| Buying dialog with coverage vs premium and exclusions | no | partial | no | No buy-policy dialog; enroll is a generic form |
| Inbox reminders and claim receipt | partial | partial | no | Alerts carry `enablingTool` (`protocol.ts:1594-1599`); generic receipt stays open (`action-dialog.tsx:1043-1134`) |
| No raw policy id on player surfaces | no | no | no | Wizard policy buttons print `entry.id` in `font-mono` (`insurance-claim-wizard.tsx:138`); table ids are monospace buttons (`finance-desk.tsx:2056-2063`) |
| AI replay of a policy year | no | no | partial | Insurance tools fall to `other` (`decision-trace.ts:94-103`) |

## Gaps

- **No three-deadline rail.** The prompt's sales/acreage/report deadlines are not projected as three rows with dates, days left and one-click actions. `insurancePlan` only emits a generic warning when any date field is within 14 days (`insurance-plan.ts:188-196`), and the obligations rail is not policy-specific (`finance-desk.tsx:1679-1747`).
- **Prevented planting is an unlabelled action.** `claim_prevented_planting` has a human label (`action-catalog.ts:1353-1359`) and the engine applies a 55% factor, but no UI copy explains the factor or the separate path. The wizard's cause list is hail/frost/drought/flood/disease/fire/wind/other (`insurance-plan.ts:48-57`) with no prevented-planting option.
- **No adjuster or appeal surface.** The policy table shows a claim-status badge (`finance-desk.tsx:2086-2092`) but there is no filed → inspected → approved → denied timeline, no reason, and no appeal button.
- **No buy dialog.** Coverage, premium and exclusions are not shown together before enrollment; the "Enroll insurance" action opens a generic schema form (`action-catalog.ts:1360-1366`, `schema-form.tsx:320-469`).
- **Raw policy id in the wizard.** `insurance-claim-wizard.tsx:138` renders `entry.id` in `font-mono`; the policy table does the same (`finance-desk.tsx:2056-2063`), contrary to naming by crop and coverage level.
- **Dates may be stale.** The wizard reads `daysUntil` from policy fields with a `Date.parse` fallback to wall-clock time (`insurance-plan.ts:112-119`), which can disagree with the game day; the prompt warns that legacy and live deadline dates have differed.
- **No AI insurance domain.** `enroll_insurance`, `claim_*` and appeal tools fall to `other` (`decision-trace.ts:94-103`).

## Proposed UX

- **Finance card (extend `FinanceDesk`, no new desk):** keep the Policies table, rename the policy by crop and coverage level, and add a three-row deadline rail — Sales closing, Acreage report, Production report — each with date, days left and a one-click action. Read dates only from the live policy record, never from promotional copy.
- **Buy dialog (reuse `ActionDialog`):** crop from planted crops, coverage level as a select showing premium per level, read-only premium from the policy, and exclusions in plain words. The Review step shows coverage against premium and all three deadlines before `Buy policy`.
- **Claim wizard (reuse `InsuranceClaimWizard`):** keep the 3 steps and the estimate preview, add `Prevented planting` as a fourth cause/type that opens a separate path with the 55% factor explained in words, and show the indemnity formula terms as labelled estimate lines (`insurance-plan.ts:209-222` is the base).
- **Claim card:** a filed → inspected → approved → denied timeline with dates, a denial reason and an `Appeal` button. The wizard ends on its own adjuster-status receipt instead of closing silently (`action-dialog.tsx:1043-1134`).
- **Reminders:** amber at 7 days, red at 1 day on each deadline row; `SuggestionsPanel` carries "Acreage report due in 5 days" (`suggestions-panel.tsx:13-79`). A stamped receipt sits on the row when a report or premium payment posts.
- **Modes:** Guided Farm gets the deadline rail and a level-2 "Acreage reported" stamp; Manual gets the policy table and a compact claim form; AI cockpit gets a policy-year timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a raw policy id as the only name, a caller-typed premium, or a missing indemnity shown as $0.

## Data and server needs

- Publish the three live policy deadlines as structured rows (kind, date/day, days left, enabling tool) so the rail does not rely on `Date.parse` wall-clock fallback (`insurance-plan.ts:112-119`).
- Publish coverage level, premium per level, exclusions in plain language, prevented-planting factor and claim status with a reason.
- Publish a structured adjuster timeline and an appeal result with grounds and timeline.
- Publish the indemnity formula terms (expected production, price, coverage, actual production) as labelled estimate/settled values so `receiptLinesFromDetails` can render them with a basis (`settlement-preview.ts:37-49`).
- Add an `insurance` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed policy-year section to the run report.
- Privacy: insurers are game entities; no personal data. Turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Keyboard: wizard steps, deadline actions, appeal and policy drawer reachable in order; focus trapped in the wizard and returned to the policy row on close.
- Dates and amounts carry units; claim status is icon + word (`sale-gate-banner.tsx:23-38`); forms have field hints and error links.
- Reduced motion on the indemnity reveal; screen-reader step announcements in the wizard.
- 360 px: deadline rail, wizard steps and indemnity lines stack with 44 px step controls, no horizontal overflow, axe serious/critical clean.
- Accessible names match visible content — policy named by crop and coverage level, not `entry.id` (`insurance-claim-wizard.tsx:138`).

## Player mental model and learnability

- **Prerequisites:** a crop can fail and a policy is a contract with dates and exclusions.
- **Likely misconception:** insurance pays for any loss automatically. A claim needs a covered cause, evidence and an adjuster, and indemnity uses expected production, price and coverage — the wizard's estimate line makes this explicit (`insurance-plan.ts:209-222`).
- **First success:** buy a policy, report acreage before the deadline and read the premium line in the ledger.
- **Teaching order:** coverage and premium → three deadlines → reporting acreage → filing a claim → indemnity math → appeal and renewal.
- **Safe practice:** a practice policy on small acreage so the first report and claim cannot risk the season; the dry-run claim preview confirms before the form opens.

## Usability risks

- **Missing a deadline** - prevention: three countdown rows with amber/red words and one-click actions; recovery: "Coverage lapsed" explains renewal or accepted risk.
- **Assuming prevented planting pays like a normal loss** - prevention: a separate path with the 55% factor in words; recovery: the adjuster report shows the calculation.
- **Trust risk: an old promotional date read as live** - prevention: the card shows only live policy dates; recovery: each date links to the policy record.
- **Disabled option with an invisible reason** - prevention: `File claim` names the missing prerequisite (no evidence, no acreage report, policy lapsed) beside the button instead of only in `title` (`action-dock.tsx:57-92`); recovery: each reason links to the evidence form or report action.
- **A missing indemnity read as $0** - prevention: pre-settlement line says "estimate" and an unknown component prints "not published" (`insurance-plan.ts:211-216`); recovery: the adjuster report shows each term when it settles.
- **Treating a denial as final** - prevention: every denial carries a reason and an `Appeal` button; recovery: the appeal panel keeps grounds and timeline.

## Emotional experience and pacing

- **Before:** caution and a little paperwork dread.
- **During:** attentiveness around deadlines; worry when a loss appears.
- **After:** fairness when a claim settles; resolve when it is denied.
- **Peak and ending:** the adjuster's indemnity number is the peak; the renewal decision is the ending.

## Juice and feedback moments

- **Acreage reported** (level 2): deadline row stamps "reported" and the countdown stops; reduced motion: instant stamp; sound: paper stamp, opt-in.
- **Claim filed** (level 1): wizard closes into a status timeline; reduced motion: same; sound: none — decision surface stays quiet.
- **Indemnity settled** (level 3): calculation lines reveal one by one and the net lands; reduced motion: full calculation at once; sound: none.
- **Deadline warning** (level 1): amber-then-red row holds text, not just colour; reduced motion: same; sound: none.

## Open questions

- Are three deadlines one too many for a first policy, and which should the tutorial show?
- Does the 55% prevented-planting factor need a worked example before it is understood?
- What makes an appeal feel fair rather than a gamble?

## Acceptance criteria

- [ ] A student can buy, report, claim and read the settlement without JSON or a tool name.
- [ ] The three live deadlines appear as rows with dates and one-click actions.
- [ ] Coverage, premium and exclusions are clear before buying; premium is read-only.
- [ ] Prevented planting is a separate, explained path; the indemnity math is visible at settlement.
- [ ] Denials are explained and appealable; premium and indemnity receipts post once.
- [ ] No raw tool name, JSON or policy id appears on the card, rail or wizard; the policy is named by crop and coverage level.
- [ ] Every number is bounded and unit-labelled (acres, `$`, `%`, days).
- [ ] The claim wizard ends in a receipt with the indemnity math labelled estimate → settled.
- [ ] The AI cockpit can replay the policy year; at 360 px no overflow, 44 px targets, axe serious/critical clean.
- [ ] A test names the prevented-planting 55% path and the lapsed-deadline recovery.

## Core dependencies (out of scope)

- Coverage, premium, indemnity and prevented-planting math live in the engine; the UI presents published values only.
- Legacy and live deadline dates have differed; only live policy dates may be displayed.
- Adjuster standing and fraud-fine handling are engine fairness rules; the UI reports the outcome.
- A structured three-deadline projection and a dry-run buy/preview envelope are engine dependencies; the current preview only yields changed sections (`action-dialog.tsx:530-549`).
