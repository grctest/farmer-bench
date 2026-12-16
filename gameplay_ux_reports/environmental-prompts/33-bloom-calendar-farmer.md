# Bloom calendar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/33-bloom-calendar-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk's Bloom tab already renders the engine bloom windows, a mown-forage blackout alert, per-field nectar rows and hive placement status, but windows are anonymous bars with no source name or nectar-per-day, there is no year band with a today marker, no placement bonus preview or map, no mow dialog that states the blackout and affected hives before confirm, and no season recap of windows used or missed.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/33-bloom-calendar-farmer.e2e.ts` · 10 expected · 2 unexpected · 0 flaky · 175 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The bloom calendar shows each source's window start/end and today | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el… (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-33-b-5dd58-window-start-end-and-today-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-33-b-5dd58-window-start-end-and-today-/error-context.md) |
| Placing a hive beside an anthesis crop previews and then applies a bloom bonus | gap holds | gap: there is no hive placement form and no bloom bonus preview; the Siting tab only lists a placed hive with its hazard factors, F33-04 ignores the bloom bonus for unseamed colonies, and F33-05 omits cut_flowers, sunflower_flowers and soybean from BLOOM_CROPS [assertion: Error: expect(locator).toBeVisible() failed] |
| Mowing a blooming field warns with the blackout duration and affected hives before… | gap holds | gap: no mowing confirm dialog exists; the Bloom tab can only show a cut blackout after it is already applied, with no affected-hive list before confirm, and F33-03 stamps the blackout only from forage/pasture cuts - mowing a blooming cash crop never applies it [assertion: Error: expect(locator).toBeVisible() failed] |
| Daily honey flow responds to active bloom, and harvest reflects it | gap holds | gap: the Apiary desk shows one honey total with no daily flow line tied to a bloom window, and the harvest action shows no bloom-driven honey estimate; F33-01 mis-dates the calendar, F33-04 ignores unseamed hives and F33-07 latches floral purity on the first tick [assertion: Error: expect(locator).toBeVisible() failed] |
| Window dates derived from month-granular data are labelled estimates | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el… (artifact: ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-33-b-bbb1c-ata-are-labelled-estimates-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-020/environmental-prompts-33-b-bbb1c-ata-are-labelled-estimates-/error-context.md) |
| Hive, destination, field and machine are pickers; no source, field or hive id is a label | gap holds | gap: the Bloom tab prints raw fieldId and colonyId values in monospace as source and hive labels; there is no field, destination or machine picker [assertion: Error: expect(locator).toBeVisible() failed] |
| The mowing dialog shows the bloom stage, blackout days and affected hives before… | gap holds | gap: no mowing dialog exists, so it cannot show the bloom stage, default to Cancel or repeat a blackout receipt; F33-03 also means a mow of a blooming crop would stamp no blackout at all [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the calendar and source list have no horizontal overflow, and window cells… | gap holds | gap: the calendar windows are DateWindow progress bars, not focusable cells, so there is no keyboard path that announces a window [assertion: Error: expect(locator).toHaveCount(expected) failed] |
| Axe reports no serious or critical violations with the mowing dialog open | gap holds | gap: there is no mowing dialog to open, so axe can only run over the Apiary desk [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The bloom calendar shows each source's window start/end and today` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el….
- **New truth** - `Window dates derived from month-granular data are labelled estimates` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByRole('region', { name: 'Apiary desk' }).getByText('Bloom calendar') resolved to 2 el….



### Notes

- 2 tests fail on strict-mode ambiguity, not missing text: `getByText('Bloom calendar')` matches 2 elements, `<div data-slot="card-title">Bloom calendar</div>` and the empty-state `<p>No bloom calendar is published yet.</p>`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A bloom calendar: which sources are flowering, their start and end windows, and the nectar expected each day.
- Deliberate hive placement beside anthesis crops and wildflower patches, with the bloom bonus previewed before the move.
- The nectar season start/end and the post-mow cut-nectar window shown as visible dates, not hidden constants.
- Mowing a blooming field as a real decision: a warning with the blackout duration and the hives that depend on it.
- Bloom-driven daily gain visible in extractable honey, grade and settlement.
- A recap of which windows paid and which were missed or mowed away.
- Journal alerts when a window opens or closes, and a suggestion when a hive sits beside a blooming field.
- Calendar windows that are not colour-only, with stage names in plain words and estimate labels on month-granular edges.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bloom calendar with source windows and today | partial | no | no | `apiary-desk.tsx:477-511` renders `DateWindow` per window; labels are `Bloom window N` `488-496` |
| Today marker on a year band | no | no | no | windows are plain date ranges; no year band or marker |
| Source name, stage and nectar per day | no | no | no | windows carry only start/end/active `apiary-plan.ts:167-174`; engine source names `calibrated-livestock.ts:343-370` are never shown |
| Bloom stage on the field card | partial | partial | no | field nectar rows `apiary-desk.tsx:512-546`; the stand card says "Bloom stage: Not published" `field-stand-card.tsx:585-592` |
| Placement bonus preview before a move | no | no | no | placement list only `apiary-desk.tsx:547-564`; `manage_bees` place/move is a generic form |
| Mowing blackout as a visible date | partial | partial | no | blackout chip `apiary-desk.tsx:533-537` and alert `454-476`; `cutBlackoutUntilDay` `observe-views.ts:709-718` |
| Mow dialog warns before confirm | no | partial | no | `mow-forage` catalog action has no bloom warning `action-catalog.ts:279-289` |
| Daily flow shown in harvest and settlement | partial | partial | no | harvest under `manage_bees` (`registry-apiary-harvest.ts:62-235`); no flow chart |
| Season recap of windows used, missed, mown | no | no | no | `season-recap.ts:166` folds apiary into one terminal value |
| Journal alert on window open/close | no | no | no | only the mown blackout is surfaced; bloom notices are engine-side `bees.ts:856` |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- The bloom calendar (`apiary-desk.tsx:477-511`) is a stack of `DateWindow` bars labelled by ordinal; the forage source (dandelion, clover, alfalfa, goldenrod) is in the engine calendar (`calibrated-livestock.ts:343-370`) but never reaches the player.
- Windows are month-granular in the engine but the estimate note is a single muted sentence (`apiary-desk.tsx:498-501`); edges themselves are not labelled.
- No per-day nectar figure and no hives-in-range count; `bloomBonusForField` returns a 1.25 multiplier (`apiary-quality.ts:843-895`) that is only visible indirectly through the forage index.
- The field nectar list shows field id, crop id, a bloom chip and blackout chip (`apiary-desk.tsx:512-546`) but no stage name, no days remaining and no estimate marker.
- Placement is a status list (`apiary-desk.tsx:547-564`); there is no map, no radius ring and no bonus readout, and the Siting tab offers place/move as generic quick actions (`apiary-desk.tsx:806-814`).
- The mow action (`action-catalog.ts:279-289`) is a work-order form with no bloom stage, no blackout length and no affected-hive list; the blackout only appears afterwards in the Bloom tab alert.
- No journal entries when a window opens or closes; no suggestion when a hive sits beside a blooming field.
- The season recap has no apiary section, so "which windows paid" is unanswerable.

## Proposed UX

- Rebuild the Bloom tab around a **year band**: months on the axis, one lane per source (dandelion, clover, alfalfa, goldenrod) from the engine calendar, each window labelled with its source, stage words and `estimate` on month-granular edges; a today marker with `Day 214`.
- **Source list** under the band: each source row shows stage (`flowering`, `past bloom`), days remaining, nectar per day when published, and the hives within range; a row with no hives reads `no hives in range` plus a Move offer.
- **Hive placement card:** a simple map or list with each hive, its distance to the nearest bloom, and a bonus readout that updates as the destination changes; the preview says `outside every open window` before a move is committed, and the window end date sits beside the bonus.
- **Mowing dialog** reached from the field row's Mow button: field, machine, current bloom stage, `mowing now blacks out nectar until day X (N days)` and the affected hives listed; Cancel is the default, and the receipt repeats the window lost, the blackout end and the hives affected until dismissed.
- **Field nectar row** gains stage, days left, an estimate chip, and a `window lost` state after a mow.
- **Honey flow chart** on the Pollination or Forage tab: daily kg with bloom windows shaded behind it.
- **Journal:** one line when a window opens and one when it closes, with the source and the hives covered.
- **Season recap Bloom block:** windows used, missed and mown away, with the nectar attributed to each.
- Empty state: "No bloom sources yet. Plant a nectar crop or establish a wildflower meadow." with the relevant action.

## Data and server needs

- Publish the bloom source name, stage and estimate basis with each calendar window (`calibrated-livestock.ts:343-370` is month-granular; the UI needs the edge uncertainty, not just start/end day).
- Publish per-source nectar per day, or the bloom multiplier actually applied (`apiary-quality.ts:843-895`), so the calendar can show expected flow.
- Publish hives-in-range per bloom source and the placement bonus before/after a move.
- Publish the mow blackout as a structured field event: field, window lost, blackout end, hives affected, so the dialog and receipt can show it before confirm (`observe-views.ts:709-718` already carries `cutBlackoutUntilDay`).
- Publish the daily honey-flow series for the chart.
- Publish a recap aggregate of bloom days, paid windows and mown windows.
- Keep bloom activity, the placement bonus and daily honey gain engine-owned; a nectar blackout stamp on mowing is engine work.

## Accessibility

- Calendar windows are not colour-only: each carries a source label, a pattern and a stage name.
- Stage names are plain words beside the source name; dates are day numbers with month names where the band exists.
- Nectar figures in kg with tabular numerals; estimate edges carry the word, not only a dashed style.
- Reduced motion: the calendar does not slide and the today marker snaps; keyboard users can reach every window cell and hear its window announced.
- At 360 px the band, source list and mowing dialog stack with no horizontal overflow; Mow, Place and Move are 44 px targets.
- Axe clean on the Apiary desk with the mowing dialog open; the window edge's accessible name includes "estimate".

## Player mental model and learnability

- **Prerequisites:** flowers give nectar only while blooming, and bees forage within a radius of the hive.
- **Likely misconception:** "More flowers always means more honey, and mowing is just tidying." Mowing a blooming field removes nectar for the rest of the window; the dialog states the blackout in days and hives.
- **First success:** move a hive beside a blooming field and see daily nectar rise.
- **Teaching order:** bloom stage → window dates → placement bonus → mowing blackout → harvest timing.
- **Safe practice:** Practice mode; mowing is previewed and a first mow during bloom is recoverable by waiting for the next window with the loss shown.

## Usability risks

- **Mowing a blooming field by accident** - prevention: the dialog shows bloom stage and blackout length, defaults to Cancel; recovery: the journal names the lost window and the next one.
- **Trust risk: the calendar looks precise while month-granular** - prevention: label edges as estimates and show the flat-month note in the detail; recovery: the recap compares estimate and actual.
- **The placement bonus is assumed permanent** - prevention: the map shows the window end date; recovery: a move suggestion when it closes.
- **Overlapping windows split foragers invisibly** - prevention: the source list shows hives in range of each window.
- **A hive outside every window has no action beside it** - prevention: the stalled-flow state shows the next window and offers Move; recovery: the source list marks which hives each window covers.
- **A hive placed in range but outside bloom gets no feedback** - prevention: the preview says "outside every open window" before the move; recovery: the map shows the nearest window.

## Emotional experience and pacing

- **Before:** curiosity about the farm's flowering rhythm.
- **During:** focus while matching hives to windows.
- **After:** delight when flow spikes; a clean regret when a mow costs a window.
- **Peak and ending:** the peak is the first hive placed just before peak bloom; the ending is the season calendar with your windows marked used. Remove confusion about why flow stopped.

## Juice and feedback moments

- **Bloom window opens** (level 2): the calendar band fills and the source row wakes; reduced motion: static fill; sound: a soft chime, opt-in.
- **Hive placed beside bloom** (level 2): the placement ring settles and the bonus number counts up to the settled value; reduced motion: final bonus; sound: one bee pass, opt-in.
- **Peak flow day** (level 3, milestone): the honey-flow bar rises above the rest and the hive card glows once; reduced motion: bar only; sound: a warm hum swell, opt-in.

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
- [ ] Hive, destination, field and machine are pickers; no source, field or hive id is a label.
- [ ] The mowing dialog shows bloom stage, blackout days and affected hives before confirm, defaults to Cancel, and the receipt repeats them.
- [ ] The season recap distinguishes windows used, missed and mown away.
- [ ] At 360 px the calendar and source list have no horizontal overflow, and window cells are keyboard reachable.
- [ ] Axe reports no serious or critical violations with the mowing dialog open.

## Core dependencies (out of scope)

- Bloom calendar data, qualifying bloom crops and nectar season fields are engine-owned.
- Bloom active state, the placement bonus and the daily honey-gain path belong to the apiary simulation.
- Stamping a nectar blackout when a blooming crop is mowed is engine work; the UI can only warn until it ships.
- Honey grade and settlement remain engine authority.
