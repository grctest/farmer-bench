# Neighbour coffee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-25-neighbour-coffee.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the neighbour exists as a published advice source and a generic advice request whose read lands in the Info desk, but the owner-hour cost, the one-day wait, the reliability band, the compare tray and the advice journal that give the visit meaning are absent.

## What the prompt asks for

- A kitchen-table advisor card that states "free in cash, 0.25 owner-hours, answer tomorrow" before the ask.
- A low-accuracy, mildly biased but useful source, with conflict status shown honestly ("not selling anything").
- A conversational note that separates fact from opinion and carries a confidence hint.
- A compare tray that puts the same question to the neighbour, the extension bulletin and a paid source.
- An owner-hours bar that shows the coffee visit as a duty like any other.
- An advice journal recording topic, source, advice, decision and outcome.
- Empty states, duplicate-read protection, stale-advice handling and an "unknown topic" fallback.
- Automation: a scheduled morning visit, a foreman duty to collect local wisdom, and an AI-cockpit "should I trust this" job.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour card with cost and lag | no | no | no | No advisor card; the source exists only in the engine table (`info-network.ts:54-64`) |
| Ask for advice | no | partial | no | `request-advice` maps to `get_advice` in one generic action (`action-catalog.ts:597-602`); the form is schema-driven (`action-dialog.tsx`) |
| Owner-hour cost shown | no | no | no | Owner hours are charged (`info-advice.ts:682-692`) but never displayed in the client |
| One-day wait visible | no | no | no | Lag is applied by `advisedLagDays` (`info-advice.ts:538-543`); no countdown surface |
| Note reader with fact/opinion split | no | partial | no | Advice reads show source, topic, value ± band, expiry and conflict (`info-desk.tsx:646-689`); no note text or footer |
| Reliability band | no | no | no | Accuracy 0.55 / bias 0.08 are published (`info-network.ts:55-64`) but never rendered |
| Compare tray | no | no | no | No cross-source comparison; sources are only a fallback list in an error (`info-advice.ts:441-443`) |
| Owner-hours bar | no | partial | no | Crew workload panel exists (`workforce-panel.tsx`); no owner-hours duty view |
| Advice journal with outcomes | no | no | no | Journal is per action (`journal-panel.tsx`); no source/outcome correlation |
| Empty state and duplicate protection | no | partial | no | Engine returns `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:480-486`); `explainCode` has no mapping for it (`language.ts:3-38`) |
| Neighbour flavour in the world | partial | partial | no | Neighbours desk standings (`neighbours-desk.tsx:398-430`); seeded briefing rumours (`info-network.ts:349-396`) |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The neighbour is a row in a source table, not a character: no name, no visit, no voice (`info-network.ts:54-64`).
- The cost that makes the visit interesting - 0.25 owner-hours and a one-day wait - is charged but invisible (`info-advice.ts:538-543`, `682-692`).
- The note arrives as `value ± errorBand`, which reads like an instrument, not a kitchen-table opinion.
- No fact/opinion split, though the prompt's whole lesson is "he says the elevator is paying well - check the board".
- The reliability band and the "no conflict" status are never shown, so the student cannot learn which source to trust for which question.
- No compare tray, no journal outcome line, and no empty state.
- Rumours already exist in the morning briefing with per-tag reliability (`info-network.ts:172-190`, `349-396`), but the client gives them no dedicated card.
- A duplicate or unknown-topic request produces an engine code with no plain sentence (`language.ts:3-38`).

## Proposed UX

- Add one "Advisors" section to the Info desk rather than a new screen: a warm neighbour card ("Coffee with the neighbour - free in cash, 0.25 owner-hours, answer tomorrow"), beside the bulletin and paid cards, each with accuracy in words and conflict status.
- Ask flow: pick a topic (planting, spraying, selling, equipment), a confirm sentence that repeats the cash and time cost, and a disabled state when owner-hours are spent, with "queue it for tomorrow".
- Note reader: short conversational paragraphs, a confidence hint ("he sounds sure, but he is hit or miss"), and a footer that splits "What he says" from "Check this", linking the fact to the relevant desk (Market, Weather, Equipment).
- Compare tray: one question, three columns (neighbour, bulletin, paid), sorted by cost then confidence, with lag and accuracy words.
- Owner-hours bar: the visit appears as a duty with its 0.25 h alongside crew work.
- Journal: each note with topic, source, what the student did and what happened; a check or shrug glyph, never a buzzer.
- Empty state: "No notes yet - the neighbour answers tomorrow morning".
- Duplicate: opening the pending note instead of charging again; unknown topic: "He does not know about that; he can talk about planting or selling".

## Data and server needs

- `DeskViews.information` is `unknown` (`protocol.ts:944`); promote a bounded advice slice with `sourceId`, `kind`, `topic`, `value`, `errorBand`, `accuracy`, `bias`, `lagDays`, `ownerHours`, `costCents`, `expiresAt` and `conflictOfInterest` from `AdviceRead` (`info-advice.ts:614-626`) and `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:54-135`).
- Owner-hours today already exists in the engine (`adviceOwnerHoursToday`, `info-advice.ts:39-41`, `498-508`); expose it as a read-only number.
- A `sourceLabel` and a one-line `sourceCharacter` per source so the UI never invents personality.
- Journal correlation needs the decision record and the realized outcome; the advice read's `observedAt` and expiry (`info-advice.ts:611-613`) are the join key.
- Rumour cards can reuse `RumourItem` (`info-network.ts:192-217`) with its `calibratedReliability` and `stale` flag.
- Redaction: never publish the noise draw or hidden truth, only the coarse band (`info-network.ts:406-484`).

## Accessibility

- The note supports a plain-text mode and screen readers; the fact/opinion split is in text, not layout alone.
- The reliability meter is described in words ("hit or miss"), not only a bar.
- The compare tray reads each source in a stable order with cost, lag and confidence.
- Owner-hour cost uses the same units and formatting everywhere (0.25 h).
- Reduced motion: the neighbour card fades in place; no mug animation required.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has owner-hours, that advice arrives later, and where the Info desk lives.
- **Likely misconception:** free advice costs nothing. The card states "free in cash, 0.25 owner-hours, answer tomorrow" before the ask.
- **First success:** ask one low-stakes question on day one, read the note tomorrow, and compare it with the bulletin.
- **Teaching order:** who the neighbour is, cash versus time, the one-day wait, the reliability hint, the compare tray, the journal.
- **Safe practice:** the first question is low-stakes, and ignoring the note costs nothing beyond the morning already spent.

## Usability risks

- **Asking with no owner-hours left** - prevention: the card shows the cost and disables the ask when the crew is spent; recovery: it offers to queue the question for tomorrow.
- **Treating a rumour as fact** - prevention: the note footer splits fact from opinion; recovery: the compare tray opens the same question across sources.
- **Judging the source from one note** - prevention: the meter says "hit or miss"; recovery: the journal shows outcomes over three reads.
- **Double-charging a repeated ask** - prevention: the pending note is opened instead of a new request; recovery: the duplicate message names the existing note (`info-advice.ts:480-486`).

## Emotional experience and pacing

- **Before:** warm, low-stakes curiosity - the kitchen-table visit.
- **During:** a short, human read; the student should smile but stay skeptical.
- **After:** amusement plus a check - "was he right?" - answered by the journal.
- **Peak and ending:** the neighbour's surprise visit is the peak; the journal verdict after the season is the ending. Remove any feeling that asking was stupid.

## Juice and feedback moments

- **Neighbour drops by** (level 2): his card slides into the tray with a coffee-cup glyph; reduced motion: the card fades in place; sound: opt-in mug clink.
- **Note delivered** (level 1): the inbox line shows the topic and a confidence hint; reduced motion: same; sound: none.
- **Journal verdict** (level 2, Guided only): right and wrong notes get a check or shrug glyph, never a buzzer; reduced motion: the text label; sound: none.

## Open questions

- Does 0.25 owner-hours feel like a real morning cost, or too cheap to matter?
- Should the neighbour ever be right about something the paid sources miss, so students weigh sources instead of ranking them?
- Is a friendly voice enough to keep a wrong note from feeling like wasted time?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student can see that the coffee advice is free in cash but costs owner-hours and a day.
- [ ] The advice is clearly informal and carries a reliability hint.
- [ ] The compare tray lets the student weigh it against other sources.
- [ ] The journal records the outcome and shows which sources were right.
- [ ] A wrong note is treated as a learning moment, not a bug.
- [ ] Duplicate reads never charge twice.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The seeded noisy advice generation and its accuracy/bias draw (`info-network.ts`).
- Owner-hours accounting and the one-day lag delivery (`info-advice.ts`, `market-advice.ts`).
- The advice journal's outcome correlation.
- Reliability-band data for each source.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - The neighbour is a row in a source table, not a character: no name, no visit, no voice (`info-network.ts:54-64`). - still open
  - The cost that makes the visit interesting - 0.25 owner-hours and a one-day wait - is charged but invisible (`info-advice.ts:538-543`, `682-692`). - still open
  - The note arrives as `value ± errorBand`, which reads like an instrument, not a kitchen-table opinion. - still open
  - No fact/opinion split, though the prompt's whole lesson is "he says the elevator is paying well - check the board". - still open
  - The reliability band and the "no conflict" status are never shown, so the student cannot learn which source to trust for which question. - still open
  - No compare tray, no journal outcome line, and no empty state. - still open
  - Rumours already exist in the morning briefing with per-tag reliability (`info-network.ts:172-190`, `349-396`), but the client gives them no dedicated card. - still open
  - A duplicate or unknown-topic request produces an engine code with no plain sentence (`language.ts:3-38`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
