# Rumour-reliability farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/02-rumour-reliability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Town board now shows seeded rumour rows (speaker, published band, age, stale warning, price claim, inspect links), an event calendar, a knowledge-flag shelf and an honest field-risk note, but the trust signal is only labelled - never ranked or backed by a track record - and a flag still changes nothing on the farm except advice fidelity.

## What the prompt asks for

- Weigh gossip: every rumour row names the speaker, a reliability tag and its age.
- See the trust signal work: a truth rate that is readable and visibly ranks the board, with hits and misses behind it.
- Convert listening into knowledge: attend an event (an evening, sometimes cash) and see the knowledge flag it grants.
- Make flags matter: a flag changes a field risk rate or a work-order recommendation, not just a badge.
- Spend evenings wisely: cost and time are clear before attending; a failed attendance is never silent.
- Learn to discount: a confirmed or contradicted rumour updates the speaker's track record.
- Screens: town board, day-planner event chip, farm-desk flag shelf, field risk card, empty and unavailable states.
- Progression: one speaker -> disagreeing speakers -> stacking flags -> expiring flags that fade with a date.
- Accessibility: screen-reader row order, word+icon reliability, band with sample size, keyboard focus return, reduced motion.
- Manual and AI cockpit: a brief rumour read/attendance form and a trust-tagged call log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rumour row: speaker, band, age | yes | partial | partial | Rows render speaker, topic, band word+dots, heard day and claim age (`info-desk.tsx:544-572`); the agent receives the same raw rumours from `get_observation` (`src/farmbench/tools/registry/observe.ts:347-353`) |
| Truth rate with sample size, ranks the board | no | no | no | Only a published band is shown (`info-desk.tsx:384-394`, `556-558`); `TownBoardRumour` has no hits/misses (`info-network.ts:752-771`) and rows keep briefing order (`info-network.ts:334-342`, `349-356`) |
| Event calendar chip: cost, time, flag kind | partial | partial | partial | The calendar sits inside the Town board, not the day planner (`info-desk.tsx:619-698`); `attend_event` is a tool (`info-events.ts:23-99`) and offers reach the info slice (`observe.ts:3936-3939`) |
| Attend grants a visible flag | yes | yes | yes | Attend button (`info-desk.tsx:668-688`), shelf (`700-745`); the tool appends the flag (`info-events.ts:82-95`) |
| Flag changes a risk line or work order | no | no | no | `appliesTo: 'advice-fidelity'` (`info-network.ts:685`); sole consumer is advice fidelity (`info-advice.ts:559-567`); the UI states flags do not change field bands (`info-desk.tsx:775-779`) |
| Flag duration / expiry | partial | no | no | Shelf prints "no expiry date" (`info-desk.tsx:729-731`); `expiresAt` is always null (`info-network.ts:687`) |
| Track record from confirmed/contradicted | no | no | no | `trackRecord: 'not-recorded'` (`info-network.ts:763`, `800`); no rumour outcome is persisted |
| Compare speakers / close a rumour | no | no | no | Only inspect links exist (`info-desk.tsx:396-413`, `592-602`) |
| Empty / unavailable states | partial | no | no | Empty copy matches the prompt (`info-desk.tsx:521-525`); the unavailable copy differs and promises no future tag (`588-590`) |
| Trust-tagged AI call log | - | - | no | Flags and events ride the observation (`observe.ts:2705-2723`), but the log has no reliability annotation (`journal-panel.tsx:386-388`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- **No track record to read.** The engine sends `trackRecord: 'not-recorded'` (`info-network.ts:763`) and the UI prints a one-line note (`info-desk.tsx:588-590`); there is no hits/misses field, no speaker card and no sample size, so the prompt's "right 4 of 5" band cannot be rendered.
- **No ranking by trust.** Rows arrive in fixed briefing-tag order (`info-network.ts:334-342`, `349-356`) and the board slices the first three (`info-desk.tsx:510`) rather than ordering by band; the band never changes the board's order.
- **One speaker for every rumour.** `rumourItem` defaults `sourceTag` to `neighbour_coffee` (`info-network.ts:240`) and `seededBriefingRumours` never passes another (`373-378`), so "compare speakers", "multiple speakers disagree" and the repetition misconception have nothing to show.
- **No compare or close verbs.** `RUMOUR_INSPECT` only links topics to market/fields tools (`info-desk.tsx:396-413`, `592-602`); there is no Sources view and no confirmed/contradicted outcome to close.
- **Event calendar is not on the day planner.** It lives inside the Town board card (`info-desk.tsx:619-698`); there is no chip on the day planner and no "what you already know" line beside tonight's events.
- **Feasibility is not previewed per event.** Phase, hours and fee are shown (`info-desk.tsx:640-654`), but Attend is disabled only for `alreadyAttended` or tool unavailability (`673-675`); `WRONG_PHASE`, `NO_OPERATOR` and `INSUFFICIENT_FUNDS` are only checked on submit (`info-network.ts:560-581`).
- **`attend_event` is a specialist fallback.** It has no curated catalog entry, so it is built by the specialist branch (`action-catalog.ts:1620-1636`) and excluded from the grouped chores (`GameScreen.tsx:273-276`); its event select lists raw ids because the schema has no `enumNames` (`action-catalog.ts:1444-1471`, `info-events.ts:38-42`).
- **The flag shelf is on the Info desk, not the farm desk** (`info-desk.tsx:700-745`), and no work order or field card ever names a flag.
- **The field risk strip cannot link a flag.** It renders the ordinary `fieldRisk` chips (`info-desk.tsx:747-779`; `crop-plan.ts:201`) and says in copy that no flag changes those bands (`info-desk.tsx:775-779`).
- **Attendance has no structured receipt.** The inbox prints a text line per entry (`journal-panel.tsx:386-388`) and Alerts flatten to `summaryOf` (`463`, `468`), so there is no "Learned from the harvest fair: ..." line or flag-earned moment.
- **No glossary terms** for rumour, reliability band, knowledge flag or event (`glossary.ts:1-757`).

## Proposed UX

- **Town board (Info desk, top card).** Keep one row per rumour: speaker chip, topic badge, band as word + dots + "45% published band", heard day, claim age, stale badge, claim sentence and one inspect link (`info-desk.tsx:528-605`). Add a sort control that defaults to "most reliable first" and a caption saying the order is the published band, not a measured hit rate.
- **Speaker card.** Group rows by `sourceTag`, show every topic that speaker has claimed and each topic's band; when only one speaker exists, say so ("the whole town board is one voice today") instead of faking a comparison.
- **Event calendar strip** (day planner chip plus the board section): filter to today's phase first, then the rest; each event shows phase, owner hours, fee and the flag it grants (`info-desk.tsx:640-667`). Disable or annotate an event when the phase does not match, owner hours are short or cash is below the fee, with the reason inline rather than after submit.
- **"What you already know" line** above the events, built from the shelf ("2 flags: grain rescue, CDL renewal").
- **Knowledge-flag shelf** on the farm desk as well as the Info desk: one chip per flag with source event, "advice band -25%", "does not change field risk" and "no expiry date" (`info-desk.tsx:708-738`).
- **Field risk card:** keep the honest note (`info-desk.tsx:775-779`) and add a per-field "flags that could apply: none published" line rather than a fake adjusted band.
- **Primary flow:** read the board -> open an inspect link -> pick an event -> see hours, fee and flag -> attend -> flag appears on the shelf -> the next advice read is visibly tighter -> the board still marks the rumour open because no outcome exists.
- **Empty state:** reuse the existing copy (`info-desk.tsx:521-525`). **Unavailable state:** replace the note with "No outcome has been recorded for this speaker yet, so there is no hit rate to show." (`info-desk.tsx:588-590`).

## Data and server needs

- **Rumour outcomes:** a persisted confirmed/contradicted record per rumour and per speaker, plus hit/miss counts, before the board can rank by trust or show a sample size (`info-network.ts:752-771` currently carries neither).
- **Flag-adjusted field risk or a work-order recommendation:** `KnowledgeFlagReadout.appliesTo` is fixed to `'advice-fidelity'` (`info-network.ts:685`) and `adjustedRiskRate` is consumed only by advice fidelity (`info-advice.ts:559-567`); an engine projection is needed before any UI can show it.
- **Flag expiry:** `expiresAt` is always null (`info-network.ts:687`) and the shelf says "no expiry date" (`info-desk.tsx:729-731`); a modelled duration is required for the progression step.
- **Per-event feasibility:** expose the current phase, owner hours left and cash to the calendar, or give `attend_event` a dry run; the checks already exist in `attendEvent` (`info-network.ts:560-581`).
- **Speaker identity:** vary `sourceTag` per rumour (or add a town roster) in `seededBriefingRumours` (`info-network.ts:349-396`).
- **Typed attendance receipt:** `attend_event` returns `attendance` plus `knowledgeFlags` (`info-events.ts:92-95`); a typed journal entry would let the inbox and shelf show "Learned from ...".
- **Already projected:** rumours (`observation.ts:1369-1374`), flags (`1363-1365`) and events (`1366-1368`) reach the desk; the readouts are public (`public/engine.ts:867`, `api-manifest.json:1033`), so no new route is needed for what exists today.

## Accessibility

- Rows already carry an `aria-label` with speaker, topic, band word and age (`info-desk.tsx:542`), and reliability is a word plus dots plus a percent badge, never colour alone (`384-394`, `553-558`).
- The stale warning is a text badge (`info-desk.tsx:573-577`), so it survives grayscale.
- Keyboard: inspect and Attend are buttons inside list items (`info-desk.tsx:593-601`, `669-687`) and "Show all" is a button (`609-617`); there is no close action, so the prompt's "closing a card returns focus" criterion has no target yet.
- The board has no motion today, so reduced motion is trivially satisfied; any flag-earned or rumour-confirmed beat must ship a reduced-motion fallback and opt-in sound (`juice-theory.md:574-584`).
- The Attend select is a native control (`action-dialog.tsx:493-524`) built from the schema enum (`action-catalog.ts:1460-1471`), but its options are raw ids; give each event a human label.
- Small type is everywhere in the card (`text-xs` at `info-desk.tsx:541`, `634`; `text-[10px]` at `694`, `742`, `775`); re-check at 200% zoom.

## Player mental model and learnability

- **Prerequisites:** the student knows that people can be wrong and that a tag is evidence, not truth; the board's intro says exactly this (`info-desk.tsx:517-520`).
- **Likely misconception:** "A rumour repeated by three people is more true." Today every rumour has the same speaker (`info-network.ts:240`), so the board cannot show independent agreement - it must not imply it either.
- **First success:** attending one event and seeing its flag appear on the shelf with its source event and advice reduction (`info-desk.tsx:708-738`).
- **Teaching order:** what a rumour is -> who said it -> what the band means -> what an event teaches -> what the flag does and does not change (`info-desk.tsx:733-737`, `775-779`).
- **Safe practice:** practice mode with the same board; attending and reading should cost nothing there, but no practice-specific copy exists yet.

## Usability risks

- **A truth rate is read as certainty** - prevention: the percent is labelled "published band" and the card says it is not a promise (`info-desk.tsx:518-519`, `556-558`); recovery: there are no hits and misses to open, so the label is the only recovery.
- **A flag is assumed permanent** - prevention: the shelf says "no expiry date" (`info-desk.tsx:729-731`); recovery: no expired flag exists to grey out, so the lesson cannot be completed.
- **Attend fails after commitment** - prevention: none per event today; recovery: the action dialog keeps the input and the tool returns a plain code (`info-network.ts:560-581`).
- **Trust risk: "not-recorded" reads as "no hits yet"** - prevention: say "no outcome has been recorded" and never style the band as a hit rate (`info-desk.tsx:588-590`).

## Emotional experience and pacing

- **Before:** cosy curiosity; the board is calm, text-only and honest.
- **During:** social judgement is thin because there is one speaker and no ranking; the event trade-off is readable (hours, fee, flag) but not pre-checked.
- **After:** the flag shelf gives quiet satisfaction; nothing on the farm changes, so the "knowledge that changes tomorrow's work" beat is missing.
- **Peak and ending:** the intended peak (a rumour turning out true, a flag saving a field) cannot occur - no outcome and no flag-adjusted risk exist - so the ending is a well-labelled ledger rather than a town the player has learned to read.

## Juice and feedback moments

- **Flag earned** (level 2): today the shelf just re-renders (`info-desk.tsx:700-745`); propose a chip that settles with its source event, reduced motion: fade in, sound: opt-in brass note.
- **Event attended** (level 1-2): propose a short receipt in the inbox with hours, fee and the flag granted; reduced motion: static receipt, no sound.
- **Rumour confirmed** (level 2): blocked until outcomes exist; do not fake a stamp on an open rumour (`info-desk.tsx:742-744` already says an open rumour is never a hit).
- **Decision surfaces stay level 1:** no celebration on the board itself (`juice-theory.md:280-285`).

## Open questions

- With one speaker per topic, is the board teaching "which topic is reliable" while the prompt teaches "who to trust"?
- Should the band be a percent at all when there is no sample, or is a word plus dots enough for students?
- Does "no expiry date" teach the wrong lesson about evidence, or is it better than hiding the absence of expiry?
- Would a per-event feasibility line reduce failed attendances more than a dry run would?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every rumour row shows its speaker, reliability tag and age.
- [ ] Attending an event grants a flag that is visible on the shelf and changes a risk or work-order recommendation.
- [ ] A rumour's outcome (confirmed or contradicted) updates the speaker's track record.
- [ ] No screen shows a hidden wildlife or pest draw behind a rumour.
- [ ] The board orders rows by the published band and says that the order is the band, not a hit rate.

## Core dependencies (out of scope)

- Seeded rumour generation, reliability bands and price claims are engine-owned (`info-network.ts:148-396`); the UI displays the published band and never invents a rate.
- Confirmed/contradicted outcomes do not exist yet (`RumourItem.stateChange` is always false, `info-network.ts:216`); a track record needs a persisted outcome record first.
- Knowledge-flag effects on risk rates are engine-owned; today flags only scale advice fidelity (`info-network.ts:660-672`).
- Flag expiry is unmodelled (`info-network.ts:687`), and event content and flags come from `FARM_EVENT_OFFERS` (`info-network.ts:595-631`); the UI does not author them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - **No track record to read.** The engine sends `trackRecord: 'not-recorded'` (`info-network.ts:763`) and the UI prints a one-line note (`info-desk.tsx:588-590`); there is no hits/misses field, no speaker card and no sample size, so the prompt's "right 4 of 5" band cannot be rendered.
  - **No ranking by trust.** Rows arrive in fixed briefing-tag order (`info-network.ts:334-342`, `349-356`) and the board slices the first three (`info-desk.tsx:510`) rather than ordering by band; the band never changes the board's order.
  - **One speaker for every rumour.** `rumourItem` defaults `sourceTag` to `neighbour_coffee` (`info-network.ts:240`) and `seededBriefingRumours` never passes another (`373-378`), so "compare speakers", "multiple speakers disagree" and the repetition misconception have nothing to show.
  - **No compare or close verbs.** `RUMOUR_INSPECT` only links topics to market/fields tools (`info-desk.tsx:396-413`, `592-602`); there is no Sources view and no confirmed/contradicted outcome to close.
  - **Event calendar is not on the day planner.** It lives inside the Town board card (`info-desk.tsx:619-698`); there is no chip on the day planner and no "what you already know" line beside tonight's events.
  - **Feasibility is not previewed per event.** Phase, hours and fee are shown (`info-desk.tsx:640-654`), but Attend is disabled only for `alreadyAttended` or tool unavailability (`673-675`); `WRONG_PHASE`, `NO_OPERATOR` and `INSUFFICIENT_FUNDS` are only checked on submit (`info-network.ts:560-581`).
  - **`attend_event` is a specialist fallback.** It has no curated catalog entry, so it is built by the specialist branch (`action-catalog.ts:1620-1636`) and excluded from the grouped chores (`GameScreen.tsx:273-276`); its event select lists raw ids because the schema has no `enumNames` (`action-catalog.ts:1444-1471`, `info-events.ts:38-42`).
  - **The flag shelf is on the Info desk, not the farm desk** (`info-desk.tsx:700-745`), and no work order or field card ever names a flag.
  - **The field risk strip cannot link a flag.** It renders the ordinary `fieldRisk` chips (`info-desk.tsx:747-779`; `crop-plan.ts:201`) and says in copy that no flag changes those bands (`info-desk.tsx:775-779`).
  - **Attendance has no structured receipt.** The inbox prints a text line per entry (`journal-panel.tsx:386-388`) and Alerts flatten to `summaryOf` (`463`, `468`), so there is no "Learned from the harvest fair: ..." line or flag-earned moment.
  - **No glossary terms** for rumour, reliability band, knowledge flag or event (`glossary.ts:1-757`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the Town board groups rumours by speaker (`info-desk.tsx:737-741`) with an event calendar (`:911`) and knowledge-flag shelf (`:1025-1032`); `trackRecord` is still 'not-recorded' (`info-network.ts:763`, UI `info-desk.tsx:842-846`) and no hits/misses ranking exists.
