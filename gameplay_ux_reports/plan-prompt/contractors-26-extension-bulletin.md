# Extension bulletin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-26-extension-bulletin.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the advice tool is reachable and a structured reply eventually appears in the inbox, but the three-day lag, deadline warning, evidence/recommendation split and source comparison that define the bulletin are not represented.

## What the prompt asks for

- Teach that slow, reliable information is a planning tool: the three-day lag changes when you ask.
- Show the source's honesty: no conflict of interest, low bias, solid accuracy.
- Make the owner-hour cost visible alongside the zero cash cost.
- Encourage reading before the season, not during a crisis.
- Compare it with the fast paid service and the noisy neighbour.
- Deliver a structured brief with sources, a recommendation and a "what would change this" section.
- Warn when the answer will arrive after the decision deadline; handle no owner-hours, duplicate requests, out-of-scope topics and staleness.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ask the extension office | partial | partial | no | `get_advice` is a "More tools" specialist (`action-catalog.ts:624-640`) with a schema-derived form (`schema-form.tsx`) |
| Three-day lag shown before request and counted down after | no | no | no | No lag or pending-request view in `protocol.ts`; the inbox only appears after delivery (`manager.ts:828-861`) |
| Zero cash cost plus 0.25 owner-hours | no | no | no | Owner-hours are not in `SessionView`/`TurnContext` (`protocol.ts:551-578`, `647-671`) |
| No-conflict and accuracy display | no | no | no | Source metadata exists in `src/farmbench/engine/info-network.ts:66-74` but is unprojected |
| Structured bulletin reader | partial | partial | no | `InboxCard` shows free text, primitive details and raw JSON (`inbox-card.tsx:114-158`) |
| Compare with neighbour and paid sources | no | no | no | No advisor tray |
| Deadline-before-answer warning | no | no | no | No link between advice `dueAt` and deadlines in the UI |
| Plan-ahead reminder | no | no | no | No reminder or seasonal planner surface |
| Duplicate request opens the existing request | no | no | no | Dedupe happens only inside the engine; the UI just sends another call |
| Stale bulletin handling | no | no | no | Expiry exists on the engine signal but is not projected |

## Gaps

- No advisor tray card with cost, lag, accuracy, owner-hours and no-conflict badge.
- No pending-request card: the student cannot see that a bulletin is on its way or when it will arrive.
- The inbox entry does not separate recommendation from evidence, and there is no "not sure about" or footer date.
- No lag timeline, no deadline cross-check and no seasonal planning reminder.
- `get_advice` is not dry-runnable (`registry.ts:218-230`), so the cost and lag cannot be previewed in `ActionDialog`.
- Owner-hours do not exist in the web protocol at all.

## Proposed UX

- **Advisor tray** card: "Extension bulletin: free, careful, slow" with accuracy band, three-day lag, 0.25 owner-hours and a no-conflict badge.
- **Request dialog**: topic and field/enterprise, a lag timeline (request today → answer in 3 days → decision deadline), a warning when the answer arrives too late, and a total-cost line before confirm.
- **Pending card**: countdown, "will arrive day N", cancel, and a duplicate-request shortcut that opens the existing request instead of charging again.
- **Bulletin reader**: title, summary, recommendation, evidence section, "not sure about" section and a dated footer; a freshness line and **Ask again** when stale.
- **Plan ahead**: pick a season date and get a reminder to ask three days earlier.
- **Compare tray**: the same topic from bulletin, neighbour and paid analyst in a stable order.
- **Advice journal**: source, advice, decision and outcome.
- Primary flow: seasonal decision → Advisors → bulletin card → request with lag timeline → pending → brief → act → journal.

## Data and server needs

- Owner-hours budget/usage; `AdviceSourceView`, `AdviceSignalView` and a pending `AdviceRequestView` with `dueAt` and decision-deadline context in `protocol.ts`.
- Deadlines are already in `TurnContext` (`observation.ts:203-223`), so the lag-versus-deadline warning can be computed server-side or in the client once the request `dueAt` is projected.
- Routes: `GET /api/sessions/:id/advisors`, `GET /api/sessions/:id/advice`, `GET /api/sessions/:id/advice/journal`; requests can reuse the turn route.
- Redactions: `records.ts` skips `market` and `reputation` (`records.ts:15-29`); the bulletin content should be a curated view rather than the raw inbox payload.

## Accessibility

- The brief uses heading structure and lists that read cleanly in a screen reader.
- The lag timeline has a text alternative ("requested day 12, answer day 15, deadline day 14 - too late").
- Cost, lag and accuracy always appear in the same order.
- The bulletin supports larger text without layout loss; focus is trapped in the request and reader dialogs.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-day lag is understood before requesting advice.
- [ ] The UI warns when the answer will arrive after the decision deadline.
- [ ] The brief separates recommendation from evidence, and both the zero cash cost and owner-hour cost are visible.
- [ ] Duplicate requests never charge twice.

## Core dependencies (out of scope)

- Seeded advice generation and the accuracy/bias draw.
- Owner-hours accounting and three-day lag delivery.
- The advice journal's outcome tracking.
- Reliability-band data for the source.
