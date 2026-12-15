# Crop insurance evidence to indemnity chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Money desk lists policies with coverage, premium, deductible, expiry, claim status, APH, an estimated indemnity and appeal days left, and a three-step claim wizard plus a prevented-planting action exist; but the wizard cannot reach `report_crop_loss` (it is not in the action catalog), and there is no loss banner with a 72-hour countdown, no document checklist or readiness state, no denial reason card, no prevented-planting dedupe warning and no appeal panel.

## What the prompt asks for

- Make the policy the authority: APH, coverage, premium and crop from the policy card, never a typed claim.
- Teach the claim workflow: 72-hour loss notice, adjuster hold, filed documents, readiness, denial reasons, day-365 settlement.
- Show readiness as a checklist with each required document's status and the exact denial reason when one is missing.
- Prevent double payment: prevented planting and crop-loss claims share one per-event key for the same acre-year.
- Offer a real appeal path with its 60-day evidence window and honest outcomes.
- Keep renewal and cancellation honest: a cancelled or lapsed policy cannot pay, and cancelling after a claim is refused.
- Guided Farm surfaces (Insurance card in the plan queue, loss banner with countdown, claim checklist, day-365 marker), Manual records hub, and an AI trace that reads the denial reason instead of filing again.
- Deal-before-commit previews (72-hour deadline, acreage report requirement, day-365 settlement; appeal deadline and outcomes) and in-dialog receipts.
- Failure copy for late notice, missing document, cancelled policy, no acreage report, duplicate claim, late appeal and insufficient evidence.
- Accessibility: countdowns as text plus days, tabular money and APH, a text checklist rather than a colour meter, a text claim ribbon, keyboard-operable documents, reduced motion, 360 px and axe-clean panels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with terms and status | partial | yes | partial | Policy table and detail drawer (`finance-plan.ts:479-565`; `finance-desk.tsx:1030-1095`) |
| Loss banner with 72-hour countdown | no | no | no | Notice window is engine-side (`insurance-engine.ts:1029-1138`); no loss event surface |
| Report crop loss | no | partial | partial | Tool exists (`insurance.ts:419-470`); absent from the catalog; the wizard matches other claim tools (`insurance-claim-wizard.tsx:16,45-48`) |
| Claim page with ribbon and readiness | no | no | no | No component reads claim state beyond a status string |
| Document checklist with status | no | no | no | No document view; disaster aid has a documents list only (`disaster-desk.tsx:120-150`) |
| Denial reason with enabling action | no | no | no | `claimReadiness` returns a reason (`insurance-engine.ts:1159-1185`); never surfaced |
| Prevented planting with shared key | no | partial | partial | Catalog action (`action-catalog.ts:1350-1355`); dedupe keys (`insurance-engine.ts:537-620`); no combined recovery view |
| Appeal panel with 60-day window | no | partial | partial | `appealDaysLeft` in the drawer (`finance-desk.tsx:1084-1089`); `appeal_insurance_denial` not catalogued (`insurance.ts:948`) |
| Day-365 indemnity receipt | no | partial | no | Estimated indemnity line (`finance-desk.tsx:1060-1065`); no settlement receipt |
| Renew / cancel | no | no | no | No crop-policy renew or cancel tool exists |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The claim wizard cannot file a crop loss.** `CLAIM_ACTION` matches tool names containing insur/claim/adjust/file/apprais (`insurance-claim-wizard.tsx:16`), and the available matches are `claim_non_crop_loss`, `claim_prevented_planting` and `enroll_insurance` (`action-catalog.ts:1343-1362`); `report_crop_loss` is not catalogued, so "Open claim form" can open the wrong tool.
- **The policy id leads the receipt.** The wizard prints `Policy` with `policy.id` as its value (`insurance-plan.ts:160`) and the policy picker uses a mono id (`insurance-claim-wizard.tsx:137`), violating the no-raw-id rule.
- **No notice countdown.** The 72-hour window is enforced (`insurance-engine.ts:1029-1138`) but the only deadline warnings are policy fields within 14 days (`insurance-plan.ts:187-195`).
- **No document or readiness surface.** `claimReadiness` reasons (`missing_documents`, adjuster hold) exist in the engine (`insurance-engine.ts:1159-1185`) but no screen lists documents or explains a denial.
- **No prevented-planting dedupe view.** The action exists, but the shared per-event key and the combined recovery figure are invisible (`insurance-engine.ts:537-620`).
- **No appeal flow.** The drawer shows days left; the appeal tool has no catalog entry and no outcome explanation.
- **No settlement receipt.** The estimated indemnity is a policy field; the day-365 posting, ledger line and NAV delta are not shown.
- **No renew/cancel path**, so the "cancel after claim is refused" rule cannot be practised.
- **The AI trace loses the claim.** `report_crop_loss`, `claim_prevented_planting` and `appeal_insurance_denial` all fall to `other` in `decision-trace.ts:55-100`.

## Proposed UX

- **Plan queue Insurance card:** crop, policy name, APH, coverage level, premium and due day, status chip, claims this year, and a day-365 settlement marker.
- **Loss banner:** "Crop loss on River Bottom, day 88 - report within 72 hours" with a live day countdown and `Report loss`; when it cannot be filed, the button says why.
- **Claim page:** a text ribbon (`Notice filed day 88 → Adjuster hold to day 95 → Documents 2 of 4 → Ready → Settles day 365`), a readiness checklist where each row is a document with source, status word and rejection reason, and a denial card that names the next enabling step.
- **Prevented-planting tab:** eligible acres, acreage report gate, a shared-event warning, and "recovery so far $X across both claims".
- **Appeal panel:** denial notice, days left in the 60-day window, evidence rows, the possible outcomes before submit, and the recorded outcome after.
- **Indemnity receipt:** APH × coverage × price basis, deductible, net indemnity, one ledger line and a NAV delta, labelled `estimate` until day 365.
- **Policy controls:** `Renew` and `Cancel` with the cancel refusal explained before the click when a claim is open.

## Data and server needs

- Add `report_crop_loss` and `appeal_insurance_denial` to the action catalog, and make the claim wizard prefer the crop-loss tool for a crop policy.
- Project claim state (claim id, field, event, notice day, inside-window flag, adjuster hold until, required documents with status, readiness, denial reason, prevented-planting key, settlement day and status) into the insurance desk view.
- Expose the prevented-planting and crop-loss shared key and the combined recovery figure so the dedupe is visible before the second filing.
- Return a settlement receipt from the day-365 indemnity posting (APH, coverage, price basis, deductible, net, ledger line, NAV delta).
- Add renew and cancel policy tools with the post-claim refusal rule, or remove the promise from the UI.
- Rename policy surfaces by crop and policy kind rather than id.

## Accessibility

- Countdowns are text plus days ("2 days left to report"), never a colour-only urgency.
- Money, APH and coverage use tabular figures with units and a labelled estimate state.
- Readiness is a checklist of text statuses (`received`, `missing`, `rejected`) with the reason, not a colour meter.
- The claim ribbon is a text list of steps with dates.
- Document rows are buttons with accessible names that include their status ("Adjuster's report, missing").
- Reduced motion stops countdown pulses; the numbers remain.
- Keyboard: checklist rows, the prevented-planting tab and the appeal evidence input are reachable in reading order; Escape closes the wizard with a discard guard and returns focus to the claim page; at 360 px the checklist and policy card wrap with 44 px targets and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a policy has a premium and that a crop loss can be claimed.
- **Likely misconception:** a claim pays immediately or can be typed in. The policy card is the authority and the indemnity settles at day 365, so both must be stated on the claim page.
- **First success:** report a loss inside 72 hours and watch one document fill the readiness checklist.
- **Teaching order:** policy, notice window, documents, readiness, settlement, then appeal.
- **Safe practice:** read the policy and the notice window before any loss, and treat the claim preview as "estimated, settled at year end".

## Usability risks

- **Filing late** - prevention: the 72-hour countdown on the loss banner; recovery: a late-notice message and the appeal option if a denial is recorded.
- **Missing one document** - prevention: the readiness checklist names each required document; recovery: the denial card names the enabling action.
- **Double-claiming prevented planting and crop loss** - prevention: the shared per-event key warning; recovery: the dedupe refusal links to the existing claim.
- **Cancelling after a claim** - prevention: the cancel control explains the refusal rule; recovery: the policy card shows why cancellation is refused.
- **A missing document status read as complete** - prevention: every row says received / missing / rejected; recovery: the denial card names the exact document and where to get it.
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

- APH, coverage, premium, price basis, indemnity math, settlement day, dedupe keys and appeal outcomes are engine-owned; the UI displays them and never computes an authoritative payout.
- Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system.
- Non-crop insurance lines are separate entities; this prompt covers the crop policy chain only.
- Renewal and cancellation need engine tools and the post-claim refusal rule before the UI can offer them.
