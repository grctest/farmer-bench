# Bloom calendar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/33-bloom-calendar-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the new Apiary desk now renders the engine bloom windows with today, the next-window countdown, field nectar rows with the mowing blackout and a hive in/out-of-window placement list, but windows are unnamed and stageless, there is no nectar-per-day or hives-in-range, no field-card bloom chip, no bloom-aware mowing confirm, no placement-bonus preview, no per-window journal and no season recap.

## What the prompt asks for

- See the bloom calendar: which sources are flowering, their start and end windows, and the nectar expected each day.
- Place hives deliberately beside anthesis crops and wildflower patches, with the bloom bonus previewed before the move.
- Respect the window: nectar season start/end and the cut-nectar window after mowing are visible dates, not hidden constants.
- Make mowing a real decision: warn about the blackout, its duration and the hives that depend on the field.
- Connect flow to harvest: bloom-driven daily gain shows up in extractable honey, grade and settlement.
- Learn the calendar: the recap shows which windows paid and which were missed or mowed away.
- A journal alert when a window opens or closes, and a suggestion when a hive sits beside a blooming field.
- Manual bloom stage in the field-work mowing form; an AI cockpit view with bloom inputs, honey-flow delta and rejected calls with codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom calendar: open windows, today, next window | partial | partial | partial | The Bloom tab renders one `DateWindow` per engine window with today and a next-window line (`src/_astro/src/components/game/apiary-desk.tsx:486-507`); windows are derived from hive rows only (`src/_astro/src/game/apiary-plan.ts:444-456`), so no hive hides the calendar (`apiary-desk.tsx:480-483`); `get_field_status` publishes a field `nectarWindow` but no calendar (`src/farmbench/tools/registry/observability.ts:2359`) |
| Bloom source list: name, stage, days left, nectar/day, hives in range | no | no | partial | The projection emits only `startDay`, `endDay`, `active` (`src/farmbench/engine/observe-views.ts:3814-3825`); the constants hold forage names but they are dropped (`src/farmbench/engine/calibrated-livestock.ts:343-372`); the desk shows a 0-100 forage index, not nectar per day (`apiary-desk.tsx:636-646`) |
| Hive placement with bloom radius and bonus preview | partial | partial | partial | The placement card lists hive id, placement string and in/outside-window chip (`apiary-desk.tsx:547-564`); no map, radius or bonus; the geography factor exists (`src/farmbench/engine/apiary-quality.ts:552-576`); the move is a generic `manage_bees` form (`src/farmbench/tools/livestock/apiary.ts:42-53`) |
| Field card bloom stage chip | no | partial | partial | `nectarWindow` is on the field observation (`observe-views.ts:3311`) and in `get_field_status` (`observability.ts:2359`), but the Field desk's hints never read it (`src/_astro/src/components/game/field-desk.tsx:166-194`) |
| Mowing confirm with blackout duration and affected hives | no | partial | partial | `mow_forage` is a real work order (`src/farmbench/engine/scheduler/work-orders.ts:334-335`) that stamps `lastForageCutDay` (`src/farmbench/engine/forage.ts:549`) and the 45-day window (`apiary-quality.ts:842`, `1196-1216`); the confirm is the generic action dialog preview (`src/_astro/src/components/game/action-dialog.tsx:144-151`, `249-266`) with no bloom fields |
| Journal alert when a window opens or closes | partial | partial | partial | One global alert says "Outside calibrated bloom windows: expect limited nectar flow" (`src/farmbench/engine/bees.ts:854-862`) and appears as plain text in the alerts list (`src/_astro/src/components/game/journal-panel.tsx:346-360`); no per-window or hive-beside-bloom line |
| Bloom-driven flow reaches harvest and settlement | partial | partial | partial | Wildflower gaps and field bloom scale nectar (`bees.ts:1280-1285`); the desk shows honey kg and in-bloom hives (`apiary-desk.tsx:863-887`) but no daily flow, source attribution or harvest preview |
| Season recap: windows used, missed, blacked out | no | no | no | `buildSeasonRecap` has no apiary or bloom section (`src/_astro/src/game/season-recap.ts:295-303`); apiary only appears in terminal money (`season-recap.ts:145-149`) |
| Estimate label on month-granular window edges | partial | no | no | One note says "edges are estimates, not measured dates" (`apiary-desk.tsx:498-501`), while `DateWindow` prints exact day numbers (`src/_astro/src/components/common/game-ui.tsx:280-283`) with no per-edge marker |
| Empty states | partial | n/a | n/a | Calendar and field cards have text (`apiary-desk.tsx:480-483`, `515-518`); the placement card renders an empty list (`apiary-desk.tsx:550-561`); the prompt's "Plant a nectar crop or find a wildflower meadow" copy is absent |
| Accessibility: non-colour windows, plain stage names, units, reduced motion, keyboard | partial | partial | n/a | `DateWindow` is text plus a labelled progressbar (`game-ui.tsx:270-297`); tabs use `role=tab` and `aria-selected` (`apiary-desk.tsx:903-925`); stage words beyond "blooming"/"no bloom" are absent; no bloom glossary entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **Calendar windows are anonymous.** Each card is labelled `Bloom window N` with no forage name, stage or hives covered (`apiary-desk.tsx:490`); the name exists in the engine constant but the projection drops it (`observe-views.ts:3814-3825`).
- **The calendar depends on owning a hive.** `bloomWindows` fans out over hive rows (`apiary-plan.ts:444-456`), so a farm with fields but no hive reads "No bloom calendar is published yet" (`apiary-desk.tsx:480-483`) even though the engine calendar is global.
- **No bloom stage on the field card.** The field record carries `nectarWindow` (`observe-views.ts:3311`) but `agronomyHints` only reads trafficability, rain, ponding and growth (`field-desk.tsx:166-194`).
- **Mowing is still blind.** The Bloom tab warns after a cut (`apiary-desk.tsx:448-476`), but the mow confirm never names the blackout end day or the hives in range (`action-dialog.tsx:249-266`).
- **The placement bonus is invisible.** The placement card is a list, not a map, and shows no radius or bonus (`apiary-desk.tsx:547-564`) even though `geographyForageFactor` prices distance (`apiary-quality.ts:552-576`).
- **Expired blackout chips linger.** Field rows show "cut blackout to day X" whenever the value is non-null (`apiary-desk.tsx:533-537`), while the warning above filters expired ones against today (`apiary-desk.tsx:448-451`).
- **No per-window journal or hive-beside-bloom suggestion.** Only the single global alert exists (`bees.ts:854-862`).
- **No season recap section.** Windows used, missed or mowed away are never listed (`season-recap.ts:295-303`).
- **No nectar-per-day or hives-in-range anywhere.** The only forage number is the percent gauge (`apiary-desk.tsx:636-646`).
- **No glossary terms** for bloom, nectar flow, dearth or blackout (`glossary.ts`).

## Proposed UX

- **Bloom calendar card:** keep the `DateWindow` grid but label each card by source and stage as soon as the projection supplies a name, falling back to `Bloom window N` (`apiary-desk.tsx:490`); mark the day range with `~` when the edge is month-derived (`game-ui.tsx:280-283`).
- **Show the calendar without hives:** project the engine calendar once per turn (or read it from fields) and use the prompt's empty copy, "No bloom sources yet. Plant a nectar crop or find a wildflower meadow." (`apiary-desk.tsx:480-483`).
- **Bloom source list** under the band: `Goldenrod - flowering - 12 days left - hives in range: B-001`, with `no hives in range -> Move a hive` when empty.
- **Field nectar rows:** add the stage word and days left beside the crop id, hide expired blackout chips (`apiary-desk.tsx:533-537`), and make each row open the Field desk.
- **Field card chip:** `Flowering - nectar on - cut blackout until day 214` or `Past bloom - next window day 240`, read from `nectarWindow` (`observe-views.ts:578-613`).
- **Mowing preview:** when the target field is blooming or in a live blackout, insert a block above `Do it`: `Mowing now blacks out nectar until day X (N days). Hives in range: B-001, B-002.` with focus defaulting to Cancel (`action-dialog.tsx:144-151`).
- **Placement:** add a simple bloom-radius view to the placement card (rings by `distanceToBloomKm`) and a `Bloom bonus +15% (estimate)` readout from `geographyForageFactor` before the move (`apiary-quality.ts:552-576`).
- **Journal:** per-window open/close lines and a hive-beside-bloom suggestion card.
- **Recap:** a Bloom windows section listing each window as used, missed or mowed away.
- **Primary flow:** open BEE on the map -> Bloom -> read today's open window -> notice a hive outside window -> Siting -> preview the bonus -> confirm the move -> the in-bloom chip appears -> harvest before the window closes -> recap marks the window used.

## Data and server needs

- Type `DeskViews.apiary` instead of `unknown` (`src/_elysia/app/src/protocol.ts:936`) with a `BloomWindowView` carrying forage, start/end, active and an estimate flag; the observation type only has start/end/active (`src/farmbench/engine/observe.ts:1414-1418`).
- Publish the forage name and estimate flag from `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts:343-372`) in the projection (`observe-views.ts:3814-3825`).
- Type the field `nectarWindow` in `TurnContext.fields` instead of `unknown[]` (`protocol.ts:1199`); the frontend parser already reads it (`apiary-plan.ts:484-508`).
- Add per-source nectar per day and hives in range to the apiary observation.
- Add a mow preview to `manage_forage` returning `cutBlackoutUntilDay`, affected hive ids and estimated nectar lost from the existing blackout math (`apiary-quality.ts:1196-1216`).
- Expose placement bonus and travel stress in `PreviewResult.details` for `manage_bees` place/reposition (`protocol.ts:1240-1248`).
- Emit per-window journal entries with source names (`bees.ts:854-862`).
- Feed recap rows for windows used, missed and blacked out (`season-recap.ts:295-303`).

## Accessibility

- `DateWindow` already exposes a labelled progressbar and a text day range (`game-ui.tsx:285-297`); include the source name in the aria-label so a screen reader hears "Dandelion window", not "Bloom window 2".
- Tabs are keyboard-reachable buttons with `role=tab` and `aria-controls` (`apiary-desk.tsx:903-925`); the tabpanel has no `tabIndex` (`apiary-desk.tsx:928-932`) - add roving focus.
- Stage words: "blooming"/"no bloom" chips exist (`apiary-desk.tsx:530-532`); "flowering", "past bloom" and "days left" are missing as plain words beside the source name.
- Units: honey kg and temperatures use `tabular-nums` (`apiary-desk.tsx:84-90`); blackout days lack a unit label beyond `day X`; nectar-per-day (kg) is absent.
- Reduced motion: the desk is static cards today; when the year band ships, the today marker should snap rather than slide.
- Colour: bloom chips pair colour with text (`apiary-desk.tsx:530-532`); add a pattern or icon to the year band so windows are not colour-only.
- Add `bloom`, `nectar flow`, `dearth` and `blackout` to the glossary (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** flowers give nectar only while blooming; bees forage within a radius of the hive; a mown forage field loses nectar for 45 days (`apiary-quality.ts:842`).
- **Likely misconception:** "more flowers always means more honey, and mowing is just tidying" - the blackout warning teaches the second half only after the cut (`apiary-desk.tsx:448-476`).
- **First success:** move a hive beside a blooming field and watch the "in bloom" chip turn on (`apiary-desk.tsx:555-559`).
- **Teaching order:** bloom stage -> window dates -> placement bonus -> mowing blackout -> harvest timing.
- **Safe practice:** Practice mode; a first mow is not recoverable with the loss shown because the warning is post-hoc.

## Usability risks

- **Mowing a blooming field by accident** - prevention: the mow dialog shows the bloom stage, blackout length and affected hives, defaulting to Cancel; recovery: the journal names the lost window and the next one.
- **Trust risk: the calendar looks precise while month-granular** - prevention: mark each window edge as an estimate (`apiary-desk.tsx:498-501` is a single note today); recovery: the recap compares estimate and actual.
- **The placement bonus is assumed permanent** - prevention: show the window end date in the placement list; recovery: a move suggestion when the window closes.
- **"In bloom" is global, not placement-specific** - prevention: label it "calendar bloom" or compute it per hive distance; recovery: the Siting tab shows the nearest target (`apiary-desk.tsx:782-789`).
- **A stale blackout chip after the window ends** - prevention: filter by today (`apiary-desk.tsx:533-537`); recovery: none needed once filtered.

## Emotional experience and pacing

- **Before:** curiosity about the farm's flowering rhythm.
- **During:** focus while matching hives to windows; the desk's summary badges give a quick "In bloom: N" read (`apiary-desk.tsx:863-875`).
- **After:** delight when the in-bloom chip appears; a clean regret when the mow warning appears.
- **Peak and ending:** the peak is the first hive placed just before peak bloom; the ending is the recap with your windows marked used. Remove: confusion when the calendar disappears for lack of a hive.

## Juice and feedback moments

- **Bloom window opens** (level 2): the window card's badge moves from "past bloom" to "N days left" and its row wakes; reduced motion: static fill; sound: a soft chime, opt-in.
- **Hive placed beside bloom** (level 2): the in-bloom chip settles and the bonus number counts up once it ships; reduced motion: final bonus; sound: one bee pass, opt-in.
- **Mow warning** (level 1-2, negative): the warning callout gets one quiet pulse, never an alarm loop; reduced motion: no pulse; sound: none.

## Open questions

- How much of the year calendar should a new player see before the first winter?
- Should mowing during bloom be a soft warning or a hard block with an override?
- How do we show overlapping windows without turning the calendar into colour soup?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bloom calendar shows each source's window start/end and today.
- [ ] Placing a hive beside an anthesis crop previews and then applies a bloom bonus.
- [ ] Mowing a blooming field warns with the blackout duration and affected hives before confirm.
- [ ] Daily honey flow responds to active bloom, and harvest reflects it.
- [ ] Window dates derived from month-granular data are labelled estimates.

## Core dependencies (out of scope)

- Bloom calendar data, qualifying bloom crops, nectar season and the 45-day blackout constant are engine-owned (`src/farmbench/engine/calibrated-livestock.ts:343-372`; `src/farmbench/engine/apiary-quality.ts:824-842`).
- Placement bonus, daily honey gain and nectar-flow attribution belong to the apiary simulation (`bees.ts:1256-1313`).
- The mow preview numbers (nectar lost, affected hives) need engine math; the UI can only warn with published fields (`apiary-quality.ts:1196-1216`).
- Honey grade and settlement remain engine authority (`apiary-quality.ts:116-160`).
- Per-window recap and journal lines need engine history of window state.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **Calendar windows are anonymous.** Each card is labelled `Bloom window N` with no forage name, stage or hives covered (`apiary-desk.tsx:490`); the name exists in the engine constant but the projection drops it (`observe-views.ts:3814-3825`).
  - **The calendar depends on owning a hive.** `bloomWindows` fans out over hive rows (`apiary-plan.ts:444-456`), so a farm with fields but no hive reads "No bloom calendar is published yet" (`apiary-desk.tsx:480-483`) even though the engine calendar is global.
  - **No bloom stage on the field card.** The field record carries `nectarWindow` (`observe-views.ts:3311`) but `agronomyHints` only reads trafficability, rain, ponding and growth (`field-desk.tsx:166-194`).
  - **Mowing is still blind.** The Bloom tab warns after a cut (`apiary-desk.tsx:448-476`), but the mow confirm never names the blackout end day or the hives in range (`action-dialog.tsx:249-266`).
  - **The placement bonus is invisible.** The placement card is a list, not a map, and shows no radius or bonus (`apiary-desk.tsx:547-564`) even though `geographyForageFactor` prices distance (`apiary-quality.ts:552-576`).
  - **Expired blackout chips linger.** Field rows show "cut blackout to day X" whenever the value is non-null (`apiary-desk.tsx:533-537`), while the warning above filters expired ones against today (`apiary-desk.tsx:448-451`).
  - **No per-window journal or hive-beside-bloom suggestion.** Only the single global alert exists (`bees.ts:854-862`).
  - **No season recap section.** Windows used, missed or mowed away are never listed (`season-recap.ts:295-303`).
  - **No nectar-per-day or hives-in-range anywhere.** The only forage number is the percent gauge (`apiary-desk.tsx:636-646`).
  - **No glossary terms** for bloom, nectar flow, dearth or blackout (`glossary.ts`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
