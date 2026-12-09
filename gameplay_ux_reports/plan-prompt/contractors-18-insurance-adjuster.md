# Insurance adjuster - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-18-insurance-adjuster.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Policy, claim, prevented-planting, appeal and non-crop tools exist and deadlines surface in the deadline list, but the three clocks (72 hours, 7 days, 60 days) have no visual tracker, so a student can only learn about a late notice after filing one.

## What the prompt asks for

- Enroll or renew policies before deadlines and file a claim quickly after a covered loss.
- Make the clocks real and visible: 72-hour notice, 7-day adjuster hold, 60-day appeal window.
- Support prevented planting for a qualifying event with a picker that only accepts eligible events.
- Show four distinct appeal outcomes and let evidence change the result.
- Settle indemnity into cash and NAV once, and never pay a claim that is not covered.
- Provide policy cards, a coverage calendar, a disaster banner, a claim tracker, an appeal composer and a settlement card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See policies and coverage | no | no | no | No policy projection; `records.ts` may list policies as ids but `RecordsDialog` has no coverage detail |
| Enroll or renew | no | partial | partial | `enroll_insurance` / non-crop tools are generic forms; Guided only via "More tools" |
| Coverage calendar | no | no | no | `DeadlineList` shows individual deadlines, not sales closing / acreage / premium / Dec 10 together |
| Report a loss within 72 hours | partial | partial | partial | `report_crop_loss` generic tool; `AlertList` may show an event but no countdown |
| Claim tracker (hold, decision, appeal) | no | no | no | No claim projection or stepper |
| Prevented-planting picker with eligible events | no | partial | no | Generic event field; eligibility is only an engine error |
| Appeal with evidence and four outcomes | no | partial | no | `appeal_insurance_denial` generic form; outcomes appear as codes |
| Settlement into cash/NAV | no | no | no | Journal is code-level; ledger not projected |
| Blocked claim reason and fix | partial | partial | no | Error codes in `language.ts` are generic |

## Gaps

- `Guided Farm`: no Records -> Insurance office, no policy cards, no disaster banner and no claim tracker. All insurance actions are hidden behind "More tools".
- No countdown surface for 72 hours / 7 days / 60 days; the deadline list only shows deadlines that the observation already models.
- `ActionDialog`: event type is free text; the prevented-planting picker does not disable ineligible events with a reason.
- `InboxCard`: claim status and appeal outcomes are raw text; the four outcomes are not distinguished.
- `JournalPanel`: no settlement card showing indemnity, premium, net and NAV.
- `AIScreen`: no decision line with status code and deadline math; transcript lists tool names.

## Proposed UX

Add a **Records -> Insurance office** with policy and claim surfaces.

- **Policy cards:** crop and non-crop lines with coverage level, premium, active/lapsed status and `Renew`/`Enroll`.
- **Coverage calendar:** sales closing day 15, acreage report day 137, premium due day 200 and the December 10 cutoff on the season timeline with today's marker.
- **Disaster banner:** after a covered event, a countdown ring plus text ("Report within 72 hours - 51 hours left") and one `Report loss` button.
- **Claim tracker:** Notice filed -> Adjuster hold (7 days) -> Decision -> Appeal window (60 days) -> Settled, each with a date and status chip.
- **Prevented-planting picker:** only eligible events selectable, with a note on why others are greyed out.
- **Appeal composer:** evidence checklist (photos, field records, weather data, receipts) with strength hints and the deadline.
- **Settlement card:** indemnity, premium, net and a NAV note.

Primary flow: event -> banner -> report -> wait -> decision -> appeal or settle -> inspect.

## Data and server needs

- Add an `insurance` projection to `TurnContext`: policies (crop, coverage, premium, status, deadlines), claim status with notice/hold/decision/appeal dates and window ends, prevented-planting eligibility by event, evidence checklist and settlement amounts.
- Add the coverage calendar dates from the insurance engine so the UI does not hardcode them.
- Expose claim status codes with a plain-language mapping (`CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`) and the remaining path.
- Add `InsuranceOfficeView`, `ClaimTrackerView` and `AppealOutcomeView` to `protocol.ts`; persist claims after settlement.
- Reuse `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial` and the non-crop tools.

## Accessibility

- Countdowns are text plus a ring, with urgent announcements at 24 and 6 hours; never colour only.
- The claim tracker is a numbered list for screen readers, not just icons.
- Money is dollars; dates are written out ("June 12") with days remaining.
- Event types are described in plain words, not internal IDs.
- Reduced motion removes pulsing banners; an urgent text badge remains.
- Forms keep field/crop/event/date first and collapse optional notes.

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

## Core dependencies (out of scope)

- Loss estimation, coverage math, weather triggers and adjuster timing are engine-owned; the UX presents their results.
- A named adjuster character and portrait would be provider/catalog content; the current model is a code-driven claims desk.
- Full insurance product design (new policy types, subsidies) is core/catalog work, not a frontend change.
