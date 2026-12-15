# Crop insurance policy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-03-crop-insurance-policy.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk lists policies with coverage, premium, deductible, expiry and claim status, a detail drawer, a claim wizard and the full deadline calendar, and the engine really enforces the three RMA deadlines with enroll, acreage report, loss report, prevented-planting and appeal tools; but there is no policy purchase dialog with coverage-versus-premium and exclusions, the deadline rail shows only the premium, the indemnity formula is never shown, and the "Guided claim" wizard cannot actually reach `report_crop_loss`.

## What the prompt asks for

- One policy per crop, understandable: coverage, premium, deadlines, what is covered and what is not.
- The three deadlines taught from the live policy, with reminders before each.
- Prevented planting as a real separate claim path (the prompt says 55%).
- The indemnity calculation shown when a claim is filed, with its numbers.
- The whole policy life: buy, report, claim, adjust, appeal, settle, renew.
- Premium billing and cash consequences clear.
- Deadlines and claim status impossible to miss.
- Guided Farm: a Finance card, "Insure corn" chore, field quick action "File a claim", Inbox reminders, journal, and a "Acreage report due in 5 days" suggestion.
- Manual: create policy, report acreage, file claim, appeal, inspect, policy detail, ledger.
- AI cockpit: a trace of the policy choice, deadline actions, claim and settlement.
- A receipt in the dialog for reporting and premium, a claim wizard ending on an adjuster-status receipt, and an estimated indemnity before filing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with crop, coverage, premium, status | partial | partial | no | Policies table `finance-desk.tsx:2020-2102`; drawer `:2103-2126`; `PolicyRow`/`PolicyDetail` (`finance-plan.ts:480-560`) |
| Three live deadlines, each actionable | partial | partial | no | Deadlines published per policy (`observe-alerts.ts:695-734`); only premium is an obligation (`obligations-night.ts:156-166`); calendar marks them all as "policy expiry" (`finance-plan.ts:712-717`, `:785-793`) |
| Buy with coverage vs premium and exclusions | no | partial | no | `enroll_insurance` is a specialist form (`action-catalog.ts:1356-1362`, `insurance.ts:181-400`); insurance has no dry run (`registry.ts:234-246`) so there is no preview |
| Coverage levels and premium read-out | partial | partial | no | Levels 65/75/80/85 are validated (`insurance.ts:309-315`) and premium is computed (`:389-391`); no per-level premium is shown |
| Acreage report | partial | yes | no | Curated `File the acreage report` (`action-catalog.ts:1530-1535`); tool `finance.ts:1923` |
| File a crop-loss claim | partial | partial | no | Wizard `insurance-claim-wizard.tsx:18-201`; `report_crop_loss` `insurance.ts:419-690` |
| Prevented planting as a separate explained path | partial | partial | no | Curated action `action-catalog.ts:1350-1355`; tool `insurance.ts:693-947`; crop-calibrated factor `insurance-engine.ts:417-433` |
| Appeal a denial | partial | partial | no | Tool `insurance.ts:948-1112`; no curated action, so it is a humanised specialist entry (`action-catalog.ts:2674-2695`) |
| Indemnity math visible | partial | partial | no | Estimate field only: `finance-desk.tsx:1076-1083`, `insurance-plan.ts:208-221`; no formula terms |
| Claim status trackable | partial | partial | no | `claimStatus` from the record (`finance-plan.ts:541-545`); no filed/inspected/approved/denied timeline |
| Deadline reminders before each | partial | partial | no | Engine notices and calendar (`observe-alerts.ts:695-734`); no amber/red rail with a one-click action per date |
| AI replay of the policy year | no | no | partial | No insurance domain in the trace (`decision-trace.ts:5-99`); transcript lists tool names only (`RunDetail.tsx:668-670`) |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the player-facing step is incomplete; no = absent from that mode.

## Gaps

- **The "Guided claim" wizard cannot reach the crop-loss claim.** It matches actions with `/insur|claim|adjust|file|apprais/i` against tool name and label (`insurance-claim-wizard.tsx:16`, `:45-48`). `report_crop_loss` has no curated catalog entry and humanises to "Report crop loss", which does not match; `enroll_insurance`, `claim_prevented_planting` and `file_acreage_report` do match, so the wizard can open enrollment or the acreage report instead of the loss claim.
- **Typed acres and note are silently dropped.** The wizard collects acres and a note (`insurance-claim-wizard.tsx:35-44`, `:168-196`) and prefills them if a property key matches (`:61-69`), but `report_crop_loss` has no `acres` or `note` argument, so both disappear without a warning.
- **No policy purchase dialog.** Coverage, price and premium are never shown together before buying; `enroll_insurance` has no dry run because insurance is outside `DRY_RUN_DOMAINS` (`registry.ts:234-246`).
- **No exclusions anywhere.** The prompt's plain-language exclusions have no representation in the policy drawer (`finance-desk.tsx:2103-2126`).
- **Only the premium is on the deadline rail.** The sales-closing and acreage-report dates exist as deadline records (`observe-alerts.ts:695-734`) but not as obligations (`obligations-night.ts:156-166`); the calendar lumps all three under "policy expiry" (`finance-plan.ts:712-717`).
- **The premium deadline is unlabelled.** The policy drawer lists `Expires day` and `Days left` generically (`finance-desk.tsx:1049-1064`), so the student cannot tell which of the three dates that is.
- **No indemnity calculation.** The drawer shows one `Indemnity · estimate` line (`finance-desk.tsx:1076-1083`); expected production × price × coverage − actual production × price is never displayed.
- **Prevented planting is not explained as its own path.** The action exists (`action-catalog.ts:1350-1355`) but the UI never states the factor or how it differs from a loss claim; the engine uses a crop-calibrated factor, 55/60% (`insurance-engine.ts:417-433`), not a flat 55%.
- **The policy is named by raw id.** The drawer title is `Policy detail · {selectedPolicy.id}` (`finance-desk.tsx:2109`) and the wizard lists `entry.id` in monospace (`insurance-claim-wizard.tsx:137`), instead of crop and coverage level.
- **No claim timeline.** Filed, inspected, approved and denied are collapsed into one status string; the adjuster hold and appeal window are not shown as steps.
- **The premium is not billed in context.** The policy row shows `premiumCents` as a term, but there is no `Pay premium` verb on the policy card or a paid/unpaid state.
- **Renewal is buried.** `enroll_insurance action=renew` exists (`insurance.ts:186`) but no surface offers it at the right time.
- **No AI insurance domain.** `enroll_insurance` and `report_crop_loss` have no trace grouping (`decision-trace.ts:5-99`).

## Proposed UX

- **Insurance card**: one row per policy with crop and coverage (`Corn · 80%`), premium due, claim status chip, and the next of the three deadlines with days left.
- **Deadline rail**: three rows per policy - sales closing, acreage report, premium due - each with its date, days left, amber at 7 and red at 1, and one action (`Enroll`, `Report acreage`, `Pay premium`).
- **Buy dialog**: crop picker, coverage level cards with premium per level, subsidy share, coverage versus premium side by side, the three deadlines, and the exclusions in plain words. Confirm reads `Insure corn at 80% for $X`.
- **Claim wizard**: policy (named by crop and level), claim type (loss or prevented planting with the factor explained), cause, affected lots or acres, evidence, then a review with the indemnity formula as an estimate.
- **Adjuster status receipt**: filed -> inspected -> approved or denied, with the indemnity terms revealed and an `Appeal` path on a denial.
- **Policy detail**: coverage summary, premium schedule, exclusions, prevented-planting note and claim history.
- **Primary flow:** plant an insurable crop -> see the deadline -> buy coverage -> report acreage -> a loss appears -> file a claim -> read the adjuster receipt -> settle or appeal -> renew.
- **Mode labels**: a manual filing `Human`; an AI-suggested filing `AI-assisted`; a replay `AI`.
- **Withholding**: bloom and price factors that the engine does not publish print "not published" with the reason, never a guessed number.

## Data and server needs

- Return the three per-policy deadlines as typed context fields (sales closing, acreage report, premium due) rather than only generic deadline records (`observe-alerts.ts:695-734`).
- Return policy choice details for the buy dialog: coverage level, premium, subsidy, guarantee, APH and deadlines per level; the engine has the rate table and premium function (`insurance.ts:309-391`).
- Add insurance to the dry-run domains so `enroll_insurance` and `report_crop_loss` can preview (`registry.ts:234-246`).
- Return claim details: filed day, adjuster hold, status timeline, indemnity terms and the appeal window.
- Give the claim wizard the real claim arguments (policy, loss day, documents) and remove acres and note, or add them to the tool; the current schema has neither.
- Publish the actual prevented-planting factor per crop (`insurance-engine.ts:417-433`) so the UI explains the real number.
- Project cooler or policy-level capacity where it gates the claim (`infrastructure-assets.ts:435-520`).
- Add an insurance domain to the decision trace and a typed policy section to the run report.

## Accessibility

- Keyboard: wizard steps, deadline actions and appeal are reachable in order, with 44 px step controls.
- Dates and amounts carry units; claim status is icon plus text.
- Forms have field hints and error links that move focus to the failing field.
- Reduced motion: the deadline stamp and claim timeline settle instantly.
- Screen-reader step announcements in the wizard; each deadline row's accessible name includes its date and action.
- At 360 px the deadline rail, wizard steps and indemnity lines stack in one column with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop can fail and that a policy is a contract with dates and exclusions.
- **Likely misconception:** insurance pays for any loss automatically. A claim needs a covered cause, evidence and an adjuster, and the indemnity uses expected production, price and coverage.
- **First success:** buy a policy, report acreage before the deadline, and read the premium line in the ledger.
- **Teaching order:** coverage and premium -> the three deadlines -> reporting acreage -> filing a claim -> the indemnity math -> appeal and renewal.
- **Safe practice:** a practice policy on a small acreage lets the first report and claim run without risking the season.

## Usability risks

- **Missing a deadline** - prevention: the rail counts down each of the three dates with amber at 7 days and red at 1; recovery: "Coverage lapsed" explains renewal or the risk accepted.
- **Assuming prevented planting pays like a normal loss** - prevention: the claim type shows the factor as a separate path with its own explanation; recovery: the adjuster report shows the calculation.
- **Filing the wrong thing from the Guided claim button** - prevention: the wizard must offer only the loss claim and prevented planting as explicit choices, never enrollment or the acreage report; recovery: the wizard names the chosen claim type before the review.
- **Trust risk: a missing indemnity value read as $0** - prevention: before settlement the line says `estimate` and an unknown component prints "not published"; recovery: the adjuster report shows each formula term when it settles.

## Emotional experience and pacing

- **Before:** caution and a bit of paperwork dread.
- **During:** attentiveness around deadlines; worry when a loss appears.
- **After:** fairness when a claim settles; resolve when it is denied.
- **Peak and ending:** the adjuster's indemnity number is the peak; the renewal decision is the ending. Remove the feeling that a deadline slipped past unnoticed.

## Juice and feedback moments

- **Acreage reported** (level 2): the deadline row stamps "reported" and the countdown stops; reduced motion: instant stamp; sound: paper stamp, opt-in.
- **Claim filed** (level 1): the claim wizard closes into a status timeline; reduced motion: same; sound: none.
- **Indemnity settled** (level 3): the calculation lines reveal one by one and the net lands; reduced motion: full calculation at once; sound: none.
- **Deadline warning** (level 1): the amber-then-red row holds text, not just colour; reduced motion: same; sound: none.

## Open questions

- Are three deadlines one too many for a first policy, and which should the tutorial show first?
- Does the prevented-planting factor need a worked example before it is understood?
- What makes an appeal feel fair rather than a gamble?

## Acceptance criteria

- [ ] A student can buy, report, claim and read the settlement without JSON or a tool name.
- [ ] The three deadlines are shown from the live policy and can be acted on.
- [ ] Coverage, premium and exclusions are clear before buying.
- [ ] Prevented planting is a separate, explained path with the real factor.
- [ ] The indemnity math is visible at settlement.
- [ ] Denials are explained and appealable.
- [ ] Premium billing and indemnity receipts post once.
- [ ] The Guided claim wizard opens the loss claim, not enrollment or the acreage report, and drops no typed input silently.
- [ ] The AI cockpit can replay the policy year.
- [ ] No raw tool name, JSON or policy id appears on the policy card, deadline rail or claim wizard; the policy is named by crop and coverage level.
- [ ] Every number is bounded and unit-labelled (acres, $, %, days), and the premium is read-only from the policy.
- [ ] The claim wizard ends in a receipt with the indemnity math labelled estimate -> settled.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is serious/critical clean.
- [ ] A test names the prevented-planting path and the lapsed-deadline recovery.

## Core dependencies (out of scope)

- Coverage, premium, indemnity and prevented-planting math live in the engine (`insurance.ts:309-391`, `insurance-engine.ts:417-433`).
- Legacy and live deadline dates have differed; the UI must show the live policy dates only (`insurance.ts:57-59`, `calibrated-finance.ts:217-219`).
- Adjuster standing and fraud-fine handling are engine-side fairness rules; the UI can only report the outcome.
- The flower cooler is a separate capital asset; its capacity gate is engine-side (`infrastructure-assets.ts:435-520`).
