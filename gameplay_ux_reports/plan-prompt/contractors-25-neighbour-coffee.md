# Neighbour coffee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-25-neighbour-coffee.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the advice request is reachable as a generic tool and the note lands in the inbox, but the owner-hour cost, one-day wait, reliability band, source comparison and outcome journal that give the neighbour meaning are absent.

## What the prompt asks for

- Make visible that "free" advice costs 0.25 owner-hours and a one-day wait.
- Show a low-accuracy, mildly biased source without making it useless or comical.
- State honestly that the neighbour is not selling anything (no conflict).
- Encourage comparing sources and treating a rumour as a hypothesis.
- Split fact from opinion in the note ("He says the elevator is paying well - check the board").
- Record reads and outcomes in an advice journal, including ignored advice and wrong advice as a learning moment.
- Handle no owner-hours, duplicate reads (no second charge), stale advice and an unknown topic.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ask the neighbour for advice | partial | partial | no | `get_advice` appears as a "More tools" specialist (`action-catalog.ts:624-640`) and in the Manual tool browser; source is a form field (`schema-form.tsx`) |
| Owner-hour cost and one-day wait shown before asking | no | no | no | Owner-hours are absent from `SessionView` and `TurnContext` (`protocol.ts:551-578`, `647-671`); observe is not dry-runnable (`registry.ts:218-230`) |
| Read the note tomorrow | partial | partial | no | Delivered signals are captured into the inbox (`manager.ts:828-861`) and shown by `InboxCard` as text, details and raw JSON |
| Reliability band ("hit or miss") and bias | no | no | no | Advice source metadata in `src/farmbench/engine/info-network.ts` is not projected to any view |
| No-conflict badge | no | no | no | No advisor card exists |
| Compare neighbour with bulletin and paid sources | no | no | no | No comparison tray |
| Act on the note with a pre-filled task | no | no | no | Inbox entries have no action link back into the tool form |
| Ignore or dismiss | no | partial | no | `InboxCard` supports local dismissal (`inbox-card.tsx:61-64`); Guided Farm journal does not |
| Advice journal with outcomes | no | no | no | Journal is a localStorage turn log (`language.ts:66-153`), with no advice or outcome correlation |

## Gaps

- No advisor tray card, so the neighbour has no name, no accuracy band and no owner-hour line.
- Owner-hours are not modeled anywhere in the web protocol; the cost that defines this prompt cannot be displayed.
- The note is an unstructured inbox blob: no fact/opinion footer, no confidence hint and no "compare with another source" button.
- There is no pending-request card with an "answer tomorrow" countdown, and duplicate reads are only deduped silently by the engine.
- No compare tray, no reliability history and no outcome journal.
- Guided Farm cannot dismiss inbox entries or link them to an action.

## Proposed UX

- **Advisor tray** card: neighbour's name, "free in cash", "0.25 owner-hours", "answer tomorrow" and a reliability meter labeled "hit or miss", with a no-conflict line.
- **Confirm step** before asking: "This is free in cash. It uses 0.25 owner-hours and the answer arrives tomorrow." Buttons: Ask / Pick a different source.
- **Pending card** with a one-day countdown and a cancel before delivery.
- **Kitchen-table note** reader: short friendly paragraphs, a confidence hint, and a footer that separates fact from opinion. Buttons: **Compare sources**, **Open task** (pre-filled action), **Dismiss**, **Ask again** when stale.
- **Compare tray**: the same topic answered by neighbour, bulletin and paid sources in a stable order with cost and confidence.
- **Advice journal**: topic, source, note, decision and outcome after the fact, including "ignored" and "wrong, but no penalty".
- Primary flow: open question → Advisors → neighbour card → confirm cost/wait → note tomorrow → compare → act, ignore or wait → journal.

## Data and server needs

- Owner-hours budget and usage on `SessionView` or `TurnContext`.
- `AdviceSourceView` (accuracy band, bias band, costCents, lagDays, ownerHours, conflictOfInterest) and `AdviceSignalView` (content, confidence, deliveredAt, expiresAt, decisionUsable) in `protocol.ts`.
- A pending-request view with `dueAt`, and a journal query that joins advice with the later decision and result.
- Routes: `GET /api/sessions/:id/advisors`, `GET /api/sessions/:id/advice`, `GET /api/sessions/:id/advice/journal`; asking can stay on the turn route.
- Redactions: `records.ts` skips `market` and `reputation` (`records.ts:15-29`); the note's raw payload is already exposed through the inbox, so a curated note view should replace raw JSON as the primary display.

## Accessibility

- The note supports a plain-text mode and screen readers, with the fact/opinion split as text, not color.
- The reliability meter is described in words ("hit or miss"), not just a bar.
- The compare tray reads each source in a stable order with cost and confidence.
- Owner-hour cost uses the same units and formatting everywhere; keyboard focus stays trapped in the tray and note dialogs.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The player sees that coffee advice is free in cash but costs owner-hours and a day.
- [ ] The advice is clearly informal and carries a reliability hint.
- [ ] The compare tray weighs it against other sources.
- [ ] Duplicate reads never charge twice, and the journal records which sources were right.

## Core dependencies (out of scope)

- The seeded noisy advice generation and its accuracy/bias draw.
- Owner-hours accounting and one-day lag delivery.
- The advice journal's outcome correlation.
- Reliability-band data for the source.
