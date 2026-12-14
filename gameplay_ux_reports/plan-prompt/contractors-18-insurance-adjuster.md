# Insurance adjuster - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-18-insurance-adjuster.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - policy records, a guided claim wizard and a policy detail drawer exist, and the engine runs the 72-hour notice, 7-day adjuster hold, 60-day appeal and prevented-planting rules, but there is no coverage calendar, disaster countdown banner, claim tracker, prevented-planting picker, appeal composer or settlement card, and the report/appeal tools are uncurated specialist forms.

## What the prompt asks for

- Enroll or renew crop and non-crop policies before the deadlines and file a claim quickly after a covered loss.
- Make the clocks real and visible: 72-hour notice, 7-day adjuster hold, 60-day appeal window.
- Support prevented planting for a qualifying event with a picker that only accepts eligible events and explains the rest.
- Show four distinct appeal outcomes (never denied, late, insufficient evidence, accepted) and let evidence change the result.
- Settle indemnity into cash and NAV once, with the premium line visible, and never pay an uncovered claim.
- Surfaces: policy cards, coverage calendar, disaster banner "Report loss - 2 days left", claim tracker, prevented-planting picker, appeal evidence composer, settlement card.
- Manual: insurance tool set (enroll, renew, report loss, claim prevented planting, appeal, non-crop enroll/renew/claim), claim status detail, ledger premium and indemnity lines.
- AI cockpit: a trace of checking the policy, reporting inside the window, waiting out the hold and appealing with evidence, with a decision line recording the status code and deadline math.
- Failure states: late notice labelled honestly, blocked claim with reason and fix, duplicate filing deduped, lapsed policy renewal prompt, no-cash premium shortfall.
- The claim card never disappears while unresolved, and every state has a next action.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy cards with coverage, premium, status and enroll/renew | partial | partial | no | Policies table and drawer `finance-desk.tsx:1314-1421,1397-1420`; enroll action `action-catalog.ts:922-928`; renew via `enroll_insurance action=renew` (`insurance.ts:181-260`) |
| Coverage calendar (day 15 / 137 / 200 / Dec 10) | no | no | no | Deadlines published `insurance-engine.ts:56-69` and alerted `observe-alerts.ts:627-651`; only a flat deadlines tab `journal-panel.tsx:356-388` |
| Disaster banner with 72-hour countdown | no | no | no | Notice window `insurance-engine.ts:1030`; no banner; alerts render as plain text `journal-panel.tsx:356-388` |
| Report crop loss with field, crop, event, date and estimate | partial | partial | no | Guided claim wizard `insurance-claim-wizard.tsx:17-199`; `report_crop_loss` tool `insurance.ts:419-520`; no catalog row, so it is a specialist form |
| Claim tracker: notice -> hold -> decision -> appeal -> settled | partial | partial | no | Policy drawer shows only claim status `finance-desk.tsx:433-440`; no step tracker or decision day |
| Prevented-planting picker with eligible events only | no | partial | no | `pp-claim` action `action-catalog.ts:915-921`; eligibility `insurance.ts:720-730`; no picker or greyed reasons |
| Appeal composer with evidence checklist | partial | partial | no | Appeal tool `insurance.ts:948-1110`; policy drawer shows appeal days left `finance-desk.tsx:452-459`; no composer |
| Four appeal outcomes explained | no | partial | no | Reason strings `insurance-engine.ts:830-880`; `APPEAL_DENIED` tool data `insurance.ts:1000-1045`; no UI |
| Non-crop enroll / renew / claim | partial | partial | no | `noncrop-claim` action `action-catalog.ts:908-914`; tools `insurance.ts:1113,1270,1405,1446`; non-crop policies share the generic policy table |
| Settlement card: indemnity, premium, net, NAV | partial | partial | no | Indemnity estimate in drawer `finance-desk.tsx:444-451`; NAV panel `finance-desk.tsx:773-806`; no settlement card |
| Plain-language status codes (late notice, blocked) | partial | partial | no | `language.ts:3-30` has no insurance codes; generic `OutcomeBanner` shows the code and message `action-dialog.tsx:358-380` |
| AI decision line with status code and deadline math | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- There is no dedicated Insurance office. Policies are one table inside the Finance desk (`finance-desk.tsx:1314-1421`), mixed with loans and contracts, with no crop/non-crop grouping and no active/lapsed card state.
- The four published deadlines are never laid on a season timeline; only alert text reaches the journal (`observe-alerts.ts:627-651`).
- No disaster banner or countdown ring exists, so the 72-hour notice window is invisible until a claim is already late.
- The claim wizard opens whichever matching action is available (`insurance-claim-wizard.tsx:44-47`) and shows a generic estimate preview; it has no tracker, no decision day, no appeal step and no settlement.
- `report_crop_loss` returns `noticeMet`, `adjusterHoldUntilDay`, `documentsComplete`, `deadlineDay` and `timelinessReason` (`insurance-engine.ts:1040-1055`), none of which is rendered as a persistent claim card.
- The prevented-planting picker is just the standard action form; ineligible events are rejected by the engine rather than greyed with a reason.
- The appeal outcomes are only distinguishable in raw tool data; the four cases are not named on screen, and evidence strength is not guided.
- `language.ts` has no mapping for insurance codes, so a late notice reads as a code plus the engine message, not as a taught lesson.
- The policy drawer shows an indemnity "estimate" (`finance-desk.tsx:444-451`) but no settled indemnity, premium and net settlement card; the premium line survives only as a ledger record.

## Proposed UX

- **Insurance office** (Finance -> Money tab, or its own Insurance tab): crop policy cards and non-crop policy cards, each with coverage level, premium, deductible, active/lapsed status, next deadline and an Enroll or Renew button. Empty state: "No policy yet. Enroll before the sales-closing day so a loss can be covered."
- **Coverage calendar**: a season strip with sales closing day 15, acreage report day 137, premium due day 200 and the December 10 cutoff, a today marker, and a text list of the same dates. Each marker carries a one-line consequence ("After this day, no new coverage").
- **Disaster banner**: after a covered event, one banner above the office with "Report within 72 hours - 51 hours left", a text deadline date, the covered policy and a single "Report loss" button. It stays until reported or expired, and a late state changes to "Late notice - report anyway".
- **Claim tracker**: a numbered list - Notice filed -> Adjuster hold (7 days) -> Decision -> Appeal window (60 days) -> Settled - each with a date, a status chip and the next action. The hold step says "Adjuster hold, not a denial."
- **Prevented-planting picker**: only eligible events selectable; ineligible rows greyed with a reason ("Hail is covered as a loss, not as prevented planting").
- **Appeal composer**: evidence checklist (photos, field records, weather data, receipts) with strength hints, the 60-day deadline and the denial reason. The outcome card names which of the four cases occurred and what can still be done.
- **Settlement card**: indemnity, premium, net and a NAV note, with a "View policy" link; the claim remains inspectable afterwards.
- Primary flow: event -> banner -> report -> tracker -> hold -> decision -> (appeal -> outcome) -> settlement.
- Progressive disclosure: the office shows policy cards and one next action; the tracker and evidence live in a claim drawer.

## Data and server needs

- Project the RMA deadline set (`insurance-engine.ts:56-69`) into `TurnContext` so the calendar is real, not hardcoded.
- Surface `CropLossReport` fields (`noticeMet`, `adjusterHoldUntilDay`, `documentsComplete`, `deadlineDay`, `timelinessReason`) as a typed claim record or inbox entry after `report_crop_loss` (`insurance.ts:419`).
- Expose the appeal decision `reason` (`not_denied` / `late` / `insufficient_evidence` / `accepted`) and `deadlineDay` from `insuranceAppealDecision` (`insurance-engine.ts:830-880`) on the outcome card.
- Policy records already carry coverage, premium, deductible, expiry, claim status, APH, indemnity estimate and appeal days left through `policyDetail` (`finance-plan.ts:530-560`); promote the indemnity from estimate to settled when the ledger posts.
- Keep the 72-hour clock honest: `CROP_CLAIM_NOTICE_DAYS` and `CROP_ADJUSTER_HOLD_DAYS` (`insurance-engine.ts:1030-1033`) are engine truth and the UI reads them from the result, never recomputes.
- Denial and blocked notices are already inbox codes (`INSURANCE_CLAIM_DENIED`, `INSURANCE_CLAIM_BLOCKED`; `observe-alerts.ts:3896-3897`); link them to the claim card and the appeal tool.
- The premium and indemnity lines already post to the ledger; add a typed settlement entry with the net cents.

## Accessibility

- Keyboard path: Money tab -> Insurance office -> policy card -> claim tracker -> appeal drawer; dialogs trap focus and return it to the originating card.
- Countdowns are text plus a ring, with urgent announcements at 24 and 6 hours; never colour only.
- The claim tracker is a numbered list, not an icon strip, for screen readers.
- Money in dollars, dates written out ("June 12") with days remaining; event types in plain words, never internal ids.
- Reduced motion removes pulsing banners but keeps an urgent text badge.
- The claim form keeps field/crop/event/date first and collapses optional notes, preserving input on rejection.

## Player mental model and learnability

- **Prerequisites:** the student has an insured crop or asset and knows a weather event can damage a field.
- **Likely misconception:** "insurance pays for any loss." The office shows coverage and deductible, and a blocked claim names the reason (no policy, lapsed, not covered).
- **First success:** report a covered loss inside 72 hours and watch the tracker move from notice to adjuster hold.
- **Teaching order:** enroll before the deadline -> report quickly -> wait out the hold -> read the decision -> appeal with evidence.
- **Safe practice:** the coverage calendar and policy cards are readable before any claim, so a student can learn the deadlines in advance.

## Usability risks

- **Missing the 72-hour notice window** - prevention: the banner shows a countdown ring with hours left and the exact deadline; recovery: a late claim is labelled honestly with any remaining path, never backdated.
- **Assuming the hold is a denial** - prevention: the tracker shows Adjuster hold (7 days) as its own step with the decision day; recovery: the decision card explains the outcome and the appeal window.
- **Appealing without evidence** - prevention: the composer lists evidence items with strength hints before submitting; recovery: the insufficient-evidence outcome is distinct and the appeal can be retried inside 60 days.
- **Choosing an ineligible event for prevented planting** - prevention: the picker greys out ineligible events with a reason; recovery: the note explains what qualifies.

## Emotional experience and pacing

- **Before:** shock - hail on a Tuesday and a field flattened.
- **During:** urgency on the notice clock, then an uneasy wait through the adjuster hold.
- **After:** relief if paid; determination if denied and an appeal is possible.
- **Peak and ending:** the adjuster decision is the peak; the settlement card posting indemnity to cash and NAV is the ending. Remove the feeling that a claim can be gamed, and never let a denial be silent.

## Juice and feedback moments

- **Disaster banner countdown** (level 1): the ring and hours-left text update; reduced motion: static hours text; sound: none.
- **Claim filed** (level 2): the tracker advances to the adjuster hold with the decision day; reduced motion: static step; sound: paper stamp, opt-in.
- **Decision** (level 3): the claim card resolves to paid or denied with the reason; reduced motion: final state; sound: soft chime for paid, none for denied.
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

## Core dependencies (out of scope)

- Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned; the UX presents their results.
- A named adjuster portrait would be provider/catalog content; the current model is a code-driven claims desk (`insurance-engine.ts:71-95`).
- Full insurance product design (new policy types, subsidies) is core/catalog work, not a frontend change.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - There is no dedicated Insurance office. Policies are one table inside the Finance desk (`finance-desk.tsx:1314-1421`), mixed with loans and contracts, with no crop/non-crop grouping and no active/lapsed card state. - still open
  - The four published deadlines are never laid on a season timeline; only alert text reaches the journal (`observe-alerts.ts:627-651`). - still open
  - No disaster banner or countdown ring exists, so the 72-hour notice window is invisible until a claim is already late. - still open
  - The claim wizard opens whichever matching action is available (`insurance-claim-wizard.tsx:44-47`) and shows a generic estimate preview; it has no tracker, no decision day, no appeal step and no settlement. - still open
  - `report_crop_loss` returns `noticeMet`, `adjusterHoldUntilDay`, `documentsComplete`, `deadlineDay` and `timelinessReason` (`insurance-engine.ts:1040-1055`), none of which is rendered as a persistent claim card. - still open
  - The prevented-planting picker is just the standard action form; ineligible events are rejected by the engine rather than greyed with a reason. - still open
  - The appeal outcomes are only distinguishable in raw tool data; the four cases are not named on screen, and evidence strength is not guided. - still open
  - `language.ts` has no mapping for insurance codes, so a late notice reads as a code plus the engine message, not as a taught lesson. - still open
  - The policy drawer shows an indemnity "estimate" (`finance-desk.tsx:444-451`) but no settled indemnity, premium and net settlement card; the premium line survives only as a ledger record. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
