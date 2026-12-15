# Neighbour coffee - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-25-neighbour-coffee.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The neighbour already exists as a rumour speaker with a published reliability band and as a free-in-cash advice source that costs 0.25 owner-hours and a day, and the town board renders rumours with words and dots, but there is no coffee card, no ask receipt, no compare tray across sources and no journal verdict, so the "free advice is not free" lesson rests on one line in a source table.

## What the prompt asks for

- Teach that "free advice" still costs time: 0.25 owner-hours and a one-day wait.
- Model a low-accuracy, mildly biased source without making it useless or comical.
- Show conflict status honestly: the neighbour is not selling anything.
- Encourage comparing sources and treating a rumour as a hypothesis.
- Make the advice journal the place where the student learns which source to trust for which question.
- Provide the Advisors tray, kitchen-table note, compare tray, owner-hours bar, advice journal and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour as an advice source | partial | partial | partial | `neighbour_coffee` accuracy 0.55, bias 0.08, free, lag 1, 0.25 h, no conflict `info-network.ts:56-64`; only discoverable in the Info source table `info-desk.tsx:1670-1790` |
| Cost shown before asking | partial | partial | no | Owner hours are in the source table; the `get_advice` form has a free-text source field and no cost `action-fields.ts:740-747` |
| Owner-hours accounting | partial | partial | no | Owner's day ring and limit `people-desk.tsx:708-780`; 16-hour gate `info-advice.ts:499-510`; the ask dialog does not show either |
| One-day wait visible | partial | partial | no | Pending read due day `info-desk.tsx:1985-2005`; projection `observe.ts:4227-4240`; no "answer tomorrow" on the card |
| Reliability band in words | yes | partial | no | `reliabilityBand` words and dots `info-desk.tsx:598-620`; rumour bands `info-network.ts:175-196`; advice confidence label `observe-alerts.ts:3344-3370` |
| Note reader with fact/opinion split | no | no | no | Advice reads render as cards with value ± band `info-desk.tsx:1830-1980`; no conversational note or source split |
| Compare tray across sources | no | no | no | Source table only; no same-question comparison and no per-question request |
| Advice journal with outcomes | partial | partial | no | `outcomeToDate` on reads `observe.ts:4190-4225`; forecast-skill audit `info-desk.tsx:2050-2100`; no per-source verdict over time |
| Duplicate read never charges twice | partial | partial | partial | Dedupe key `info-advice.ts:485-495`; `DUPLICATE_ADVICE_REQUEST` message not surfaced in a card |
| No owner-hours left recovery | no | no | no | `NO_OPERATOR` error with worked/requested/limit hours `info-advice.ts:499-510`; `language.ts:163` explains it, but no "queue for tomorrow" |
| Empty state explaining the wait | no | no | no | No neighbour-specific empty state |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- No neighbour or advisor card. The neighbour appears as a counterparty record (`neighbours-desk.tsx:237+`) and as a row in the Info source table (`info-desk.tsx:1670-1790`), never as a warm coffee card with a cost line and a reliability word.
- The ask control does not state the deal. `get_advice` exposes `topic`, a free-text `source` ("Advisor source id"), and `signalRef` (`action-fields.ts:740-747`), so the player must know the internal id `neighbour_coffee` and never sees `0.25 owner-hours · answer tomorrow` before asking.
- No ask receipt. The tool returns `ownerHours`, `costCents`, `dueAt` and `signalRef` (`info-advice.ts:730-800`), but the dialog receipt is the generic settlement ticket (`action-dialog.tsx:983-1074`) with no question, answer day or where it will appear.
- No kitchen-table note. The read card shows a value and an error band (`info-desk.tsx:1830-1980`) but not a friendly paragraph with a fact/opinion footer.
- No compare tray. Nothing shows the same question answered by neighbour, bulletin and analyst side by side; the source table is a static catalog.
- No journal verdict per source. Outcomes exist per topic (`observe.ts:4190-4225`) but no surface says "the neighbour was right about price and wrong about weather".
- The reliability word is not attached to the advice read itself; the read shows a confidence label (high/medium/low) from accuracy (`observe.ts:4218-4222`), which is a different vocabulary from the town board's "hit or miss".
- No owner-hours pre-check in the ask form: the gate is server-side (`info-advice.ts:499-510`), so a spent day is discovered after submission.
- The neighbour's no-conflict status is not stated anywhere the player would look for it (the source table has no conflict column; it only flags `sellsRecommendation` when true, `info-desk.tsx:1885`).

## Proposed UX

- **Neighbour card** in the Info desk and on the Today card when he drops by: name, a coffee-cup glyph, "free in cash", `0.25 owner-hours`, `answer tomorrow`, and a reliability meter labelled `hit or miss` in words.
- **Ask control:** topic is a picker of questions the neighbour can answer; the ask button itself reads `Ask - free in cash - 0.25 owner-hours - answer tomorrow`. When the owner has no hours left it is disabled with `no owner-hours left today` written beside it and a `Queue for tomorrow` alternative.
- **Ask receipt:** question, owner hours spent, the day the answer arrives, and where it will appear, with `Done`.
- **Kitchen-table note:** short paragraphs in a friendly voice, a confidence hint, and a footer that splits fact from opinion (`He says the elevator is paying well - check the board`), with `check the board` linking to the real price.
- **Compare tray:** the same topic answered by neighbour, bulletin and analyst, each with cost, wait and reliability; contradictions called out plainly.
- **Advice journal:** one row per read - topic, source, advice, decision, outcome - with a check or a shrug glyph, never a buzzer.
- Primary flow: question → card → ask (receipt) → note tomorrow → compare → act, ignore or wait → journal.

## Data and server needs

- Prefill `source` from a picker of published sources instead of free text; the source list already reaches the Info desk (`observe.ts:4165-4180`) and each row has `ownerHours`, `lagDays`, `accuracy`, `bias` and `sellsRecommendation`.
- Surface `ownerHours`, `costCents`, `dueAt`, `signalRef` and `confidence` from `get_advice` results (`info-advice.ts:730-800`).
- Project pending reads with topic and owner hours (today only id, source, due day and cost, `observe.ts:4227-4240`).
- Expose owner hours remaining today to the ask form (the People desk already reads the ring, `people-desk.tsx:708-780`).
- Keep advice outcomes joined by topic for the journal (`observe.ts:4190-4225`) and label which topics resolve and which never will.
- No neighbour visit event exists in the context; a diegetic visit would need an engine event.
- Map `NO_OPERATOR`, `DUPLICATE_ADVICE_REQUEST` and `INSUFFICIENT_FUNDS` to copy with a next action.

## Accessibility

- The note supports a plain-text mode and screen readers; the fact/opinion split is text, not colour.
- The reliability meter is described in words ("hit or miss"), matching its visible label.
- The compare tray reads each source in a stable order with cost and confidence.
- Owner-hours use the same format everywhere (`0.25 owner-hours`).
- Focus starts on the topic picker; the note is a readable article with headings; Escape closes the compare tray and returns focus to the card.
- At 360 px the tray, note and compare tray stack in one column with 44 px Ask and Compare targets and no horizontal overflow.
- Axe-clean with the note open.

## Player mental model and learnability

- **Prerequisites:** the student knows a day has owner-hours, that advice arrives later, and where the advice inbox lives.
- **Likely misconception:** free advice costs nothing. The card states `free in cash · 0.25 owner-hours · answer tomorrow` before the ask.
- **First success:** ask one question on day one, read the note tomorrow, and compare it with the bulletin in the compare tray.
- **Teaching order:** who the neighbour is, cash-versus-time cost, the one-day wait, the reliability hint, the compare tray, the journal.
- **Safe practice:** the first question is low-stakes, and ignoring the note costs nothing beyond the morning already spent.

## Usability risks

- **Asking with no owner-hours left** - prevention: the cost is shown and the ask disables when the crew is spent; recovery: `Queue for tomorrow` with the answer day shown.
- **Treating a rumour as fact** - prevention: the note footer splits fact from opinion; recovery: the compare tray opens the same question across sources.
- **Judging the source from one note** - prevention: the meter says `hit or miss`; recovery: the journal shows outcomes over three reads.
- **A conversational aside read as a settled number** - prevention: any figure in the note says where it came from; recovery: `check the board` links to the real price.
- **Duplicate ask** - prevention: the existing pending read is shown in the form; recovery: no second charge and the pending read opens.

## Emotional experience and pacing

- **Before:** warm, low-stakes curiosity - the kitchen-table visit.
- **During:** a short, human read; the student should smile but stay sceptical.
- **After:** amusement plus a check - "was he right?" - answered by the journal.
- **Peak and ending:** the surprise visit is the peak; the journal verdict after the season is the ending. Remove any feeling that asking was stupid.

## Juice and feedback moments

- **Neighbour drops by** (level 2): his card slides into the tray with a coffee-cup glyph; reduced motion: the card fades in place; sound: opt-in mug clink.
- **Note delivered** (level 1): the inbox line shows the topic and a confidence hint; reduced motion: same; sound: none.
- **Journal verdict** (level 2): right and wrong notes get a check or a shrug glyph, never a buzzer; reduced motion: the text label; sound: none.

## Open questions

- Does 0.25 owner-hours feel like a real morning cost, or too cheap to matter?
- Should the neighbour ever be right about something the paid sources miss, so students weigh sources instead of ranking them?
- Is a friendly voice enough to keep a wrong note from feeling like wasted time?

## Acceptance criteria

- [ ] A student can see that coffee advice is free in cash but costs owner-hours and a day.
- [ ] The advice is clearly informal and carries a reliability hint in words.
- [ ] The compare tray lets the student weigh it against other sources.
- [ ] The journal records the outcome and shows which sources were right.
- [ ] A wrong note is treated as a learning moment, not a bug.
- [ ] Duplicate reads never charge twice.
- [ ] The cost line `free in cash - 0.25 owner-hours - answer tomorrow` is visible before the ask, not after.
- [ ] The note separates fact from opinion.
- [ ] Asking ends in an in-dialog confirmation with the answer day, not a silent queue.
- [ ] No raw tool name, note id or JSON appears on the tray or the note.
- [ ] A 360 px render of the note has no horizontal overflow, and axe reports no serious or critical violations.
- [ ] A test would fail if a second ask on the same day charged owner-hours twice.

## Core dependencies (out of scope)

- The seeded noisy advice generation and its accuracy/bias draw.
- Owner-hours accounting and the one-day lag delivery.
- The advice journal's outcome correlation.
- Reliability-band data for the source.
