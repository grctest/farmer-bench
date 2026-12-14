# Extension bulletin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-26-extension-bulletin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the extension office exists as a free, low-bias advice source and can serve as a second opinion in the engine, but the three-day lag timeline, the evidence-versus-recommendation brief, the owner-hour cost and the planning reminders are not represented in the dashboard.

## What the prompt asks for

- A bulletin card that says "free, careful, slow" with accuracy band, three-day lag, 0.25 owner-hours and a no-conflict badge.
- A request that warns when the answer will arrive after the decision deadline, before spending the owner-hours.
- A structured brief with a summary, a recommendation, an evidence section, a "not sure about" section and a footer date.
- A lag timeline showing request day, answer day and decision deadline.
- A compare tray across the bulletin, the neighbour and a paid source.
- An owner-hours duty in the crew workload, an advice journal, and an empty state that teaches planning ahead.
- Failure recovery for a late request, no owner-hours, duplicate request, out-of-scope topic and a stale bulletin.
- Automation: a seasonal bulletin request filed to the inbox, a seasonal reminder, and an AI-cockpit "plan ahead" job.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bulletin card with cost, lag, accuracy, conflict | no | no | no | Source exists only in the engine table (`info-network.ts:65-74`); no client card |
| Request advice | no | partial | no | `request-advice` maps to `get_advice` (`action-catalog.ts:597-602`); generic schema form (`action-dialog.tsx`) |
| Three-day lag and deadline warning | no | no | no | Lag applied by `advisedLagDays` (`info-advice.ts:538-543`); no deadline comparison in the client |
| Owner-hours shown | no | no | no | Charged (`info-advice.ts:682-692`), never displayed |
| Brief with evidence/recommendation split | no | partial | no | Advice read shows source, topic, value ± band, expiry (`info-desk.tsx:646-689`); no brief body |
| Lag timeline | no | no | no | No timeline surface |
| Compare tray | no | no | no | No cross-source comparison |
| Owner-hours duty / workload | no | partial | no | Crew workload panel exists (`workforce-panel.tsx`); no owner-hours view |
| Advice journal and empty state | no | no | no | Journal is per action (`journal-panel.tsx`); no source/outcome link |
| Second opinion path | no | no | no | Engine supports the extension office as a neutral second opinion (`consultation.ts:1029-1060`) but no UI exposes it |
| Stale handling | no | partial | no | Expiry day shown as text (`info-desk.tsx:675-679`); no "ask again" action |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The extension office has no identity in the client; a student sees only a source id in a list (`info-desk.tsx:653-665`).
- The three-day lag is the entire lesson of the feature, and nothing in the UI shows it before or after the request.
- No deadline comparison: the engine can answer on day N+3, but no screen knows which decision it was meant to inform.
- The brief is a single `value ± errorBand`; evidence and recommendation are not separated because no recommendation body is published to the client.
- The 0.25 owner-hours cost is invisible even though it is charged (`info-advice.ts:682-692`).
- A second opinion from the extension office is possible in the engine (`consultation.ts:1029`) but unreachable from the dashboard.
- No compare tray, journal or empty state, and a duplicate request produces an engine code with no plain sentence (`language.ts:3-38`).
- No seasonal reminder, though a three-day lag is exactly the kind of constraint a reminder teaches.

## Proposed UX

- One "Extension office" card in the Info desk's Advisors section: "Free in cash, 0.25 owner-hours, answer in 3 days", accuracy in words ("careful and usually right"), a no-conflict badge and the next decision date it can still serve.
- Request flow: topic and field/enterprise, a small lag timeline (request today -> answer day 34 -> decision deadline day 35), an amber "the answer arrives after your deadline" warning with "ask earlier" and "use a faster source", then confirm.
- Pending card: a three-node timeline that fills as days pass, with a cancel that explains what happens to the owner-hours.
- Brief reader: title and date, summary, a labeled recommendation block, a labeled evidence block with sources, a "not sure about" block, and a footer age line. Nothing here changes farm state.
- Compare tray: the same question answered by extension, neighbour and paid analyst, sorted by cost then confidence.
- Plan-ahead helper: "Ask 3 days before you plant" chips that pre-fill the request for the next seasonal decision.
- Journal: each brief with topic, source, what the student did, and the outcome; a "should have asked earlier" lesson is recorded without penalty.
- Empty state: "No bulletin yet - the office answers in three days; ask before you need it."
- Second-opinion button on a consultation reply that routes to the extension office and marks the reply as cross-checked.

## Data and server needs

- `DeskViews.information` is `unknown` (`protocol.ts:944`); promote the advice slice with `sourceId`, `topic`, `value`, `errorBand`, `lagDays`, `ownerHours`, `costCents`, `observedAt`, `expiresAt` and the recommendation body from `AdviceRead` (`info-advice.ts:614-626`).
- `PUBLISHED_ADVICE_SOURCES` already has every card field (`info-network.ts:54-135`); no catalog change is needed.
- The decision deadline can come from the session calendar and the next work-window or crop-stage date already on `TurnContext` (`protocol.ts:1191-1219`), or from a small server-side helper that names the next decision for a topic.
- Owner-hours today exists in the engine (`adviceOwnerHoursToday`, `info-advice.ts:498-508`).
- The second-opinion route already exists in `consultation.ts:1015-1060`; expose its enabling tool.
- Redaction: publish only the coarse band, never the noise draw or hidden truth (`info-network.ts:406-484`).

## Accessibility

- The brief uses heading structure and lists that read cleanly in a screen reader; recommendation and evidence are separate labeled regions.
- The lag timeline has a text alternative ("asked day 31, answer day 34, deadline day 35").
- Cost, lag and accuracy always appear in the same order across source cards.
- Supports 200% text zoom without layout loss; no information is carried only by the timeline fill.
- Reduced motion: the timeline appears filled with its dates.

## Player mental model and learnability

- **Prerequisites:** the student knows a seasonal decision is ahead, can read a pending request, and understands that a day has owner-hours.
- **Likely misconception:** slow means useless. The lag timeline shows request day, answer day and decision deadline side by side.
- **First success:** ask one question three days before planting, watch the countdown, and read a brief that separates evidence from recommendation.
- **Teaching order:** what the extension office is, the three-day lag, the owner-hour cost, planning ahead, reading evidence, the journal.
- **Safe practice:** the bulletin is free in cash and reading it never changes farm state, so a first question risks only time.

## Usability risks

- **Asking too late for the decision** - prevention: the timeline warns before the owner-hours are spent; recovery: it offers an earlier ask or a faster paid source.
- **Acting from the summary and skipping the evidence** - prevention: recommendation and evidence sit in separate labeled blocks; recovery: the journal links the outcome back to the brief.
- **Trusting a stale bulletin** - prevention: the footer date and age are always visible; recovery: "ask again" re-queues with the lag shown.
- **Assuming the bulletin is unbiased because it is free** - prevention: the no-conflict badge explains that it does not sell what it recommends; recovery: the compare tray shows the other sources' bias words.

## Emotional experience and pacing

- **Before:** patient, planful curiosity - this is homework, not an emergency.
- **During:** quiet reading; the student should feel the office is careful and unhurried.
- **After:** grounded confidence, or a useful "I should have asked earlier" lesson.
- **Peak and ending:** the brief arriving before the deadline is the peak; the journal's seasonal outcome is the ending. Remove the feeling that three days is dead time.

## Juice and feedback moments

- **Request queued** (level 1): the lag timeline fills its three day nodes; reduced motion: the static timeline with dates; sound: none.
- **Bulletin arrives** (level 2): the brief unfolds and its evidence section opens; reduced motion: the full brief appears; sound: opt-in page turn.
- **Deadline warning** (level 1): the timeline marks the answer after the deadline in amber with text; reduced motion: same; sound: none.

## Open questions

- Is a three-day lag the right span to teach planning without feeling punitive?
- Do students read the evidence section, or jump straight to the recommendation?
- Should the office ever decline a question as out of scope, and how much of the season would that cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student understands the three-day lag before requesting advice.
- [ ] The UI warns when the answer will arrive after the decision deadline.
- [ ] The brief separates recommendation from evidence.
- [ ] The zero cash cost and the owner-hour cost are both visible.
- [ ] The compare tray shows the trade-off against faster and noisier sources.
- [ ] Duplicate requests never charge twice.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The seeded advice generation and the accuracy/bias draw (`info-network.ts`).
- Owner-hours accounting and the three-day lag delivery (`info-advice.ts`).
- The advice journal's outcome tracking.
- Reliability-band data for each source.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - The extension office has no identity in the client; a student sees only a source id in a list (`info-desk.tsx:653-665`). - still open
  - The three-day lag is the entire lesson of the feature, and nothing in the UI shows it before or after the request. - still open
  - No deadline comparison: the engine can answer on day N+3, but no screen knows which decision it was meant to inform. - still open
  - The brief is a single `value ± errorBand`; evidence and recommendation are not separated because no recommendation body is published to the client. - still open
  - The 0.25 owner-hours cost is invisible even though it is charged (`info-advice.ts:682-692`). - still open
  - A second opinion from the extension office is possible in the engine (`consultation.ts:1029`) but unreachable from the dashboard. - _likely addressed - verify_ (wave: "consult reply card")
  - No compare tray, journal or empty state, and a duplicate request produces an engine code with no plain sentence (`language.ts:3-38`). - still open
  - No seasonal reminder, though a three-day lag is exactly the kind of constraint a reminder teaches. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
