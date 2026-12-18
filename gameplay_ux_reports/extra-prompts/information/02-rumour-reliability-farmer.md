# Rumour-reliability farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/02-rumour-reliability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Guided Farm town board is a real, honest surface: each rumour row names its speaker, topic tag, age, stale state and a reliability word with dots, says the band is not a measured hit rate, offers a follow-up inspect action, and the event cards check phase and cash before the Attend button. But the trust signal is a static per-topic prior with no outcomes or sample size, every seeded rumour comes from the same speaker, no rumour can be closed as confirmed or contradicted, and a knowledge flag cannot change a field risk or a work order. Attendance also has no deal preview and no meaningful receipt, so the fantasy of reading the town and turning what you learn into a changed decision is not yet playable.

## What the prompt asks for

- Every rumour row shows its speaker, reliability tag, age and truth rate.
- The trust signal is readable and visibly drives how the board ranks rumours; speakers can be compared on past hits and misses.
- Attending an event grants a knowledge flag the player can see and then use.
- A flag changes a risk rate or a work-order recommendation, not just a badge.
- Events cost an evening and sometimes cash, with the trade-off clear before the player commits and a receipt afterwards.
- Confirmed or contradicted rumours update the speaker's track record so the player learns to discount.
- A field risk card that says "because you know..." and names the flag.
- Honest empty and unavailable states, a band with sample size instead of a bare percentage, and an accessible board (keyboard path, 44 px targets, 360 px, axe-clean).
- Progression from one speaker and one rumour, through disagreeing speakers and stacked flags, to expired flags fading with a date.
- Practice mode where attending and closing rumours costs nothing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rumour row with speaker, tag and age | yes | partial | partial | `info-desk.tsx:782-865`; the briefing rows ride `get_observation` (`observe.ts:351-357`); no board in `AIScreen.tsx` |
| Reliability as word plus dots plus number | yes | no | no | `info-desk.tsx:598-608`, `803-815` |
| Ranking driven by the trust signal | partial | no | no | `info-desk.tsx:731-737` sorts by the published band and says so at `772-774` |
| Measured truth rate with sample size | no | no | no | `info-network.ts:736-755` publishes `trackRecord: 'not-recorded'`; no sample size anywhere |
| Confirm or contradict a rumour | no | no | no | No rumour-outcome tool in the registry; the only event tool is `attend_event` (`info-events.ts:27`) |
| Event calendar with phase, hours and fee | yes | partial | partial | `info-desk.tsx:911-1023`; catalogue in `info-economy.ts:133-141` |
| Attend preview and receipt | partial | partial | no | Card shows phase/hours/fee (`info-desk.tsx:950-984`); no deal block (`action-summary.ts:445-485`); receipt drops the payload (`manager.ts:337-351`) |
| Knowledge-flag shelf with source and effect | yes | partial | partial | `info-desk.tsx:1025-1070`; flags as ids in `get_info_network` (`info-economy.ts:144-182`) |
| Flag changes a risk rate or work order | no | no | no | `info-desk.tsx:1100-1104`; `glossary.ts:939-944`; only advice fidelity consumes flags (`info-advice.ts:557-568`) |
| Field risk card naming the flag | partial | no | no | `info-desk.tsx:1072-1105` shows chips, then says no flag changes them |
| Compare speakers by hits and misses | no | no | no | Only the grouped list at `info-desk.tsx:877-909` |
| Flag expiry shown with a date | no | no | no | `info-desk.tsx:1054-1056` hard-codes "no expiry date"; `info-network.ts:665-671` carries `expiresAt: null` |
| Empty and unavailable states | yes | no | no | `info-desk.tsx:776-780`, `804-805`, `841-849` |
| Event picker over id | partial | partial | no | Card prefills `eventId` (`info-desk.tsx:926-1007`); no `eventId` option in `entity-options.ts` or `dynamicOptions` (`action-catalog.ts:1979-2068`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

Resolved since the last run: none fully. Two things improved without closing a finding - the rumour row now carries a per-topic follow-up action (`RUMOUR_INSPECT` at `info-desk.tsx:610-627`, rendered at `850-860`), and the rumour list is capped at three with a "Show all" toggle (`info-desk.tsx:722`, `867-875`). Every larger finding from the previous report still reproduces below.

- **[High] The trust signal is a static topic prior, not a track record.** `RUMOUR_RELIABILITY` is a hand-set table per tag (`info-network.ts:169-178`), `townBoardRumours` hard-sets `reliabilityBasis: 'published-tag-band'` and `trackRecord: 'not-recorded'` (`info-network.ts:779-780`), and the board prints "hit rate not published" on every row (`info-desk.tsx:841-849`). The old name `rumourTruthRate` survives only as a deprecated alias of `clampRumourDraw` because it implied a measured rate (`info-network.ts:145-157`). The prompt's "truth rate is readable" and "see the tag's track record" have no data behind them.
- **[High] No rumour can be confirmed or contradicted.** The registry has no `close_rumour`/`review_rumour` tool; the only event tool is `attend_event` (`info-events.ts:23-119`), and `trackRecord` has exactly one value. The board footnote admits "A rumour with no recorded outcome stays open, never a hit." (`info-desk.tsx:1067-1069`). Core loop step 6 and the "learn to discount" goal are blocked.
- **[High] The board is always one speaker.** `seededBriefingRumours` calls `rumourItem` without a `sourceTag` (`info-network.ts:370-375`), so the default `neighbour_coffee` is used for all seven tags (`info-network.ts:232-259`). The Speakers section can therefore only print the one-voice note (`info-desk.tsx:883-888`). The mid-game progression "multiple speakers disagree" is unreachable and compare-speakers has nothing to compare. The unit test only exercises multiple speakers with a hand-made fixture (`info-desk.test.ts:116-174`).
- **[High] A knowledge flag cannot change a field risk band or a work order.** `adjustedRiskRate` is consumed only in advice fidelity (`info-network.ts:644-656`; `info-advice.ts:557-568`). The field risk card states "No knowledge flag changes these bands today ... A flag-adjusted field risk is not published." (`info-desk.tsx:1100-1104`) and the glossary repeats it (`glossary.ts:939-944`). The work-orders desk has no flag concept at all. This is the prompt's "make flags matter" goal.
- **[High] Attendance has no deal preview and an empty receipt.** `actionSummaryLines` has no `attend_event` case (`action-summary.ts:445-485`, cases at `467-482`), so "The deal" section is omitted. `attend_event` is in the `observe` domain, which is not in `DRY_RUN_DOMAINS` (`registry.ts:235-247`), so the dialog says "This tool does not accept a dry run ... Confirming will act on the farm." (`action-dialog.tsx:516-521`). After the call, the tool returns only an `attendance` object and a `knowledgeFlags` array (`info-events.ts:105-115`); `primitiveDetails` keeps only primitive top-level fields (`manager.ts:337-351`, used at `1016-1029`), so the receipt has no fee, no hours and no flag line. The settlement-line filter also drops them (`settlement-preview.ts:37-50`, `63-64`, `143-164`).
- **[High] Every board control is a 28 px target.** The shared `size="sm"` button is `h-7` (`button.tsx:25`), used for the order toggles (`info-desk.tsx:756-771`), the inspect action (`851-859`) and every Attend button (`986-1010`). UI2 wants 44 px targets; this fails on touch before axe is even considered.
- **[Medium] The percentage can be read as a measured hit rate.** The chip shows `Math.round(reliability * 100)% published band` (`info-desk.tsx:806-815`) with no sample size and no "right 4 of 5"; the band is per topic, not per speaker. The disclaimers at `750-753` and `772-774` are the only correction.
- **[Medium] A flag chip is inert.** The shelf renders a plain `li` per flag (`info-desk.tsx:1033-1064`): no inspection action, no "where it applies" beyond one sentence, no field picker, and no "because you know..." note on any field. `appliesTo` is a single union member, `'advice-fidelity'` (`info-network.ts:665-669`).
- **[Medium] Expiry is hard-coded rather than read.** The shelf always prints "no expiry date" (`info-desk.tsx:1054-1056`) although the readout carries `expiresAt` (`info-network.ts:665-671`, currently `null`). When the engine dates a flag the shelf will silently lie, and there is no greyed expired state.
- **[Medium] The flag's real effect is never attributed.** The shelf says a flag tightens the advice error band (`info-desk.tsx:1058-1062`), but an advice read shows its value and band (`1871-1878`) without any "because you know..." line, and the confidence label comes from source accuracy/bias, not the flag (`protocol` comment at `observe.ts:2944-2949`). The player cannot connect the two surfaces.
- **[Medium] The Attend form is a free-text id outside the card.** Only the card's Attend button prefills `eventId` (`info-desk.tsx:926-1007`); from the tool browser the field is typed, because neither `entity-options.ts` nor `dynamicOptions` (`action-catalog.ts:1979-2068`) offers event choices. The review line then reads "Event id: grain_rescue_training" (`action-catalog.ts:2784-2811`).
- **[Medium] The event list has no evening grouping and no default.** Events from all phases are mixed in catalogue order (`info-network.ts:578-615`; `info-desk.tsx:919-1015`), so the first card can be an afternoon event while the session is in the morning. There is no "tonight's first affordable event" selection and no "next slot" action when one is blocked.
- **[Medium] A new rumour is not noticeable.** The board has no badge or count; it exists only inside the Info tab of the office dialog (`office-dialog.tsx:169-173`), above that desk's own tabs (`info-desk.tsx:1214-1231`). There is no inbox item or day-planner chip for it.
- **[Medium] The board crowds all five Info-desk tabs.** `TownBoard` is rendered before `Tabs` (`info-desk.tsx:1216-1230`), so the rumour list, event calendar, shelf and field risk stay expanded over Notebook, Sources & plans, Skill & value and Desk settings. Only the rumour rows themselves have progressive disclosure (`722`, `867-875`).
- **[Medium] Ids are used as names on player surfaces.** Field risk rows are headed by `row.fieldId` in `font-mono` (`info-desk.tsx:1085`); event and flag "names" are `titleCase(eventId)`/`titleCase(flagId)` (`948`, `979-983`, `1040`); the advice inbox prints the raw `sourceId` in mono (`1835-1837`). No display-name field exists for events, flags or fields.
- **[Medium] The attend tool's description overclaims its effect.** It says the flag "reduces the relevant risk rate" (`info-events.ts:31-32`), while the field risk card and glossary say flags only tighten advice error bands (`info-desk.tsx:1100-1104`; `glossary.ts:939-944`). A player can spend an evening expecting a field-risk drop.
- **[Medium] The honesty copy is set at 10 px.** "The order is the published band, not a measured hit rate." (`info-desk.tsx:772-774`), the event note (`1017-1022`), the shelf note (`1067-1069`) and the field note (`1100-1104`) are all `text-[10px]`; UI2 asks for 12 px minimum in play.
- **[Medium] Practice mode changes nothing in the information desk.** A practice session is flagged (`PlayScreen.tsx:147`, `435`) and badged "Practice, unranked" (`501-507`), but `attend_event` still spends owner hours and cash, and there is no closing action to make free. The prompt's "costs nothing there" is not implemented.
- **[Low] The rumour row's accessible name is thinner than the row.** `aria-label` reads "speaker, tag rumour, band word, age" (`info-desk.tsx:797`) and omits the claim and the truth-rate state.
- **[Low] The claim sentence prints the raw subject id.** "Word is {subjectId} may go ..." is lower-case and untranslated (`info-desk.tsx:836`); for a non-crop subject it reads like a code.
- **[Low] Field risk silently stops at four chips.** `fieldRisk(field).slice(0, 4)` (`info-desk.tsx:698`) can drop a fifth risk (for example the water gate) with no "more" hint.
- **[Low] Attendance failure copy does not fit the event.** `WRONG_PHASE` has no entry, so it falls back to "Wrong phase." (`language.ts:1064-1078`) without the next slot; only `PHASE_NOT_ALLOWED` gets the phase-lock line (`outcome-banner.tsx:518-520`). `NO_OPERATOR` says "Hire or free up a hand" (`language.ts:810`) although the evening is the owner's own time and nothing was paid.
- **[Low] There is no juice on the moments the prompt singles out.** The info desk never calls `juiceLevel` or `playSfx` (`juice.ts:7-33`): a flag simply appears in the list, no "confirmed" stamp exists and there is no milestone ribbon.

## Proposed UX

- **Board entry:** keep the Town board inside the Info tab only, with a headline row "4 rumours · 1 speaker · 2 events this phase" and a badge on the Info tab when the day's rumours are unread. Collapse the board to the headline plus three slips by default; the event calendar, shelf and field risk get their own disclosure rows.
- **Rumour slip:** speaker name, topic badge, band as `often right ●●○` plus "no sample size yet" (never a bare percentage), heard day, "claim about 2 days old", a stale badge in words, the claim with a display subject name, and one line "track record: no outcome recorded yet". Keep the inspect action, but label it with the player verb ("Check the market") and open a player-facing read, not a tool form.
- **Speakers:** replace the always-one-voice paragraph with a per-topic table (topic, band, hits/misses as "not recorded") and, once multiple speakers exist, a compare row per topic. Show the band legend from `RUMOUR_RELIABILITY` so "usually right" has a meaning.
- **Event calendar:** group cards by phase, default to the first affordable event in the current phase, keep blocked cards with "next one: tomorrow morning" or the cash shortfall, and give the Attend form an event picker instead of a text id.
- **Attend dialog:** add a deal block above Review - "Phase: evening · Owner hours: 2 · Fee: $40.00 · Cash after: $960.00 · Flag expected: Resistance management (advice reads only, never a field risk)" - and a receipt that itemizes fee, hours and the flag granted or "no new knowledge", with a "Read the board" action back to the slip.
- **Knowledge-flag shelf:** each chip becomes a button opening a short flag note: what it changes (advice error band), where (advice reads), what it does not change (field risk, work orders), source event and expiry ("no expiry modelled" or a date). Show a greyed expired chip with its date when `expiresAt` is set.
- **Field risk card:** use a field label rather than a mono id, show "and N more" when capped, and add a per-field line "because you know X: fox risk -10%" only when the engine publishes such an effect; otherwise keep one short "flags do not change these bands" line instead of the current paragraph.
- **Primary flow:** open Info → read a slip → check the topic → pick tonight's event → Review the deal → Attend → see the flag on the shelf → open its note → see which advice read it tightened.

## Data and server needs

- Persist a rumour record (speaker, tag, claim, heard day, outcome) and publish a `close_rumour` (or `review_rumour`) tool with an outcome enum (confirmed / contradicted / still open) and an optional note. Today `trackRecord` is a single literal (`info-network.ts:780`).
- Publish per-speaker (or per-tag) hits, misses and sample size, and either a measured truth rate or a band explicitly labelled with its basis. The band table is static (`info-network.ts:169-178`).
- Vary the speaker in `seededBriefingRumours` (`info-network.ts:346-375`) and keep a rumour stable long enough to be reviewed; rows are regenerated per day and keyed by day (`info-network.ts:761-787`).
- Publish flag effects on field risk or work-order recommendations, or keep the explicit not-published state; project `expiresAt` instead of the `null` literal (`info-network.ts:665-671`).
- Flatten the attendance payload into primitive receipt fields (`feeCents`, `ownerHoursCost`, `flagId`) or carry it typed through `ToolEnvelopeSummary`; the current `primitiveDetails` drops it (`manager.ts:337-351`).
- Publish display names for events, flags, fields and speakers; today every label is a title-cased id (`info-desk.tsx:948`, `1040`, `1085`).
- Put remaining owner hours in the session context (or the info slice) so the card can block on hours, not just phase and cash; `MAX_OWNER_WORK_HOURS_PER_DAY` is 16 (`info-common.ts:15`).
- Add event options to `buildEntityOptions` (`entity-options.ts:171-175`) or a dedicated `eventId` picker in `dynamicOptions` (`action-catalog.ts:1979-2068`).
- The board itself needs no new Elysia route: it rides `desks.information` (`observation.ts:3782-3796`).

## Accessibility

- Met: reliability is a word plus dots with the dots `aria-hidden` (`info-desk.tsx:808-810`), badges carry text, the rumour list is a semantic `ul`, and the empty and unavailable states are plain sentences.
- Not met: all `size="sm"` buttons are 28 px (`button.tsx:25`; `info-desk.tsx:756-771`, `851-859`, `986-1010`), and the honesty notes are 10 px (`772-774`, `1017-1022`, `1067-1069`, `1100-1104`).
- Partial: the rumour row has an `aria-label` but the row is not a control and there is no rumour detail to open or close, so the prompt's "closing a card returns focus to its row" path does not exist; the only keyboard stops are the order, inspect and Attend buttons.
- The Attend action opens the generic dialog, which has Escape, a review stage and focus handling; its summary reads "Event id: ..." rather than an event name (`action-catalog.ts:2784-2811`).
- Unverified static: 360 px overflow, axe results and screen-reader announcement of the `li` aria-label cannot be checked without a run.

## Player mental model and learnability

- **Prerequisites:** the student knows people can be wrong and that a track record is evidence, not truth.
- **Likely misconception:** "A rumour repeated by three people is more true." The board does handle this well when it has one speaker: it says the whole board is one voice and independent agreement cannot be shown (`info-desk.tsx:883-888`), and the band disclaimer says it is based on the kind of tip (`750-753`).
- **First success:** attending one event and seeing its flag appear on the shelf. The prompt's stronger first success, a flag changing a field risk line, cannot happen.
- **Teaching order:** what a rumour is → who said it → how reliable the topic has been → what an event teaches → how a flag changes a decision. The first four are present; the fifth stops at "it changes advice reads only".
- **Safe practice:** Practice mode exists as a session flag (`PlayScreen.tsx:147`, `435`) but does not waive event costs or provide a fixed town cast, so it does not yet work as the prompt's safe sandbox.

## Usability risks

- **A band is read as a measured hit rate** - prevention: "no sample size yet" next to the word and dots, and "based on the topic, not this speaker"; recovery: the speaker row lists hits and misses once the engine records them.
- **A flag is assumed permanent and protective** - prevention: every chip says "advice reads only · no field risk · no expiry modelled"; recovery: the field risk card and work orders show no flag effect, honestly.
- **Attendance is assumed to lower a field risk** - prevention: fix the `attend_event` description and name the flag's real scope in the deal block; recovery: the receipt says what changed ("advice error band tightened"), not a vague done.
- **The player cannot tell which event to attend** - prevention: group by phase, default to the first affordable one, keep blocked cards with the next slot or shortfall (`info-desk.tsx:929-940` already computes the reason); recovery: a "next slot" button.
- **Trust risk: the tag looks like an engine truth value** - prevention: "published band, not a measured hit rate" in the chip itself and never a hidden draw; recovery: hits and misses, which do not exist yet.

## Emotional experience and pacing

- **Before:** cosy curiosity about what the town is saying; today the first sight is a dense, always-open board with four subsections and several 10 px disclaimers, which reads more like a ledger than a town.
- **During:** social judgement - who to trust, which evening to spend. The Attend dialog is the weak point: no deal, no preview, and an "Event id" line.
- **After:** the flag appears, but the field risk section immediately says it changes nothing; the wind goes out of the moment.
- **Peak and ending:** the peak should be a rumour that turns out true and a flag that saves a field; today there is no outcome and no field effect, and the ending is a receipt that does not even name the flag. The feeling to remove is the dead end after spending an evening.

## Juice and feedback moments

- **Flag earned** (level 2): the chip snaps onto the shelf with its source event; reduced motion: it fades in; sound: a short brass note, opt-in. Not implemented - the shelf is a plain list (`info-desk.tsx:1033-1064`) and the desk never calls `juiceLevel`/`playSfx` (`juice.ts:7-33`).
- **Rumour confirmed** (level 2): the slip stamps "confirmed" and the speaker's tag ticks up; reduced motion: static stamp; sound: a soft stamp, opt-in. Blocked by the missing outcome record.
- **Town milestone** (level 3): after five confirmed rumours the board gains a small almanac ribbon; reduced motion: static ribbon; sound: a brief fair bell, opt-in. No confirmed-rumour count exists to trigger it.

## Open questions

- With one speaker and per-topic bands, is "compare speakers" the right mental model, or should the board compare topics until the engine seeds a real town cast?
- Should the exact flag stay visible before attendance, as it is today (`info-desk.tsx:977-984`), or should the board withhold it to preserve the prompt's "never a guarantee"? The engine's grant is deterministic, so hiding it would be theatre unless the engine changes.
- What is the smallest outcome record (a per-tag confirmed/contradicted counter?) that makes the trust loop teachable without turning the town board into a scoreboard?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - unmet: the board is plain words, but the Attend review shows "Event id: ..." (`action-catalog.ts:2784-2811`) and the receipt prints a raw code (`outcome-banner.tsx:611-615`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - unmet: review/confirm exists, but `attend_event` has no dry run (`registry.ts:235-247`) and no deal lines (`action-summary.ts:445-485`).
- [ ] The result is visible in the journal/inbox and can be inspected - unmet: the inbox text for attendance is `attendance: {…} knowledgeFlags: [1 items]` (`manager.ts:310-335`, `337-351`); the flag shelf is the only readable result.
- [x] Every rumour row shows its speaker, reliability tag and age - met: `info-desk.tsx:799-833`.
- [ ] Attending an event grants a flag that is visible on the shelf and changes a risk or work-order recommendation - unmet: the shelf shows it, no risk or work order changes (`info-desk.tsx:1100-1104`; `info-advice.ts:557-568`).
- [ ] A rumour's outcome (confirmed or contradicted) updates the speaker's track record - unmet: no outcome tool, `trackRecord: 'not-recorded'` (`info-network.ts:780`).
- [x] No screen shows a hidden wildlife or pest draw behind a rumour - met: the readout drops the draw, confidence and truth (`info-network.ts:736-755`, `786`; asserted in `town-board-readout.test.ts:15-31`).
- [ ] No speaker, rumour, flag or event id appears on a player surface; cards read by name, claim and tag - unmet: `info-desk.tsx:836`, `948`, `1040`, `1085`, `1835-1837`.
- [ ] The event's evening and cash cost are unit-labelled and previewed before attendance, and the granted flag appears in a receipt afterwards - unmet: the card labels "2 h" and "$40.00" (`info-desk.tsx:953-964`), but there is no preview and the receipt has no cost or flag line (`manager.ts:337-351`).
- [ ] A flag's field picker offers only fields the flag affects and says why the others are greyed out - unmet: there is no field picker (`info-desk.tsx:1033-1064`).
- [x] A speaker without a track record, and a rumour without a truth rate, show honest states instead of zeros - met: `info-desk.tsx:804-805`, `841-849`, `776-780`.
- [ ] At 360 px the board and event dialog have no horizontal overflow, targets are 44 px, and axe is clean - unmet on targets (28 px, `button.tsx:25`); overflow and axe are unverified static.

## Core dependencies (out of scope)

- Seeded rumour generation, reliability tags and truth draws are engine-owned; the UI displays the published band and must never invent a rate (`info-network.ts:145-187`).
- Rumour outcome recording, speaker hit rates, sample sizes and a `close_rumour` tool are engine work that does not exist yet (`info-network.ts:736-755`).
- Multiple rumour speakers and rumour persistence across days come from the engine's seeding, not the frontend (`info-network.ts:346-375`, `761-787`).
- Knowledge-flag effects on risk rates, work orders and expiry are engine decisions; today only advice fidelity consumes a flag (`info-advice.ts:557-568`).
- Event content, event flags and any display names are engine/catalog data; the UI only projects them (`info-network.ts:520-615`).
- Remaining owner hours and practice-mode cost waivers are state/session concerns (`info-common.ts:15`; `PlayScreen.tsx:147`).
