# Smoke and bees - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/40-smoke-and-bees-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Smoke is a first-class input in the current tree: the Weather strip publishes a `smokeIndex` chip and resolves `SMOKE_RESTRICTED` work windows to the words "closed - smoke" (`src/_astro/src/components/game/weather-strip.tsx:25-41`, `:88`, `:148-151`), the Apiary desk publishes per-hive "Smoke taint" and "Taint grade" facts and says the engine forage index reads smoke (`src/_astro/src/components/game/apiary-desk.tsx:172-175`, `:196`, `:604-653`), and the projection parses `smokeTaintPct`, `taintGrade` and `smokeIndex` (`src/_astro/src/game/apiary-plan.ts:58`, `:76`, `:116`, `:511-513`). What is missing is almost everything the player must decide with: no smoke scale or forecast band (only a bare integer), no future-day window verdict, no harvest dialog that previews taint before commitment, no wildfire event card tied to hives, and no smoke tally in the season recap (`src/_astro/src/game/season-recap.ts:1001-1035`).

## What the prompt asks for

- A Smoke card on the Weather strip with the index, its scale, a word-level restriction and a 7-day forecast band.
- A work-window strip that shows each day as open / restricted / closed with the deciding factor.
- A visible forage or flight reduction at each hive on a smoke-restricted day.
- Honey taint shown as a grade or an honest published percentage, never a silent maybe.
- Wildfire events connected to the apiary, not just to grain bins.
- A harvest dialog that shows the window state, an estimated taint risk, the grade preview and the kg before Confirm.
- An explicit "Harvest anyway" acknowledgement when harvesting during smoke, not a default.
- Outdoor orders held with a reason and a next clear-window forecast; indoor work still offered.
- Journal alerts on smoke arrival and on reopening, and a season recap of smoke days, work lost and taint.
- Pickers for hives and frames with forage state and taint beside each option, bounded whole-frame counts, and an in-dialog receipt.
- Accessibility: number + word + scale for the index, icon + text for restriction, a range for the forecast, 360 px wrapping, axe-clean, keyboard focus return.
- An empty state that says there is no smoke and the window is open.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card, fact row or form; no = absent from the current tree.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Smoke index on the weather surface | partial | partial | partial | Bare `smoke index {n}` chip, no scale or word level (`weather-strip.tsx:148-150`); parsed but unlabelled (`apiary-plan.ts:511-513`) |
| Smoke restriction word + cause | partial | partial | partial | `WINDOW_CAUSE` maps `SMOKE_RESTRICTED` to "closed - smoke" (`weather-strip.tsx:25-41`, `:155-162`) |
| Smoke forecast band over 7 days | no | no | no | The 7-day grid is temperature and precipitation only (`weather-strip.tsx:43-68`, `:176-180`) |
| Future-day work-window verdicts | no | no | no | Strip says "Today only - the engine publishes no future-day verdict" (`weather-strip.tsx:163-169`) |
| Forage reduction tied to smoke | partial | partial | partial | Apiary forage index reads smoke but "Per-gate breakdowns are not published" (`apiary-desk.tsx:626-653`) |
| Per-hive taint readout | partial | partial | partial | "Smoke taint" percent and "Taint grade" fact rows, omitted when absent (`apiary-desk.tsx:172-175`, `:196`) |
| Taint as estimate vs settled | no | no | no | No label, provenance or timestamp on the taint fact (`apiary-desk.tsx:172-175`) |
| Harvest dialog with taint preview | no | partial | no | Only the generic "Manage bees" action; no smoke-specific harvest form (`action-catalog.ts:1097-1103`; `action-dialog.tsx:115`, `:476-506`) |
| "Harvest anyway" acknowledgement | no | partial | no | Generic confirmation only; no risk-stated opt-in (`action-dialog.tsx:827-836`) |
| Wildfire event linked to apiary | no | no | no | Disaster desk lists named events and recovery ledgers, no apiary link (`disaster-desk.tsx:67-155`, `:226-241`) |
| Outdoor orders held with reason | partial | partial | partial | Work orders show `pausedReason` and resume window, but no smoke cause (`work-orders-desk.tsx:23`, `:51-52`, `:137-138`) |
| Journal arrival/reopen alerts | no | partial | no | Generic inbox/alerts tabs; no smoke-specific notice (`journal-panel.tsx:39`, `:99`) |
| Season smoke tally | no | no | no | Apiary recap is colonies, honey kg and withdrawals (`season-recap.ts:1001-1035`) |
| Empty state | partial | no | no | Weather strip says "not published" rather than "no smoke"; hive tab has no-hive copy (`weather-strip.tsx:96-101`; `apiary-desk.tsx:746-755`) |

## Gaps

- **No smoke scale or forecast.** The index is a bare integer; nothing explains what a "high" value means or how it moves over seven days (`weather-strip.tsx:148-150`, `:176-180`).
- **No future work window.** The strip explicitly publishes today's verdicts only, so a player cannot queue the first clear day (`weather-strip.tsx:163-169`).
- **Forage cause is opaque.** The forage gauge is an engine composite over temperature, wind, rain, bloom, smoke and drought with no per-gate split, so a smoke reduction cannot be seen or taught (`apiary-desk.tsx:626-653`).
- **Taint is a fact, not a decision.** "Smoke taint" and "Taint grade" appear only when published; there is no estimate label, no harvest consequence and no lot status (`apiary-desk.tsx:172-175`, `:196`).
- **No apiary harvest dialog.** The only bee verb is the generic "Manage bees" chore with no frames, hive taint or window in its preview (`action-catalog.ts:1097-1103`; `action-fields.ts:185-198`).
- **No wildfire-to-apiary link.** The Disaster desk covers filing, acre caps and recovery ledgers, not smoke plumes or hives (`disaster-desk.tsx:67-155`).
- **The AI trace has no apiary domain.** Bee and storage calls fall to `other`, so a smoke-day rejected harvest is not groupable in the cockpit (`decision-trace.ts:5-103`).
- **Season learning is incomplete.** The apiary recap never counts smoke days or work lost (`season-recap.ts:1001-1035`).
- **Raw ids leak into surfaces.** Apiary hive cards and the siting tab print `hive.colonyId` in monospace, and worker/machine pickers append ids to labels (`apiary-desk.tsx:760-762`; `entity-options.ts:154`, `:200`).

## Proposed UX

- **Smoke card on the Weather strip.** Keep it in the existing strip, not a new desk: index as number + word level + one-line scale, restriction in words, and a 7-day forecast as a range with an uncertainty hatch. If the engine publishes no forecast, show "Forecast not published" rather than inventing one.
- **Work-window strip reuse.** Extend the existing `WorkWindowStrip` concept to smoke days: open / smoke-restricted / closed with the deciding factor and a "next clear day" chip. The strip already draws an optimum band and a today marker (`work-window-strip.tsx:15-70`); use its `role="img"` + text pattern so the verdict is not colour-only.
- **Apiary hive cards.** Add a forage-state chip beside each hive and a taint-risk note that names its source. When a per-gate smoke contribution is published, show it; otherwise say the contribution is not published, mirroring the current forage caveat (`apiary-desk.tsx:650-653`).
- **Harvest flow through the action dialog.** Reuse the **action dialog** with an added Review step: hive picker with forage state and taint beside each option, bounded whole-frame count defaulting to all ripe frames, window state, estimated taint, grade preview and kg in one block. Above the restriction, Confirm reads "Harvest anyway" and requires an acknowledgement with the risk in words. The dialog already has `step → preview → receipt` stages and a `ReceiptStage` (`action-dialog.tsx:115`, `:476-506`, `:1043-1082`); the receipt keeps kg, grade, taint status and the lot created.
- **Held orders.** In the **plan queue / work orders desk**, a smoke-held outdoor order keeps its place with a "held: smoke" chip and the reopening day; indoor tasks remain in the **crew panel** as the next valid action.
- **Wildfire event card.** In the **Disaster desk**, add an apiary panel that names smoke days expected and links to affected hives, reusing the event-card/status idiom (`disaster-desk.tsx:67-155`).
- **Journal and recap.** Post "smoke arrived" and "window reopened" as structured **journal/inbox** lines; add smoke days, work lost and honey outcome to the apiary block of the **season recap** (`season-recap.ts:1001-1035`).
- **Empty state.** "No smoke events this season. The work window is open." on the smoke card and hive tab.

## Data and server needs

- A smoke readout on the weather view: index, word level, scale description, forecast band per day and its uncertainty; the current observation carries only `smokeIndex` (`weather-strip.tsx:88`).
- Future-day work-window verdicts, or an explicit "not published" flag; today-only verdicts are all the strip has (`weather-strip.tsx:163-169`).
- A per-hive forage contribution attributed to smoke, with a basis string, so the UI can say why flight fell (`apiary-desk.tsx:650-653`).
- Taint provenance: estimated versus settled, probe or event source, timestamp and whether the grade is provisional; `smokeTaintPct` and `taintGrade` are parsed but carry no provenance (`apiary-plan.ts:58`, `:76`).
- Wildfire events with location, expected smoke days and affected hive ids; event ids are currently shown raw (`disaster-desk.tsx:186-213`).
- Redaction/privacy: neighbour and buyer ids stay behind the desk; show hive name, smoke level and taint, not internal ids. Pickers must present names, not id-bearing labels (`entity-options.ts:154`, `:200`).

## Accessibility

- Keyboard path: Weather strip smoke card → work-window strip → Apiary hive → harvest dialog → receipt, with focus returning to the hive card on close; the existing dialog traps focus and handles Escape before the receipt stage (`action-dialog.tsx:264-285`).
- Index is number + word + scale; restriction is icon + text; taint is a labelled percentage or the word "unavailable"; forecast is a range, never a bare point.
- Tabular figures for index, kg and taint; contrast holds when the card is tinted; reduced motion keeps the card static (no drifting smoke) and the window marks static.
- Sound opt-in only, with a visual twin; no siren-only alert.
- Accessible names match visible content: "smoke index 72, restricted", "smoke taint 4 percent"; colour is never the only carrier.
- At 360 px the 7-day forecast wraps to a vertical list with no horizontal overflow; the smoke card, work-window strip and harvest dialog are axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** smoke travels from distant fires; beekeepers use a smoker as a tool, but a smoke day is a different thing that closes the work window.
- **Likely misconception:** "Beekeepers use smoke, so smoke days are fine." The smoke card separates the smoker tool from the smoke-day index and names the restriction in words.
- **First success:** reading a restricted day and moving a planned harvest to the next clear window, seeing the held order and the reopening chip.
- **Teaching order:** smoke card → work window → forage state → honey taint → wildfire event → season tally.
- **Safe practice:** Practice mode with a one-day smoke episode; the harvest risk is previewed and the action is cancelable before Confirm.

## Usability risks

- **Taint risk looks precise** - prevention: label it an estimate with its source and timestamp; recovery: the lot's grade history shows how it moved.
- **Harvest during smoke happens by accident** - prevention: the dialog shows the window and taint risk and requires "Harvest anyway"; recovery: the created lot is flagged and can be held.
- **Grain smoke damage confused with honey** - prevention: separate honey lots and labels from grain lots; recovery: the honey lot shows its own taint status.
- **Smoke days read as a bug when work stops** - prevention: the held order names smoke and the reopening forecast; recovery: the journal records the hold.
- **Unpublished taint reads as zero** - prevention: show the word "unavailable" with the reason and let the grade carry the risk; recovery: the lot status updates when the value is published.
- **Trust risk: the bare index reads as settled fact** - prevention: word level, scale line and forecast band with an estimate tag; recovery: the morning journal states the observed index.
- **Held order mistaken for cancelled** - prevention: a "held: smoke" chip with the reopening day; recovery: Resume puts it at the top of the clear-day queue.

## Emotional experience and pacing

- **Before:** unease at the amber sky and a want to protect the honey.
- **During:** patience and a little claustrophobia as days close, with the next clear window always visible.
- **After:** relief when the air clears; a fair, explained accounting if honey is tainted.
- **Peak and ending:** the first clear-day harvest and the season smoke tally. Remove the feeling that smoke is invisible or meaningless.

## Juice and feedback moments

- **Smoke rolls in** (level 2): the card rises with the index and the sky tint deepens; reduced motion: card only; sound: muffled wind, opt-in.
- **Work window closes** (level 1): the strip marks the day restricted and the queue holds the order; reduced motion: static marks; sound: none.
- **First clear day** (level 3, earned milestone): the smoke card clears and the window turns open; reduced motion: static state; sound: a light breeze, opt-in.

## Open questions

- Is taint better tracked per lot or per hive-day of smoke exposure, and which one can the observation publish?
- How long should a smoke episode last to teach the window without becoming tedious waiting?
- Should the wildfire itself appear on the farm map, or only its smoke, given the map currently draws fields, herds, buildings and apiary only (`farm-board.tsx:476-581`)?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Smoke days show an index with a scale, a word restriction and a forecast range.
- [ ] Restricted days are distinguished from open days with the deciding factor.
- [ ] Smoke-related forage reduction is shown where the engine publishes it, otherwise stated as not published.
- [ ] Honey taint is shown where published and honestly "unavailable" where not.
- [ ] Wildfire events connect to the apiary through the smoke card.
- [ ] The season recap accounts for smoke days and honey outcomes.
- [ ] The harvest dialog shows window, estimated taint and grade preview before Confirm and ends in a receipt.
- [ ] Harvesting during a restricted day needs an explicit acknowledgement with the risk in words.
- [ ] Index, forecast and taint carry scale/unit and estimate labels; a missing value is never zero.
- [ ] Smoke card, work-window strip and harvest dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: a smoke restriction holds outdoor orders with a reason and a harvest receipt reports grade and taint status.

## Core dependencies (out of scope)

- Smoke-index computation, wildfire event generation, work-window verdicts, forage suppression and honey taint are engine authority; the UI displays them and never recomputes them.
- Future-day smoke verdicts, a per-gate forage split and a taint provenance field require engine/observation work; until they ship the UI shows "not published".
- Honey grading and settlement remain engine authority.
- Adding an apiary domain to the AI decision trace requires a core label change, not a presentation change.
