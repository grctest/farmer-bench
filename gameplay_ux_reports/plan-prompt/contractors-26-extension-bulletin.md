# Extension bulletin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-26-extension-bulletin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The extension office is a real free advice source (0.78 accuracy, 3-day lag, 0.25 owner-hours), the pending request is already projected with its due day, and the farm publishes dated deadlines and planting windows - but there is no bulletin card, no lag timeline that sets the answer day against a decision deadline, no brief that separates evidence from recommendation, and no planning-ahead reminder, so "slow but solid" is a fact in a table rather than a lesson.

## What the prompt asks for

- Teach that slow, reliable information is a planning tool, not an emergency tool: a three-day lag changes when you ask.
- Show the source's honesty: no conflict of interest, low bias, solid accuracy.
- Make the owner-hour cost visible alongside the zero cash cost.
- Encourage reading the bulletin before the season, not during the crisis.
- Let the student compare it with the fast paid service and the noisy neighbour.
- Provide the advisor card, bulletin reader, lag timeline, compare tray, owner-hours bar, advice journal and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Extension source with accuracy, lag, cost | partial | partial | partial | `extension_bulletin` accuracy 0.78, bias 0.02, free, lag 3, 0.25 h, no conflict `info-network.ts:66-74`; shown only in the Info source table `info-desk.tsx:1670-1790` |
| Zero cash cost and owner-hour cost before request | no | no | no | The `get_advice` form exposes topic and a free-text source `action-fields.ts:740-747`; hours are charged server-side `info-advice.ts:499-510` |
| Three-day lag shown before request | partial | partial | no | Pending read due day `info-desk.tsx:1985-2005`, project `observe.ts:4227-4240`; the ask form shows no lag |
| Lag timeline against the decision deadline | no | no | no | Dated deadlines exist with `daysUntil`, `severity`, `affectedIds` `deadline-pin.ts:1-70`, `journal-panel.tsx:547-570`; nothing joins them to an advice due day |
| Brief with evidence and recommendation separated | partial | partial | no | Advice read cards `info-desk.tsx:1830-1980`; no heading outline, no evidence section, no `not sure about` section |
| Compare against paid and neighbour | no | no | no | Static source table only |
| Planning-ahead reminder | no | no | no | No seasonal reminder surface; planting windows exist per crop `crop-plan.ts:618-650` |
| Duplicate request never charges twice | partial | partial | partial | Dedupe key `info-advice.ts:485-495`; `DUPLICATE_ADVICE_REQUEST` not presented as a card |
| No owner-hours recovery | no | no | no | `NO_OPERATOR` gate `info-advice.ts:499-510`; `language.ts:163` text; no queue-for-tomorrow |
| Stale bulletin shown as stale | partial | partial | no | Read card prints `Expires day N` `info-desk.tsx:1878-1880`; no age word or `ask again` |
| Request receipt with answer day | partial | partial | no | Generic action receipt `action-dialog.tsx:883-980`; pending read lists due day `info-desk.tsx:1985-2005` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- No advisor card. The extension office exists as one row in the Info source table (`info-desk.tsx:1670-1790`) with accuracy, bias, cost and lag; there is no "free, careful, slow" card and no no-conflict badge (the table only flags a conflict when one exists, `info-desk.tsx:1885`).
- No lag timeline. `deadlines` already carry `daysUntil`, `severity` and `affectedIds` (`deadline-pin.ts:1-70`), and pending advice carries `dueAt` (`observe.ts:4227-4240`), yet nothing draws request day, answer day and decision deadline on one line or warns when the answer arrives too late.
- No planning-ahead reminder. The nearest deadline is used for urgency, not for "ask three days before this".
- The brief does not exist as a document. The read is a card with a value and a band (`info-desk.tsx:1830-1980`); there is no heading outline, evidence block, recommendation block or `not sure about` block.
- The ask control hides the deal: no owner-hours, no lag, no answer date (`action-fields.ts:740-747`).
- No compare tray and no "what you get" line per source.
- No owner-hours bar beside the request; the ring lives in the People desk (`people-desk.tsx:708-780`).
- No `queue for tomorrow` path when hours are spent; the day is discovered only from the `NO_OPERATOR` error (`info-advice.ts:499-510`, `language.ts:163`).
- No `ask again` action on a stale read; only the expiry day is printed.
- The pending card does not show the owner-hours spent or the decision deadline it must beat.

## Proposed UX

- **Advisor card** in the Info desk and the Today card: "Extension bulletin - free, careful, slow", with `3-day answer`, `0.25 owner-hours`, an accuracy word, and `no conflict of interest` stated explicitly.
- **Ask dialog:** topic picker, field or enterprise picker by name, the deal line `Free in cash - 0.25 owner-hours - answer in 3 days`, and, when a dated deadline is known, `answer day D+3 beats the June 12 deadline` or a warning in amber.
- **Request receipt:** question, owner-hours spent, answer day and the decision deadline it must beat, with `Done`.
- **Lag timeline:** a small three-node strip (asked today → answer day → deadline) with the deadline marker from `deadline-pin.ts`, amber when the answer lands after it.
- **Bulletin reader:** a clean page with a title, a summary, a recommendation block, an evidence block, a `not sure about` block and a footer date; each block keeps its own heading so a screen reader hears the outline.
- **Compare tray:** the same question across bulletin, paid analyst and neighbour with cost, wait and reliability.
- **Advice journal:** outcomes over the season per source.
- **Empty state:** "No bulletin yet - it arrives in three days; ask before the decision, not after."
- Primary flow: season decision ahead → card → ask (timeline warns if late) → countdown → brief before the deadline → plan → journal.

## Data and server needs

- Prefill `source` from a source picker; the published rows already reach the Info desk with `ownerHours`, `lagDays`, `accuracy`, `bias` and `sellsRecommendation` (`observe.ts:4165-4180`).
- Project `pendingAdvice` with topic, `ownerHours`, `dueAt`, `signalRef` and the decision deadline it targets (`observe.ts:4227-4240`; `deadline-pin.ts`).
- Join the pending read to the nearest relevant deadline by `affectedIds` or topic so the timeline is honest about what it compares.
- Surface `ownerHours`, `costCents`, `lagDays`, `dueAt` and `signalExpiry` from `get_advice` results (`info-advice.ts:730-800`).
- Expose owner hours remaining today in the ask dialog (`people-desk.tsx:708-780`).
- Keep the read's evidence fields if the engine publishes them; otherwise the reader may only show the value, the band and the confidence label - it must not invent an evidence section.
- Map `NO_OPERATOR`, `DUPLICATE_ADVICE_REQUEST` and `STALE_ADVICE` to copy with the next action.

## Accessibility

- The brief uses a real heading outline and lists that read cleanly in a screen reader.
- The lag timeline has a text alternative naming the request day, answer day and deadline.
- Cost, lag and accuracy are always presented in the same order.
- The brief supports larger text without layout loss; figures keep their units.
- The ask dialog traps focus and returns it to the advisor card; Escape closes the compare tray.
- At 360 px the card, timeline and brief stack in one column with 44 px Ask and Compare targets and no horizontal overflow.
- Axe-clean with the brief open.

## Player mental model and learnability

- **Prerequisites:** the student knows a seasonal decision is ahead, can read a pending request, and understands a day has owner-hours.
- **Likely misconception:** slow means useless. The lag timeline puts the request day, answer day and decision deadline side by side.
- **First success:** ask one question three days before planting, watch the countdown, and read a brief that separates evidence from recommendation.
- **Teaching order:** what the extension office is, the three-day lag, the owner-hour cost, planning ahead, reading evidence, the journal.
- **Safe practice:** the bulletin is free in cash and reading never changes farm state, so a first question risks only time.

## Usability risks

- **Asking too late for the decision** - prevention: the timeline warns before the owner-hours are spent; recovery: it suggests an earlier ask or a faster paid source.
- **Acting from the summary and skipping the evidence** - prevention: recommendation and evidence are separate labelled blocks; recovery: the journal links the outcome back to the brief.
- **Trusting a stale bulletin** - prevention: the footer date and age are always visible; recovery: `ask again` re-queues with the lag shown.
- **Spending the morning without noticing** - prevention: owner hours are in the button label; recovery: the receipt restates them and offers the queue for tomorrow.
- **Duplicate request** - prevention: the existing pending request opens in the form; recovery: no second charge.

## Emotional experience and pacing

- **Before:** patient, planful curiosity - this is homework, not an emergency.
- **During:** quiet reading; the student should feel the office is careful and unhurried.
- **After:** grounded confidence, or a useful "I should have asked earlier" lesson.
- **Peak and ending:** the brief arriving before the deadline is the peak; the journal's seasonal outcome is the ending. Remove the feeling that three days is dead time.

## Juice and feedback moments

- **Request queued** (level 1): the lag timeline fills its three day nodes; reduced motion: the static timeline with dates; sound: none.
- **Bulletin arrives** (level 2): the brief unfolds and its evidence section opens; reduced motion: the full brief appears; sound: opt-in page turn.
- **Deadline warning** (level 1): the timeline marks the answer after the deadline in amber; reduced motion: same; sound: none.

## Open questions

- Is a three-day lag the right span to teach planning without feeling punitive?
- Do students read the evidence section, or jump straight to the recommendation?
- Should the office ever decline a question as out of scope, and how much of the season would that cost?

## Acceptance criteria

- [ ] A student understands the three-day lag before requesting advice.
- [ ] The UI warns when the answer will arrive after the decision deadline.
- [ ] The brief separates recommendation from evidence.
- [ ] The zero cash cost and the owner-hour cost are both visible.
- [ ] The compare tray shows the trade-off against faster and noisier sources.
- [ ] Duplicate requests never charge twice.
- [ ] The ask dialog shows the owner-hours, the three-day lag and the answer date before the request.
- [ ] The brief has a heading outline, and recommendation and evidence are separate labelled sections.
- [ ] No raw tool name, bulletin id or JSON appears on the tray or the brief.
- [ ] A 360 px render of the brief has no horizontal overflow, and axe reports no serious or critical violations.
- [ ] A test would fail if the timeline stopped warning when the answer day passed the deadline.

## Core dependencies (out of scope)

- The seeded advice generation and the accuracy/bias draw.
- Owner-hours accounting and the three-day lag delivery.
- The advice journal's outcome tracking.
- Reliability-band data for the source.
