# Crop insurance evidence to indemnity chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Insurance tools, deadlines and inbox status exist, but the policy, claim readiness, prevented-planting dedupe, appeal window and day-365 indemnity are not represented as UI objects, so the claim workflow is a sequence of blind form submissions.

## What the prompt asks for

- The policy as authority: APH, coverage, premium and crop from the policy card, never typed in a claim.
- The claim workflow taught: 72-hour loss notice, adjuster hold, documents, readiness, denial reasons, day-365 settlement.
- Readiness as a checklist naming every required document and the exact denial reason.
- Prevented planting and crop loss sharing one per-event key for the acre-year.
- A real appeal path with its 60-day window and outcomes.
- Honest renewal/cancellation: a lapsed policy cannot pay; cancelling after a claim is refused.
- An indemnity calendar marker and a receipt with the calculation summary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy card (crop, APH, coverage, premium, due day) | no | partial | no | `get_insurance_status` prose in `InboxCard`; `enroll_insurance` form |
| Loss banner with 72-hour countdown | no | partial | no | `DeadlineList` shows insurance deadlines if present; no notice banner or countdown |
| Claim page with readiness checklist | no | no | no | No claim object is projected or drawn |
| Document filing | no | partial | no | `report_crop_loss` form with document fields |
| Prevented-planting tab + dedupe | no | partial | no | `claim_prevented_planting` tool exists; no shared-key display |
| Appeal panel with window | no | partial | no | `appeal_insurance_denial` form; deadline not linked |
| Indemnity calendar / receipt | no | partial | no | Year-end result text; no receipt card |
| Renew / cancel controls | no | partial | no | Tools exist; no policy status card |
| AI trace of report → documents → readiness | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- `GameScreen` has no Insurance card; the whole domain lives behind `ToolIndexDialog` and `PlayScreen`'s tool list.
- `get_insurance_status` returns prose; there is no policy object, status chip, premium due day or claim count.
- No readiness state exists in `TurnContext`, so the player cannot see what is missing before filing.
- The prevented-planting shared event key is invisible, so a dedupe refusal reads as a random error.
- The day-365 settlement marker and indemnity calculation are not surfaced.

## Proposed UX

- **Insurance hub** (Records → Insurance, plus a Guided Farm card): one policy card per crop with crop, APH, coverage level, premium, premium due day, status chip (active / cancelled / lapsed), coverage start and claims this year.
- **Loss banner:** event kind, field, day, "Report within 72 hours (2 days left)" and a `Report loss` button disabled with the reason if it cannot be filed.
- **Claim page:** status ribbon (notice filed → adjuster hold → documents → ready → settled), document checklist, readiness meter with text, denial reason card, claim amount preview labelled "estimated, settled at year end", and a prevented-planting tab.
- **Documents checklist:** each required document with name, source, status and rejection reason.
- **Prevented-planting tab:** eligible acres, acreage-report requirement, shared-event warning and combined recovery so far.
- **Appeal panel:** denial notice, days left in the 60-day window, evidence, and the possible outcomes explained before submitting.
- **Indemnity calendar:** a day-365 marker with `paid` / `pending`, and a receipt with APH × coverage × price basis, deductible and net indemnity.
- **Primary flow:** review policy → loss banner → report → gather documents → readiness → settle → receipt / appeal.

## Data and server needs

- Add an `insurance` projection to `TurnContext`: policies (id, cropId, aph, coverageLevel, premiumCents, premiumDueDay, status, coverageStartDay, claimsThisYear), claims (id, eventId, fieldId, status, noticeDay, noticeDeadline, adjusterHoldUntil, documents `[{kind, status, source, reason}]`, readiness, denialReason, estimateCents, settledDay, indemnityCents), prevented-planting entries and their shared key, appeal window.
- Project the indemnity calendar entry and the receipt `details` (APH, coverage, price basis, deductible, net).
- Link each deadline to its enabling tool (`report_crop_loss`, `file_acreage_report`, `appeal_insurance_denial`).
- Keep APH, coverage, premium, indemnity math and dedupe keys engine-side.

## Accessibility

- Countdowns are text plus days ("2 days left to report").
- Money, APH and coverage use tabular figures with units.
- Readiness is a checklist with text statuses, not a colour-only meter; the claim ribbon is a text list with dates.
- Documents are keyboard operable and announce status; dialogs trap focus.
- Reduced motion stops countdown pulses; the numbers remain.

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
- Weather/crop-loss events come from the environmental and crop systems; acreage reports from the FSA filing system.
- Non-crop insurance lines are separate entities; this prompt covers the crop policy chain only.
