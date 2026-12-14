# Crop insurance evidence to indemnity chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Policies are listed and a claim wizard exists, but the claim is a form, not a process: no loss banner with the 72-hour clock, no document checklist or readiness meter, no denial reason card, no indemnity calendar marker and no prevented-planting dedupe surface. The player files blind and waits for an inbox code.

## What the prompt asks for

- The policy as the authority: APH, coverage level, premium and crop from the policy card, never typed into a claim.
- A taught claim workflow: 72-hour notice, adjuster hold, filed documents, readiness, denial reasons, day-365 settlement.
- Readiness as a checklist with each required document's status and the exact denial reason when one is missing.
- No double payment: prevented planting and crop loss share one per-event key for the same acre-year.
- A real appeal path with its 60-day evidence window and honest outcomes.
- Honest renewal and cancellation: a cancelled or lapsed policy cannot pay, and cancelling after a claim is refused.
- Policy card, loss banner, claim page, documents checklist, PP tab, appeal panel, indemnity calendar and receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card with APH, coverage, premium, status, due day | partial | partial | no | Policy rows and detail in `FinanceDesk` (`finance-plan.ts:480-575`); `InsuranceClaimWizard` lists policies (`insurance-claim-wizard.tsx:29,123-146`) |
| Loss banner with 72-hour notice countdown | no | no | no | Engine enforces the notice window (`insurance.ts:419-424`, `CROP_CLAIM_NOTICE_DAYS`); no banner component exists |
| Report crop loss action | no | partial | partial | Tool `report_crop_loss` (`insurance.ts:419`); absent from `action-catalog.ts`, so Guided Farm cannot reach it |
| Document checklist and readiness meter | no | no | no | Engine returns `noticeMet` and claim status (`insurance.ts:138-167,675-676`); no checklist UI |
| Denial reason card with enabling action | no | partial | no | Error codes surface in the inbox; no card naming the next step |
| Prevented-planting tab with shared-event warning | no | partial | partial | `File a prevented-planting claim` chore (`action-catalog.ts:915-920`); tool dedupes by event key (`insurance.ts:843-898`) but the UI shows no shared key |
| Appeal panel with 60-day window | no | partial | no | `appeal_insurance_denial` (`insurance.ts:948-957`); no catalog entry, no window display |
| Renew / cancel controls with refusal rule | no | partial | no | `enroll_insurance` renew/cancel semantics (`insurance.ts:181-186`); no dedicated controls |
| Indemnity calendar marker and receipt | partial | partial | no | Finance calendar and premium due rows (`finance-plan.ts:742`); settlement receipt not projected |
| Claim amount preview labelled estimate | partial | partial | no | `insurancePlan` shows `Indemnity ... estimate` or `estimate at adjuster review` (`insurance-plan.ts:208-221`) |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- The only claim surface is `InsuranceClaimWizard` (`insurance-claim-wizard.tsx:17-199`), opened from the finance desk (`finance-desk.tsx:515`); it collects policy, cause, acres and a note, then hands off to a raw form.
- No component anywhere shows the 72-hour notice window, the adjuster hold or the day-365 settlement; the player learns the rules from a rejection.
- The policy card does not foreground APH or coverage level; `insurancePlan` only prints whatever coverage-like fields it can pattern-match (`insurance-plan.ts:171-178`).
- The claim's document requirements are invisible. The engine tracks filed documents and readiness; the UI has no list, no status per document and no rejection reason.
- Prevented planting is a catalog button with no acreage-report requirement, no shared-event warning and no combined recovery figure; the dedupe refusal only appears as an error.
- There is no appeal entry point in Guided Farm, and no display of days left in the window or possible outcomes.
- Cancel and renew have no controls of their own; the player must find the enroll form and know its `action` argument.
- The indemnity settlement has no calendar marker or receipt, so the day-365 payoff is invisible even when it lands.

## Proposed UX

- **Insurance card** in the plan queue: crop, policy id, `APH 168 bu/ac · 75% coverage · premium $4,200 due day 60`, status chip, `claims this year: 1`, and two quiet links `Policy` and `Claims`.
- **Loss banner:** when a covered event lands, a single card `Crop loss on F-12, day 88 · report within 72 hours` with a text countdown and a primary `Report loss`. If it cannot be filed, the button is disabled with the reason (`policy lapsed`, `acreage report missing`).
- **Claim page** with a horizontal text ribbon `Notice filed day 88 -> Adjuster hold -> Documents 2/4 -> Ready -> Settled day 365`, each step dated. Under it, the documents checklist: name, source, status (`filed / missing / rejected: reason`) and a `How to get it` hint. A readiness meter is derived from the checklist, never colour-only.
- **Denial reason card** instead of a bare code: `Claim not ready: the adjuster's report is missing. Upload it from the claim page to continue.` plus the appeal link when a denial is recorded.
- **Prevented-planting tab:** eligible acres, acreage-report requirement, `This event is shared with your crop-loss claim on F-12` and a `Recovery so far` combined figure. A duplicate attempt shows the existing claim key and links to it.
- **Appeal panel:** denial notice, `18 days left` in the 60-day window, evidence list, and the possible outcomes (`accepted`, `late`, `insufficient evidence`, `not denied`) before submitting.
- **Indemnity calendar marker** on day 365 with `pending / paid` and a receipt: APH x coverage x price basis, deductible, net indemnity, one ledger line and the NAV delta.
- **Primary flow:** read policy before the storm -> loss banner -> report inside the window -> file documents -> readiness turns green -> day-365 receipt -> renew or cancel.

## Data and server needs

- Add a typed `insurance` desk slice: policies `{id, crop, aphBuPerAcre, coverageLevelPct, premiumCents, premiumDueDay, status, coverageStartDay, claimsThisYear}`, claims `{id, policyId, eventKey, fieldId, lossDay, noticeDeadlineDay, noticeMet, status, adjusterHoldUntilDay, documents[{kind, source, status, reason}], readiness, denialCode, denialReason, estimatedIndemnityCents, settledDay, settledCents}`, ppClaims `{eventKey, acres, paidCents}` and appeal `{claimId, deadlineDay, outcomes}`.
- Project the shared per-event key so crop loss and prevented planting can be cross-referenced in one view.
- Return structured details for `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` and the year-end indemnity so the receipt and journal entry are itemised.
- Add catalog entries for `report_crop_loss`, `appeal_insurance_denial` and policy `renew`/`cancel`, with field and policy prefills.
- Add the indemnity settlement to the finance calendar projection (`finance-plan.ts:742`) and to a NAV line with `counted once`.

## Accessibility

- Countdowns are text plus days (`2 days left to report`), not a shrinking bar alone.
- Money, APH and coverage use tabular figures with units; the coverage level is a percentage with its symbol.
- Readiness is a checklist with text statuses, not a colour-only meter.
- The claim ribbon is an ordered list of steps with dates, navigable by keyboard.
- Document rows are buttons that announce their status change; dialogs trap focus.
- Reduced motion stops countdown pulses; the numbers remain.

## Player mental model and learnability

- **Prerequisites:** the student knows a policy has a premium and that a crop loss can be claimed.
- **Likely misconception:** a claim pays immediately or can be typed in. The policy card is the authority and indemnity settles at day 365, so both must be stated on the claim page.
- **First success:** report a loss inside 72 hours and watch one document fill the readiness checklist.
- **Teaching order:** policy, notice window, documents, readiness, settlement, then appeal.
- **Safe practice:** read the policy and notice window before any loss, and treat the claim amount as `estimated, settled at year end`.

## Usability risks

- **Filing late** - prevention: the 72-hour countdown on the loss banner; recovery: a late-notice message and the appeal option if a denial is recorded.
- **Missing one document** - prevention: the readiness checklist names each required document and its source; recovery: the denial card names the enabling action.
- **Double-claiming prevented planting and crop loss** - prevention: the shared per-event key warning; recovery: the dedupe refusal links to the existing claim.
- **Cancelling after a claim** - prevention: the cancel control explains the refusal rule before the click; recovery: the policy card shows why cancellation is refused.
- **Reading the estimate as a settled amount** - prevention: an `estimate` label and a note that the engine prices the indemnity; recovery: the receipt shows the settled calculation.

## Emotional experience and pacing

- **Before:** reassurance - `I'm insured` - then the shock of the loss.
- **During:** urgency for 72 hours, then patient paperwork.
- **After:** relief at readiness, a long wait, and an honest denial if it comes.
- **Peak and ending:** the indemnity posting on day 365 is the peak; the renewal decision is the ending. Remove the feeling of being trapped by a denial.

## Juice and feedback moments

- **Loss banner** (level 2): the banner appears with the countdown; reduced motion: instant card; sound: an alert knock, opt-in.
- **Readiness meter fills** (level 2): each filed document ticks; reduced motion: checklist text updates; sound: a check click, opt-in.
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

## Core dependencies (out of scope)

- APH, coverage, premium, price basis, indemnity math, settlement day, dedupe keys and appeal outcomes are engine-owned; the UI displays them and never computes an authoritative payout.
- Weather and crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system.
- Non-crop insurance lines are separate entities; this prompt covers the crop policy chain only.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The only claim surface is `InsuranceClaimWizard` (`insurance-claim-wizard.tsx:17-199`), opened from the finance desk (`finance-desk.tsx:515`); it collects policy, cause, acres and a note, then hands off to a raw form. - still open
  - No component anywhere shows the 72-hour notice window, the adjuster hold or the day-365 settlement; the player learns the rules from a rejection. - still open
  - The policy card does not foreground APH or coverage level; `insurancePlan` only prints whatever coverage-like fields it can pattern-match (`insurance-plan.ts:171-178`). - still open
  - The claim's document requirements are invisible. The engine tracks filed documents and readiness; the UI has no list, no status per document and no rejection reason. - still open
  - Prevented planting is a catalog button with no acreage-report requirement, no shared-event warning and no combined recovery figure; the dedupe refusal only appears as an error. - still open
  - There is no appeal entry point in Guided Farm, and no display of days left in the window or possible outcomes. - still open
  - Cancel and renew have no controls of their own; the player must find the enroll form and know its `action` argument. - still open
  - The indemnity settlement has no calendar marker or receipt, so the day-365 payoff is invisible even when it lands. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
