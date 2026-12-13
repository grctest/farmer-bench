# Rumour-reliability farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/02-rumour-reliability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. Rumours, reliability bands, event offers and knowledge flags exist in the engine, but the dashboard never shows a rumour, an event or a flag, and flags currently reach only advice fidelity - there is no town board, calendar, flag shelf or field-risk link to build on.

## What the prompt asks for

- A town board where every rumour row shows its speaker, a reliability tag and its age.
- A trust signal the player can see working: a truth rate that visibly ranks the board.
- Events that convert an evening (and sometimes cash) into a visible knowledge flag.
- Flags that change a real risk rate or work-order recommendation, not just a badge.
- A clear cost/benefit line before attending an event, and a post-rumour outcome that updates the speaker's track record.
- Screens: town board, event calendar chip, knowledge-flag shelf, field risk card, plus empty and unavailable states.
- Progression from one speaker to disagreeing speakers, stacking flags, and expiring flags that fade with a date.
- Accessibility: card reading order, reliability as word+icon, truth rate as a band with sample size, keyboard navigation, focus return, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rumour row with speaker, tag, truth rate and age | no | no | no | Rumours are built (`info-network.ts:193-260`, `349-396`) and returned only in the `get_observation` payload (`observe.ts:347-354`); no frontend reads them |
| Trust signal ranks the board | no | no | no | `RUMOUR_RELIABILITY` bands exist (`info-network.ts:173-184`) but there is no board to rank |
| Event calendar with cost, time and flag kind | no | no | no | `FARM_EVENT_OFFERS` (`info-network.ts:595-630`) is exposed only through `get_information` and `attend_event` (`info-events.ts:27-80`) |
| Knowledge-flag shelf with effect and duration | no | no | no | Flags live in `infoNetwork.knowledgeFlags` (`state/types.ts:238-240`); the desk projection omits them (`observe.ts:3432-3525`) |
| Flag changes a risk line or work order | no | no | no | `adjustedRiskRate` is consumed only by advice fidelity (`info-network.ts:661-672`, `info-advice.ts:559-567`) |
| Post-rumour outcome updates track record | no | no | no | `RumourItem` is a one-shot observation with `stateChange: false` (`info-network.ts:193-219`); no persisted outcome exists |
| Empty / unavailable states | no | no | no | No rumour surface exists to hold them |
| Raw data available to the operator | no | no | partial | The journal inbox prints informational tool results as raw text (`journal-panel.tsx:281-359`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- Rumours are computed and thrown away: `seededBriefingRumours` runs inside `get_observation` (`observe.ts:347-354`) and nothing projects them into `TurnContext`, so no component can render a speaker, tag or age.
- The `information` desk projection (`observe.ts:3432-3525`) carries subscriptions and advice reads but not `knowledgeFlags` or rumour items, even though `informationNetworkSnapshot` already shapes both (`info-economy.ts:144-186`).
- No event calendar: `FARM_EVENT_OFFERS` reaches the client only through `get_information` output (`info-economy.ts:138`) and `attend_event`; `attend_event` matches neither `INFO_TOOL` (`info-desk.tsx:23-24`) nor any `action-catalog.ts` definition, so it hides in More Tools.
- No flag shelf: knowledge flags never reach the frontend, and their only live consumer is the `get_advice` fidelity chain (`info-network.ts:661-672`, `info-advice.ts:559-567`).
- No rumour track record: rumours are stateless briefing items, so "this speaker has been wrong twice" cannot be shown honestly without a persisted confirmed/contradicted outcome.
- The Alerts tab flattens alert objects to a single `summaryOf` line (`journal-panel.tsx:363-379`), so even published fields inside an alert are lost.
- No glossary terms for rumour, reliability, knowledge flag or event (`glossary.ts:19-423`).

## Proposed UX

- **Town board card** at the top of the Info desk (one card, not a new desk): day header, then one rumour row per tag with a speaker crest, a tag word ("usually right", "guessy") derived from the published band, the band with a sample note, an age chip ("heard today · about 2 days old"), the claim sentence and one secondary action ("Ask around", "Ignore").
- **Event calendar strip** under the board: tonight's offers as compact chips with phase, owner hours, fee and the kind of knowledge they grant ("pest scouting", "labour law"), plus a "what you already know" line; attending opens the normal dialog with a preview of the flag kind, never a guarantee of a specific flag.
- **Knowledge-flag shelf**: one chip per flag with its source event and effect in plain words ("grain rescue training: -25% grain risk"); flags are permanent today, so the chip says "no expiry date" honestly instead of inventing one.
- **Field risk card**: a "because you know..." note beside the risk band naming the flag, with a link to the affected work order.
- **Progressive disclosure:** three rumours and three event chips by default, "Show all" expands; the shelf collapses to a count when empty.
- **Empty state:** "The town is quiet today. Check the event calendar, or read the board tomorrow morning." **Unavailable state:** "This speaker has no track record yet. Their tag will appear after two confirmed rumours."
- **Primary flow:** board card → read claim/tag/age → open an event chip → preview hours and fee → attend → flag lands on the shelf → field risk note updates → next morning the board reflects the outcome.

## Data and server needs

- Project `rumours[]` into the session context: tag, sourceTag, reliability, calibratedReliability, observedDay, claimDay, stale and claim are already in `RumourItem` (`info-network.ts:193-219`); no new simulation is required.
- Project `knowledgeFlags[]` with a source event id and the published reduction, plus `eventOffers[]` with eventId, phase, ownerHours, feeCents, flagId and an already-attended flag.
- The per-field risk line needs an engine projection of the flag-adjusted rate; today flags only scale advice fidelity (`info-network.ts:661-672`), so the UI cannot compute it without inventing a number.
- No new Elysia route is needed if the `information` desk projection grows; otherwise a read-only `GET /sessions/:id/town` mirrors the same shape.

## Accessibility

- Cards read as "speaker, claim, tag, truth rate, age" through `aria-label`; the reliability tag is a word plus an icon, never colour alone.
- Truth rate is a band with its sample size ("right 4 of 5"), never a bare percentage; confirmed and contradicted use plain labels.
- The board is keyboard navigable, and closing a rumour returns focus to its place in the list.
- Reduced motion: flag chips appear without a bounce; sound for a confirmed rumour is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows people can be wrong and that a track record is evidence, not truth.
- **Likely misconception:** "A rumour repeated by three people is more true." The board groups repeats under one speaker and the tag counts independent hits.
- **First success:** attending one event and seeing a flag change a field risk line.
- **Teaching order:** what a rumour is → who said it → how reliable they have been → what an event teaches → how a flag changes a decision.
- **Safe practice:** Practice mode with a fixed town cast; attending and closing rumours costs nothing there.

## Usability risks

- **A truth rate is read as certainty** - prevention: the chip shows the band and the sample size; recovery: the speaker card lists the actual hits and misses.
- **A flag is assumed permanent** - prevention: every flag chip shows its expiry or "no expiry"; recovery: the shelf keeps expired flags greyed with their date.
- **A repeated rumour feels more credible** - prevention: the card groups repeats under one speaker instead of inflating the count; recovery: the compare view shows independent sources.
- **Trust risk: the tag looks like an engine truth value** - prevention: the card labels it "based on past rumours" and never shows a hidden pressure number; recovery: the player can read the underlying hits and misses.

## Emotional experience and pacing

- **Before:** the cosy curiosity of a small town.
- **During:** social judgment - who to trust, which evening to spend.
- **After:** the quiet satisfaction of knowing something that changes tomorrow's work.
- **Peak and ending:** the peak is a rumour that turns out true and a flag that saves a field; the ending is a town board that feels like a network the player has learned to read, not a slot machine.

## Juice and feedback moments

- **Flag earned** (level 2): the chip snaps onto the shelf with its source event; reduced motion: chip fades in; sound: a short brass note, opt-in.
- **Rumour confirmed** (level 2): the card stamps "confirmed" and the speaker's tag ticks up; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Town milestone** (level 3): after five confirmed rumours the board gains a small almanac ribbon; reduced motion: static ribbon; sound: a brief fair bell, opt-in.

## Open questions

- How many rumours per day keep the board interesting without turning it into a checklist?
- Should truth rate be a percentage, a band or a simple hit count for students?
- Do knowledge flags need to expire, or does a permanent flag teach the wrong lesson about evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every rumour row shows its speaker, reliability tag and age.
- [ ] Attending an event grants a flag visible on the shelf that changes a risk or work-order recommendation.
- [ ] A rumour's outcome (confirmed or contradicted) updates the speaker's track record.
- [ ] No screen shows a hidden wildlife or pest draw behind a rumour.

## Core dependencies (out of scope)

- Seeded rumour generation, reliability tags and truth rates are engine-owned (`info-network.ts:149-396`); the UI displays the published tag and never invents a rate.
- Confirmed/contradicted rumour outcomes do not exist in the engine yet (`RumourItem.stateChange` is always false); a speaker track record needs a persisted outcome record first.
- Knowledge-flag effects on risk rates are engine-owned; today flags only scale advice fidelity (`info-network.ts:661-672`), so a flag-driven risk line or work-order recommendation needs engine wiring.
- Event content and flags come from `FARM_EVENT_OFFERS` (`info-network.ts:595-630`); the UI does not author them.
