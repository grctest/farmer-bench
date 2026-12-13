# Bloom calendar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/33-bloom-calendar-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine keeps a calibrated wildflower bloom calendar, projects each colony's bloom windows, prices a bloom bonus per field including the 45-day post-mowing nectar blackout, and records forage cuts, but the dashboard shows none of it: there is no bloom calendar, no hive placement view, no bloom stage on the field card, and the mowing flow never warns that a bloom window will go dark.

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
| Bloom calendar with open windows and today | no | no | no | Four calibrated windows are defined (`src/farmbench/engine/calibrated-livestock.ts:343-376`) and projected per colony as start/end/active (`src/farmbench/engine/observe-views.ts:3814-3826`); nothing in the dashboard reads them, and the apiary desk payload renders nowhere (`src/_astro/src/components/game/neighbours-desk.tsx:285-291`, `630-682`) |
| Bloom source list: stage, days left, nectar/day, hives in range | no | no | no | `bloomBonusForField` returns a multiplier, a blooming flag and a note (`src/farmbench/engine/apiary-quality.ts:833-895`) but no list is projected |
| Hive placement map with bloom radius and bonus | no | partial | no | Placement and geography factors exist (`src/farmbench/engine/apiary-quality.ts:551-578`; `src/farmbench/engine/bees.ts:175-190`); the move is a raw `manage_bees` specialist form (`src/farmbench/tools/livestock/apiary.ts:42-50`) with no map or bonus readout |
| Field card bloom stage chip | no | partial | no | Field `nectarWindow` (bloom active, blackout day, basis) is projected (`src/farmbench/engine/observe-views.ts:580-610`) and typed on the field observation; the Field desk shows weather exposure but no bloom or nectar line (`src/_astro/src/components/game/field-desk.tsx:186-194`), and the generic record drops object fields (`src/_elysia/app/src/sessions/records.ts:152-172`) |
| Mowing dialog with blackout duration and affected hives | no | partial | no | `mow_forage` is a real work order (`src/farmbench/engine/scheduler/work-orders.ts:90-92`, `334-335`) that records the cut (`src/farmbench/engine/forage.ts:548-549`) and the 45-day window is applied (`src/farmbench/engine/apiary-quality.ts:841-842`, `850-895`, `1190-1216`); the confirm flow is the generic work-order dialog with no bloom warning |
| Journal alert when a window opens or closes | partial | partial | no | A single global alert says "Outside calibrated bloom windows: expect limited nectar flow" (`src/farmbench/engine/bees.ts:856-862`); it is not per window and appears as generic text in the journal (`src/_astro/src/components/game/journal-panel.tsx:346-360`) |
| Honey flow responds to bloom and harvest reflects it | partial | partial | no | Wildflower gaps and field bloom scale nectar (`src/farmbench/engine/bees.ts:77`, `1260-1285`); no UI shows a flow number or its source |
| Season recap: windows used, missed, blacked out | no | no | no | `buildSeasonRecap` has no apiary or bloom section (`src/_astro/src/game/season-recap.ts:295-303`) |
| Estimate label on month-granular window edges | no | no | no | Windows are month/day constants (`src/farmbench/engine/calibrated-livestock.ts:343-376`); the projection shows exact-looking days without an estimate label |
| Empty state | no | n/a | n/a | No bloom surface owns one |
| Accessibility: non-colour windows, plain stage names, dates, units, reduced motion | no | no | no | No bloom surface; the glossary has no bloom or nectar entry (`src/_astro/src/game/glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The bloom calendar never reaches a player surface.** It is projected per colony (`src/farmbench/engine/observe-views.ts:3814-3826`) but the apiary desk view is an unrendered `unknown` (`src/_elysia/app/src/protocol.ts:936`; `src/_astro/src/components/game/neighbours-desk.tsx:285-291`).
- **Window names are dropped in projection.** The calendar constants carry forage names (dandelion, clover, alfalfa, goldenrod - `src/farmbench/engine/calibrated-livestock.ts:343-376`) but the projection emits only `startDay`, `endDay` and `active` (`src/farmbench/engine/observe-views.ts:3814-3826`), so even a raw display could not say which bloom is open.
- **No bloom stage on the field card.** The field `nectarWindow` readout (`src/farmbench/engine/observe-views.ts:580-610`) is invisible in the Field desk (`src/_astro/src/components/game/field-desk.tsx:186-194`).
- **Mowing is blind.** The cut is a work order and the blackout is real (`src/farmbench/engine/apiary-quality.ts:850-895`), but the confirm dialog is generic and never names the 45 days or the hives in range.
- **The placement bonus is invisible.** Moving a hive changes placement and geography factors (`src/farmbench/engine/bees.ts:175-190`; `src/farmbench/engine/apiary-quality.ts:551-578`) with no preview.
- **No recap.** Windows used, missed or mowed away are never compared (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Bloom calendar card** in the Apiary tab: a horizontal year band with one row per source (`Wildflower meadow`, `Clover`, `Alfalfa`, `Goldenrod`), each window shaded, a `today` marker and a `next window in 6 days` line. Window edges derived from month-granular data read `~Apr 15` with an `estimate` tag.
- **Bloom source list** under the band: `Goldenrod - flowering - 12 days left - 4.2 kg/day - 2 hives in range`; a source with no hives reads `no hives in range` and offers `Move a hive`.
- **Hive placement map:** hive pins with a bloom radius ring, field patches tinted by stage, and a `Bloom bonus +15% (estimate)` readout that updates while dragging a pin. Confirming shows travel stress and the day foraging starts.
- **Field card bloom chip:** `Flowering - nectar on - cut blackout until day 214` or `Past bloom - next window day 240`, with the stage name in words beside the crop name.
- **Mowing dialog:** `This field is flowering. Mowing now blacks out nectar until day 214 (45 days). Hives in range: B-001, B-002.` Default button is `Cancel`; `Mow anyway` restates the consequence.
- **Honey flow chart** in the recap: daily kg bars with bloom windows shaded behind them.
- **Harvest preview:** flow-driven honey, grade and capacity, with `estimate` on the extractable figure.
- **Empty state:** "No bloom sources yet. Plant a nectar crop or find a wildflower meadow."
- **Primary flow:** read the calendar -> notice a hive outside every window -> open placement -> preview the bonus -> confirm the move -> daily flow rises and the journal names the source -> harvest before the window closes -> recap marks the window `used`.

## Data and server needs

- Include the source `forage` name, start/end and an `estimate` flag in the bloom projection: the constants already hold names (`src/farmbench/engine/calibrated-livestock.ts:343-376`), and the projection drops them (`src/farmbench/engine/observe-views.ts:3814-3826`).
- Type a `BloomWindowView` and `HiveForageView` in the protocol (`src/_elysia/app/src/protocol.ts:930-940`) with `forageIndex`, `inBloom`, `bloomOverlapDays`, contract fields and `bloomCalendar` (`src/farmbench/engine/observe.ts:1383-1445`).
- Project the field `nectarWindow` (`bloomActive`, `cutBlackoutUntilDay`, `basis` - `src/farmbench/engine/observe-views.ts:580-610`) into `TurnContext.fields` so the field chip and the mowing dialog share one source.
- Add a mowing preview on the `mow_forage` work order: blackout end day, hives in range and estimated nectar lost, from the existing blackout math (`src/farmbench/engine/apiary-quality.ts:1190-1216`).
- Expose the placement bonus and travel stress on `manage_bees action:place|reposition` through `PreviewResult.details` (`src/_elysia/app/src/protocol.ts:1240-1260`).
- Add a per-window journal line when a window opens or closes, with the source name, replacing the single global alert (`src/farmbench/engine/bees.ts:856-862`).
- Add apiary window rows to the recap input (`src/_astro/src/game/season-recap.ts:295-303`).

## Accessibility

- Calendar windows are not colour-only: each has a label, a pattern and a stage name.
- Stage names are plain words ("flowering", "past bloom") beside the source name.
- Dates are day numbers with month names where a calendar exists; estimates are marked with `~` and the word `estimate`.
- Nectar figures are kg with tabular numerals.
- Reduced motion: the calendar does not slide; the today marker snaps.
- Keyboard: calendar cells are reachable and announce their window.
- Add `bloom`, `nectar flow` and `blackout` to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** flowers give nectar only while blooming, and bees forage within a radius of the hive.
- **Likely misconception:** "more flowers always means more honey, and mowing is just tidying" - mowing a blooming field removes nectar for the rest of the window. The mowing dialog states the blackout in days and hives.
- **First success:** moving a hive beside a blooming field and seeing the daily nectar rise.
- **Teaching order:** bloom stage -> window dates -> placement bonus -> mowing blackout -> harvest timing.
- **Safe practice:** Practice mode; mowing is previewed, and a first mow during bloom is recoverable by waiting for the next window with the loss shown.

## Usability risks

- **Mowing a blooming field by accident** - prevention: the mow dialog shows the bloom stage and blackout length and defaults to Cancel; recovery: the journal names the lost window and the next one.
- **Trust risk: the calendar looks precise while it is month-granular** - prevention: label window edges as estimates and show the flat-month note in the detail; recovery: the recap compares estimate and actual.
- **The placement bonus is assumed permanent** - prevention: the map shows the window end date; recovery: a move suggestion when it closes.
- **Overlapping windows split foragers invisibly** - prevention: the source list shows hives in range of each window.

## Emotional experience and pacing

- **Before:** curiosity about the farm's rhythm.
- **During:** focus while matching hives to windows.
- **After:** delight when flow spikes; a clean regret when a mow costs a window.
- **Peak and ending:** the peak is the first hive placed just before peak bloom; the ending is the season calendar with your windows marked used. Remove: confusion about why flow stopped.

## Juice and feedback moments

- **Bloom window opens** (level 2): the calendar band fills and the source list row wakes; reduced motion: static fill; sound: a soft chime, opt-in.
- **Hive placed beside bloom** (level 2): the placement ring settles and the bonus number counts up to its estimate; reduced motion: final bonus; sound: one bee pass, opt-in.
- **Peak flow day** (level 3, once per season): the honey flow bar rises above the rest and the hive card glows once; reduced motion: bar only; sound: a warm hum swell, opt-in.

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

- The bloom calendar data, qualifying bloom crops and nectar season fields are engine-owned (`src/farmbench/engine/calibrated-livestock.ts:343-376`).
- Bloom active state, the placement bonus and the daily honey-gain path belong to the apiary simulation (`src/farmbench/engine/bees.ts:1260-1285`).
- Stamping a nectar blackout when a blooming crop is mowed is engine work; the UI can only warn until it ships (`src/farmbench/engine/apiary-quality.ts:850-895`).
- Honey grade and settlement remain engine authority (`src/farmbench/engine/apiary-quality.ts:127-160`).
