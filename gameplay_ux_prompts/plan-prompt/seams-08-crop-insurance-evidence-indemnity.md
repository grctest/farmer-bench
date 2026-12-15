# Crop insurance evidence to indemnity chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"The hail took the field, but I bought insurance and I know how claims work." The player reports the loss within the notice window, gathers the adjuster's documents, watches the claim become "ready", and at year end sees exactly one indemnity land - while prevented planting is one shared decision with crop loss, not a second payout for the same acre.

## Goals

- Make the policy the authority: APH, coverage level, premium and crop come from the policy card, never from a typed claim.
- Teach the claim workflow: 72-hour loss notice, adjuster hold, filed documents, readiness, denial reasons, day-365 settlement.
- Let the player see readiness as a checklist: every required document with its status, and the exact denial reason when something is missing.
- Prevent double payment: prevented planting and crop-loss claims share one per-event key for the same acre-year.
- Offer a real appeal path with its 60-day evidence window and honest outcomes.
- Keep renewal and cancellation honest: a cancelled or lapsed policy cannot pay, and cancelling after a claim is refused.

## Where it appears

- **Guided Farm:** an Insurance card in the plan queue with policy status and the premium due day; a loss event banner with the 72-hour notice countdown; a claim checklist; an indemnity calendar marker at day 365.
- **Manual:** Records → Insurance hub; policy detail (APH, coverage, premium, status); claim wizard; prevented-planting claim; appeal panel; renew/cancel controls; the ledger receipt.
- **AI cockpit:** the trace shows the model reporting the loss, filing documents, checking readiness, and reading the denial reason instead of filing again blindly.

## Core loop

1. **Cover** - early in the season, review the policy: crop, APH, coverage level, premium and due day. Renew by the sales-closing day or let it lapse.
2. **Loss** - an event banner appears: "Crop loss on field X, day 88. Report within 72 hours."
3. **Report** - file the notice; the claim opens with an adjuster hold and a documents checklist.
4. **Prove** - gather each document; the readiness meter fills and names whatever is still missing.
5. **Ready** - the claim shows "ready for consideration" or a specific denial (for example a missing document or a late notice).
6. **Settle** - on the settlement day the indemnity posts once; the receipt shows APH, coverage, harvest price and the calculation summary.
7. **Appeal or renew** - if denied, appeal inside the 60-day window with evidence; next season, renew or cancel before any claim.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View policy | Insurance hub | None | Crop, APH, coverage, premium, status, coverage start |
| Renew policy | Policy card | Confirmation | Coverage continues; premium billed |
| Cancel policy | Policy card | Confirmation | Refused once a claim is filed |
| Report crop loss | Loss banner | Field, event, notice | Claim opened inside the notice window |
| File claim document | Claim wizard | Document kind | Checklist updates; readiness recalculates |
| Check readiness | Claim page | None | Ready or a specific denial reason |
| File prevented planting | Claim page → PP tab | Event, acreage report | Shared per-event key; dedupe against crop loss |
| Appeal denial | Appeal panel | Evidence, statement | Accepted / late / insufficient evidence / not denied |
| View indemnity | Receipt | None | Payout summary and NAV/ledger effect |
| Attach claim document | Claim wizard / document row | Document kind picked from the required list, file from the adjuster's set, with accepted formats and a size bound | Checklist row turns received; readiness recalculates |

## Screens and panels

- **Policy card:** crop, APH, coverage level, premium, premium due day, status chip (active / cancelled / lapsed), coverage start, and "claims this year".
- **Loss banner:** event kind, field, day, 72-hour notice countdown, and "Report loss" with a disabled state explaining why if it cannot be filed.
- **Claim page:** status ribbon (notice filed → adjuster hold → documents → ready → settled), document checklist, readiness meter, denial reason card, claim amount preview ("estimated, settled at year end"), and the prevented-planting tab.
- **Documents checklist:** each required document with name, source, status and rejection reason.
- **Prevented-planting tab:** eligible acres, acreage report requirement, shared-event warning, and a combined "recovery so far" figure.
- **Appeal panel:** denial notice, days left in the 60-day window, evidence upload, and the possible outcomes explained before submitting.
- **Indemnity calendar:** the settlement marker on day 365 with "paid" or "pending".

## Feedback and consequences

- **Before reporting:** the 72-hour window and what counts as the loss day; the acreage report requirement.
- **Before appeal:** the 60-day deadline and what evidence the denial needs.
- **After filing:** claim reference, adjuster hold note, checklist.
- **At settlement:** a receipt with APH × coverage × price basis, deductible, and net indemnity; one ledger line and a NAV delta.
- **Warnings:** notice late, policy cancelled/lapsed, no active event, no acreage report, missing document, duplicate prevented-planting claim, appeal window closed.
- **Readiness copy:** always names the next enabling step ("Upload the adjuster's report to continue").
- **Deal visible before commitment:** the report-loss form shows the 72-hour deadline, the acreage report requirement and the day-365 settlement before the claim opens; the appeal form shows the 60-day deadline and the possible outcomes before submit.
- **In-dialog receipt:** the claim filing, the appeal and the indemnity keep their receipt in place - claim reference, adjuster hold, outcome and the ledger line - with the next step, rather than a toast after the wizard closes.

## Progression and unlocks

- Appears when the player first plants an insured crop, or at the first weather event on insured ground.
- First task: read the policy and know the notice window before a loss happens.
- Later layers: multiple policies, prevented planting decisions, appeals, renewal timing, and comparing coverage levels.
- Teaching beat: "insurance is a process you can practise before the storm".

## Failure and recovery

- **Late notice:** "The 72-hour notice window closed on day 91. The claim may not be payable." with the appeal option if a denial is recorded.
- **Missing document:** the row names it, its source and why it matters; readiness stays blocked.
- **Cancelled or lapsed policy:** "This policy was not active on the loss day, so no indemnity can be paid." with the coverage dates.
- **No acreage report:** link to file it; prevented planting cannot proceed.
- **Duplicate claim:** "A prevented-planting payment for this event already exists." with the shared key shown.
- **Appeal late:** the window dates and the outcome recorded.
- **Insufficient evidence:** the panel lists what would strengthen it.
- Every refusal leaves the policy, claims and cash untouched.

## Workers and automation

- The adjuster is a counterparty; the claim page shows their hold and what they need.
- Any inspection work order appears in the crew panel with its field and status.
- The plan queue can stage "report loss → file documents → check readiness" with a dry run.
- In the AI cockpit, the model's claim calls and document filings are shown; a second prevented-planting attempt shows the dedupe refusal.

## Accessibility and comfort

- Countdowns are text plus days ("2 days left to report").
- Money, APH and coverage use tabular figures with units.
- Readiness is a checklist with text statuses, not a colour-only meter.
- The claim ribbon is a text list of steps with dates.
- Documents are keyboard operable and announce their status.
- Reduced motion stops countdown pulses; the numbers remain.
- **Keyboard and width:** the checklist rows, the prevented-planting tab and the appeal evidence input are reachable by Tab in reading order; Escape closes the claim wizard with a discard guard and returns focus to the claim page; at 360 px the readiness checklist and policy card wrap without horizontal overflow and every target is 44 px.
- **Axe and names:** the claim page and appeal panel are axe-clean for serious/critical violations, and each document row's accessible name includes its status ("Adjuster's report, missing"), matching visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a policy has a premium and that a crop loss can be claimed.
- **Likely misconception:** a claim pays immediately or can be typed in. The policy card is the authority and the indemnity settles at day 365, so both must be stated on the claim page.
- **First success:** report a loss inside 72 hours and watch one document fill the readiness checklist.
- **Teaching order:** policy, notice window, documents, readiness, settlement, then appeal.
- **Safe practice:** read the policy and the notice window before any loss, and treat the claim preview as "estimated, settled at year end".

## Usability risks

- **Filing late** - prevention: the 72-hour countdown on the loss banner; recovery: a late-notice message and the appeal option if a denial is recorded.
- **Missing one document** - prevention: the readiness checklist names each required document; recovery: the denial reason card names the enabling action.
- **Double-claiming prevented planting and crop loss** - prevention: the shared per-event key warning; recovery: the dedupe refusal links to the existing claim.
- **Cancelling after a claim** - prevention: the cancel control explains the refusal rule; recovery: the policy card shows why cancellation is refused.
- **A missing document status read as complete** - prevention: every row shows received / missing / rejected in words; recovery: the denial card names the exact document and where to get it.
- **The claim preview read as the settled indemnity** - prevention: the preview is labelled "estimated, settled at year end"; recovery: the day-365 receipt shows APH × coverage × price basis and the net.

## Emotional experience and pacing

- **Before:** reassurance - "I'm insured" - then the shock of the loss.
- **During:** urgency for 72 hours, then patient paperwork.
- **After:** relief at readiness, a long wait, and an honest denial if it comes.
- **Peak and ending:** the indemnity posting on day 365 is the peak; the renewal decision is the ending. Remove the feeling of being trapped by a denial.

## Juice and feedback moments

- **Loss banner** (level 2): the banner appears with the countdown; reduced motion: instant card; sound: alert, opt-in.
- **Readiness meter fills** (level 2): each filed document ticks; reduced motion: checklist text updates; sound: check click, opt-in.
- **Indemnity posts** (level 3): the receipt shows the calculation summary and the ledger line; reduced motion: final values; sound: cash, opt-in.
- **Denial** (level 1): a calm card with the reason and the appeal window; reduced motion: same; sound: none.

## Open questions

- Is a day-365 settlement too far away to feel like a payoff within one season?
- Should prevented planting be a tab on the claim or its own claim flow?
- What makes an appeal feel fair instead of like a second gamble?

## Acceptance criteria

- [ ] A student can report a loss, file documents and see readiness without reading JSON or a tool name.
- [ ] APH, coverage and premium are shown from the policy, not entered in the claim.
- [ ] The 72-hour notice window and the day-365 settlement are visible at the right moments.
- [ ] A missing document produces a specific denial and an enabling action.
- [ ] Prevented planting and crop loss cannot double-pay the same event.
- [ ] Exactly one indemnity posts, survives the year boundary and appears in NAV.
- [ ] The appeal path shows its deadline and possible outcomes.
- [ ] A cancelled or lapsed policy cannot pay, and cancelling after a claim is refused.
- [ ] No raw tool name, JSON or claim id appears on the policy, claim or appeal surface; the claim is named by field and event.
- [ ] The claim amount is labelled as an estimate until the day-365 receipt; a missing value is not shown as zero.
- [ ] The loss field is a picker of insured fields and the document kind is a picker of the required list.
- [ ] Readiness, the 72-hour countdown and the appeal deadline are visible before the player commits to each step.
- [ ] A test names the dedupe behaviour: prevented planting and crop loss on the same event produce one payment and a visible refusal on the second.

## Core dependencies (out of scope)

- APH, coverage, premium, price basis, indemnity math, settlement day, dedupe keys and appeal outcomes are engine-owned. The UI displays them and never computes an authoritative payout.
- Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system.
- Non-crop insurance lines are separate entities; this prompt covers the crop policy chain only.
