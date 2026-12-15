# Insurance adjuster - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-18-insurance-adjuster.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the claims engine is complete - 72-hour notice, 7-day adjuster hold, prevented planting, a 60-day appeal with four outcomes and non-crop policies - and the dashboard offers a guided claim wizard, a policies table and disaster deadline rows, but the three clocks, the claim tracker, the prevented-planting picker, the appeal composer and the settlement card are all missing, so the claim timeline never becomes a story the player can follow.

## What the prompt asks for

- Enroll or renew policies before the deadlines, and file a claim quickly after a covered loss.
- Make the clocks real and visible: 72-hour notice, 7-day adjuster hold, 60-day appeal window.
- Support prevented planting for a qualifying event, with a picker that only accepts eligible events.
- Show four distinct appeal outcomes and let evidence change the result.
- Settle indemnity into cash and NAV once, and never pay a claim that is not covered.
- Guided Farm: Records -> Insurance office, policy cards, coverage calendar, a disaster banner with "Report loss - 2 days left", a claim tracker, a prevented-planting picker, an appeal evidence composer and a settlement card.
- Manual: the insurance tool set (enroll, renew, report loss, claim prevented planting, appeal, non-crop enroll/renew/claim), claim status detail, and ledger premium and indemnity lines.
- AI cockpit: a trace of checking the policy, reporting within the window, waiting out the hold and appealing with evidence, with a decision line recording the status code and the deadline math.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy overview and enroll/renew | partial | partial | partial | Policies table and detail drawer (`finance-desk.tsx:1881-1972`); `Enroll insurance` (`action-catalog.ts:1357-1361`); non-crop enroll/renew (`insurance.ts:1270,1405`). |
| Coverage calendar | no | no | no | Deadlines are scattered across obligations and the finance calendar (`finance-desk.tsx:1544-1560,1647`); no insurance season strip. |
| Report a loss | partial | partial | partial | Guided claim wizard opened from Finance (`finance-desk.tsx:1015-1026`; `insurance-claim-wizard.tsx:18-199`); `report_crop_loss` (`insurance.ts:419-692`). |
| 72-hour notice clock | partial | no | no | `CROP_CLAIM_NOTICE_DAYS = 3` (`insurance-engine.ts:1030`); the wizard shows no hours left, only deadline rows if a policy field carries one (`insurance-plan.ts:187-195`). |
| 7-day adjuster hold and decision day | no | no | no | `CROP_ADJUSTER_HOLD_DAYS = 7` (`insurance-engine.ts:1033`); hold and decision day appear only in a notice message (`insurance.ts:663-664`). |
| Prevented-planting picker | no | partial | no | `claim_prevented_planting` (`insurance.ts:693`); eligible events `PREVENTED_PLANTING_EVENT_IDS` (`insurance-engine.ts:97-105`); the catalog action is a raw form (`action-catalog.ts:1350-1355`). |
| Appeal with evidence | no | partial | no | `appeal_insurance_denial` (`insurance.ts:948-1113`); policy text exists (`insurance-engine.ts:170-196`) but is never shown. |
| Four appeal outcomes explained | no | no | no | `accepted / late / insufficient_evidence / not_denied` (`insurance-engine.ts:522-525`); no UI distinguishes them. |
| Settlement card (indemnity, premium, net, NAV) | no | no | no | Indemnity appears only as a muted estimate line (`insurance-plan.ts:208-221`); no settled view. |
| Adjuster identity | partial | no | no | `INSURANCE_ADJUSTER_SERVICE` (`insurance-engine.ts:71-95`) via `get_insurance_status` (`observe.ts:1191`); never rendered. |
| Disaster banner and countdown | partial | no | no | Disaster desk shows filed acres, notice deadline and documents (`disaster-desk.tsx:108-170`); no countdown ring or report button. |
| AI decision line on deadlines | no | no | partial | Generic trace rows (`decision-trace-panel.tsx:44-60`). |

## Gaps

- The guided claim wizard stops at "open the claim form": its cause chips are frontend-invented (`insurance-plan.ts:47-56`) and are not carried into the prefill, which only picks policy, acres and note (`insurance-claim-wizard.tsx:59-72`), so the incident choice silently evaporates.
- No hours-left clock: the 72-hour window exists as a tool description (`insurance.ts:424`) and a late code in the result (`insurance.ts:662-669`), but neither before nor after reporting does a student see hours remaining or the deadline date.
- No adjuster-hold tracker: the 7-day hold and decision day are engine facts (`insurance-engine.ts:1033`) that appear nowhere; a waiting player has no state to read and may think the claim vanished.
- No appeal window countdown or composer: `INSURANCE_APPEAL_POLICY` (`insurance-engine.ts:170-196`) is never shown, and the appeal action is a raw form with free-text evidence.
- The four appeal outcomes are indistinguishable in the UI, so a student cannot tell "never denied" from "late" from "insufficient evidence" from "accepted".
- No prevented-planting picker: `claim_prevented_planting` is a raw form and the eligible event set (`insurance-engine.ts:97-105`) is not surfaced, so ineligible events are only rejected on submit.
- No coverage calendar: the sales-closing, acreage-report, premium-due and December cutoff dates are not gathered into one season strip with today's marker.
- No settlement card: indemnity, premium, net and the NAV note never appear together, so a claim's payout cannot be compared with the policy's cost.
- `get_insurance_status` is not a curated action, so the adjuster descriptor, policy detail and claim state are reachable only as a specialist read-only tool (`observe.ts:1191`).
- No disaster-to-policy link: a weather event banner is not tied to an insured field, so the "hail on a Tuesday" moment has no hook.
- No duplicate-filing message ("Already filed - see claim X") and no specific blocked-claim copy beyond the generic `INSURANCE_CLAIM_BLOCKED` line (`language.ts:231-232`).
- The policy table shows a claim-status badge (`finance-desk.tsx:1937-1950`) but no claim id, hold day, appeal deadline or outcome history.

## Proposed UX

- **Insurance office (Records -> Insurance):** policy cards per crop and non-crop line with coverage, deductible, premium, active/lapsed status and `Enroll` / `Renew`; the adjuster service line reads as a calm desk identity, not a character.
- **Coverage calendar:** a season strip with sales closing (day 15), acreage report (137), premium due (200) and the December 10 cutoff, today's marker, and a text deadline list beside it.
- **Disaster banner:** after a covered event, "Hail on Field 4 - report within 72 hours" with a countdown ring, hours left and one `Report loss` button.
- **Report loss form:** field, crop and event in plain words (the event list only shows covered types), a loss date fixed from the event, an estimate with a "$" unit and the hint "your estimate - the adjuster revises it", and a documents checklist; the preview shows hours remaining, coverage, deductible and which evidence helps.
- **Claim tracker:** steps Notice filed -> Adjuster hold (7 days) -> Decision -> Appeal window (60 days) -> Settled, each with a date and a status chip; the hold step says explicitly "this is not a denial".
- **Prevented-planting picker:** only eligible event types selectable, with a note explaining why the rest are greyed out and what qualifies.
- **Appeal composer:** an evidence checklist (photos, field records, weather data, receipts) with strength hints, the deadline date, and the four possible outcomes described before submission.
- **Settlement card:** indemnity, premium, net and a NAV note, with the claim still inspectable afterwards.
- **Status vocabulary:** "Filed in time", "Late notice - reported 30 hours late; no backdating", "Claim blocked: no active policy for this crop", each with a next step.
- Primary flow: notice event -> banner -> report with hours left -> hold -> decision -> appeal with evidence -> settlement.

## Data and server needs

- Project `get_insurance_status` (`observe.ts:1191`) into `TurnContext`: policies with coverage, deductible, premium, status and acreage; the adjuster descriptor; deadlines; premium totals; and each claim's state, notice day, hold-until day, decision, appeal deadline and outcome.
- Publish the notice deadline as a date plus hours left computed server-side from `CROP_CLAIM_NOTICE_DAYS` and the observed loss day, so the UI never recomputes a clock.
- Carry the chosen event type and field from the wizard into the claim action prefill; source event options from the engine authority rather than a frontend list.
- Expose prevented-planting eligibility per event and per crop from `PREVENTED_PLANTING_EVENT_IDS` and the policy's final-planting dates.
- Add typed claim and settlement views to `protocol.ts`, and map `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `APPEAL_DENIED` and `ALREADY_FILED` to player copy with the next action.
- Carry the four appeal outcome reasons into the data so the card can explain them.

## Accessibility

- Countdowns are text plus a ring, with an urgent announcement at 24 and 6 hours; colour is never the only cue.
- The claim tracker is a numbered list for screen readers, not just icons.
- Money in dollars; dates written out ("June 12") with days remaining.
- Event types are described in plain words, never internal ids.
- Reduced motion removes pulsing banners; an urgent text badge remains.
- Forms keep field, crop, event and date first and collapse optional notes.
- The report form is a labelled dialog: focus lands on the field picker, Escape closes with a discard guard while the draft is unsaved, and focus returns to the disaster banner.
- At 360 px the tracker, calendar and appeal checklist stack in one column with no horizontal overflow, and `Report loss` and evidence controls are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has an insured crop or asset and knows a weather event can damage a field.
- **Likely misconception:** "insurance pays for any loss." The office shows coverage and deductible, and a blocked claim names the reason (no policy, lapsed, not covered).
- **First success:** report a covered loss inside 72 hours and watch the tracker move from notice to adjuster hold.
- **Teaching order:** enroll before the deadline, report quickly, wait out the hold, read the decision, then appeal with evidence.
- **Safe practice:** the coverage calendar and policy cards are readable before any claim, so the deadlines can be learned in advance.

## Usability risks

- **Missing the 72-hour notice window** - prevention: the disaster banner shows a countdown ring with hours left and the closing time; recovery: a late claim is labelled honestly with any remaining path, never backdated.
- **Assuming the hold is a denial** - prevention: the tracker shows Adjuster hold (7 days) as its own step with the decision day; recovery: the decision card explains the outcome and the appeal window.
- **Appealing without evidence** - prevention: the composer lists evidence items with strength hints; recovery: the insufficient-evidence outcome is distinct and the appeal can be retried inside 60 days.
- **Choosing an ineligible event for prevented planting** - prevention: the picker greys out ineligible events with a reason; recovery: the note explains what qualifies.
- **Trust risk - the incident choice lost between wizard and form** - prevention: the chosen cause is carried into the prefill and repeated in the confirmation summary; recovery: the claim detail shows the recorded event type.
- **Trust risk - the estimated loss read as the payout** - prevention: the report form labels the figure "your estimate - the adjuster revises it" and the decision card shows the settled indemnity separately; recovery: the settlement card puts estimate beside actual.

## Emotional experience and pacing

- **Before:** shock - hail on a Tuesday and a field flattened.
- **During:** urgency on the notice clock, then an uneasy wait through the adjuster hold.
- **After:** relief if paid; determination if denied and an appeal is possible.
- **Peak and ending:** the adjuster decision is the peak; the settlement card posting indemnity to cash and NAV is the ending. Remove the feeling that a claim can be gamed.

## Juice and feedback moments

- **Disaster banner countdown** (level 1): the ring and hours-left text update; reduced motion: static hours text; sound: none.
- **Claim filed** (level 2): the tracker advances to the adjuster hold with the decision day; reduced motion: static step; sound: paper stamp, opt-in.
- **Decision** (level 3, milestone): the claim card resolves to paid or denied with the reason; reduced motion: final state; sound: soft chime for paid, none for denied.
- **Settlement** (level 2): the indemnity line posts to cash and NAV once; reduced motion: final values; sound: none.

## Open questions

- Is the 72-hour clock scary enough to teach urgency without punishing a first mistake unfairly?
- Do students understand the difference between a denied claim and a late notice?
- Should the four appeal outcomes be shown as a list before the appeal, or only after?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enroll before the deadline and file a loss within 72 hours without reading a tool name.
- [ ] The notice, hold and appeal clocks are visible at every step.
- [ ] A late notice is labelled honestly, with any remaining options.
- [ ] Prevented planting accepts only eligible events and explains the rest.
- [ ] The four appeal outcomes are distinguishable, and evidence can change the result.
- [ ] Indemnity posts once to cash and NAV, with the premium line visible.
- [ ] A blocked claim names the reason and the fix.
- [ ] The claim remains inspectable after settlement.
- [ ] No raw tool name, status code or JSON appears on the office; a late claim and a blocked claim are plain sentences.
- [ ] The estimated loss is labelled as an estimate with a dollar unit, and the settled indemnity is shown separately.
- [ ] Filing ends in an in-dialog receipt showing hours left, decision day and appeal deadline.
- [ ] A 360 px render of the tracker has no horizontal overflow, and axe reports no serious or critical violations with the report form open.

## Core dependencies (out of scope)

- Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned (`insurance-engine.ts`); the UX presents their results.
- A named adjuster character and portrait would be provider/catalog content; the current model is a code-driven claims desk.
- Full insurance product design (new policy types, subsidies) is core/catalog work, not a frontend change.
