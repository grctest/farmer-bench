# Yield monitor - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/sensor-04-yield-monitor.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the monitor is buyable, field-bound and listed, harvest lots and a variety catalog reach the Crop desk, and a strip-trial table exists, but no surface turns a pass into a yield estimate with a band, the trial table's interval and confidence columns never fill because the engine estimate is dropped at the seam, and the device's only live effect is on pest/weed/stand scouting noise. Nothing in the dashboard names the device: the chip prints the record kind `yield_monitor` and a raw id while the catalog product "Yield monitor" is never rendered (`info-records.ts:28-55`; `info-sensors.ts:60-70`; `field-desk.tsx:1602-1603`). The harvest history does show a settled yield per acre (`crop-desk.tsx:1939-1984`), but nothing marks it settled beside a monitor estimate because no estimate exists.

## What the prompt asks for

- Buy and install a field-bound yield monitor with price, accuracy, install hours and lifetime visible.
- Show a noisy yield estimate with a published error band and confidence word - never false precision or hidden truth.
- Make the estimate change a real decision: a strip-trial read, a harvest-location choice or a variety comparison.
- Price the device honestly in NAV, keep it through the year boundary, and leave canonical yield truth untouched by the device.
- Refuse duplicate or unbound installs without taking cash.
- Guided Farm: a Field sensors chip, a per-pass yield card, a variety comparison, a strip-trial result card with confidence labels, and a harvest-location suggestion.
- Manual: Shop -> Sensors & Information, My sensors, field -> Sensors, strip trials, harvest records, the NAV breakdown.
- AI cockpit: a trace of reading the estimate and comparing varieties without ever citing a hidden number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Monitor discoverable with price, accuracy, hours, lifetime | no | partial | no | No sensors tab in the Shop (`shop-dialog.tsx:17-32`); `buy_sensor` is a generic tool form (`info-economy.ts:275-425`); the catalog row (`info-sensors.ts:60-70`) reaches the client only through `get_sensors` (`info-economy.ts:430-464`) |
| Field-bound install with a unique id | partial | partial | no | Field devices require `field_id` (`info-economy.ts:305-315`) and get a `SEN-...` id (`:385-391`); the chip shows the record kind and raw id, not the product name (`field-desk.tsx:1597-1638`) |
| Duplicate or unbound install refused without cash | partial | partial | no | Engine checks precede `payCash` (`info-economy.ts:305-315`, `:336-358`, `:393-398`); copy is generic "probe" text (`language.ts:202`) |
| Per-pass yield estimate with band and confidence word | no | no | no | No engine path reads `yield_monitor` for yield; the day recap shows settled `bushels` over `acres` with no band (`day-recap-dialog.tsx:238`; `sensing-state.ts:8-14`) |
| Variety comparison with an overlap verdict | no | no | no | The variety table lists catalog traits and a seed premium (`crop-desk.tsx:1086-1180`); per-variety yields are explicitly not published (`season-recap.ts:562-566`) |
| Strip-trial card with interval and confidence | no | partial | no | The table reads record fields (`sensor-plan.ts:504-537`; `info-desk.tsx:2121-2172`), but `toStripTrialState` hard-codes `seasonsObserved: 0` and drops results (`info-records.ts:107-124`) while the engine computes the pooled estimate (`strip-trials.ts:172-234`) |
| Harvest-location suggestion | no | no | no | The only harvest suggestion is "Harvest a field" (`suggestions.ts:123-131`); no ranking or window comparison |
| Estimate changes a decision | no | no | no | Nothing in the dashboard links the monitor to a trial, harvest order or variety choice |
| Persists, expires, counts once in NAV | partial | partial | no | Expiry chip (`field-desk.tsx:1622-1636`); NAV bucket is engine-side (`scoring.ts:362-381`); the Info desk residual sums record fields (`info-desk.tsx:1177-1195`, `:1500-1505`) |
| Canonical yield record separate and visible | partial | yes | no | Harvest lots and season yield history (`harvest-attribution.ts:116-163`; `crop-desk.tsx:1395-1450`, `:1939-1984`); nothing pairs it with a device estimate |
| AI trace cites the estimate and band | no | no | no | Trace entries carry tool names and error codes only (`decision-trace.ts:94-149`; `decision-trace-panel.tsx:348-409`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The monitor has no yield behaviour: the catalog promises "Per-pass yield and stand observations" (`info-sensors.ts:68-69`), but the engine references to `yield_monitor` are the catalog, the state mapping, the residual map and invariant lists (`info-sensors.ts:60-70`, `:272-284`; `info-records.ts:36-38`; `sensing-state.ts:16-35`). Its live effect is pest/weed/stand scouting noise because its catalog kind is `field_sensor` (`info-sensors.ts:230-232`; `field-work.ts:844-859`).
- No pass-yield estimate exists to display. Harvest logs are settled bushels and acres (`sensing-state.ts:8-14`) shown in the day recap (`day-recap-dialog.tsx:238`) and as harvest lots (`harvest-attribution.ts:116-163`), with no band and no monitor attribution.
- The strip-trial table is structurally present but empty of its point: `stripTrialEstimate` computes the pooled mean, 80% interval and a none/low/moderate/high confidence (`strip-trials.ts:172-234`), while the public seam zeroes `seasonsObserved` and omits the result (`info-records.ts:107-124`), so the table prints "not published" (`info-desk.tsx:2156-2167`).
- The variety table shows a static catalog potential (`crop-desk.tsx:1164-1166`) that can be mistaken for a measured estimate; it has no band, no field context and no overlap verdict, and per-variety yields are not published (`season-recap.ts:562-566`).
- No harvest-location ranking exists; the suggestion card only says a field looks ready (`suggestions.ts:123-131`).
- The monitor has no player-facing identity: chips read the record kind and id (`field-desk.tsx:1602-1603`; `info-desk.tsx:1474-1477`), never "Yield monitor".
- No surface labels a number "monitor-backed estimate" or pairs it with the settled harvest value, so the prompt's central honesty distinction is absent.
- The residual NAV line is a record-field sum in the Info desk (`info-desk.tsx:1177-1195`) rather than the sensors NAV bucket (`scoring.ts:362-381`).
- A trial with no replicates has no "confidence: none" label; the table's blank cells read as missing data rather than "needs more years".
- Nothing tracks whether a monitor changed a variety, trial or harvest decision.
- (new) Harvest history publishes a settled yield per acre (`crop-desk.tsx:1951-1979`) without a "settled" label or unit, so it is easy to read as another estimate once a monitor estimate is added.

## Proposed UX

- **Field -> Sensors strip:** a monitor chip with status, install day, life left and a "narrows yield reads" line, consistent with the probe chip.
- **Pass yield card (after harvest):** "Yield estimate 182 bu/ac ± 14 · moderate confidence · monitor-backed" beside the settled line "Settled: 179 bu/ac - 1,240 bu over 6.9 ac", with the estimate visually distinct (dashed border, "estimate" tag) and the settled value never restyled by the device.
- **Variety comparison:** a multi-select of planted varieties in the field; rows with estimate, band and a plain verdict - "no clear difference - bands overlap" or "B looks higher - bands separated" - never a winner when bands overlap.
- **Strip-trial card:** per-year and pooled estimates with an 80% interval, a confidence label (none / low / moderate / high) and a sentence on what would raise it ("2 more years or 3 more replicates"), plus an honest "small sample" note when low.
- **Harvest-location suggestion:** "Harvest field B first - its estimated yield is higher and its window is shorter", with the numbers behind it and a link to the estimate source.
- **Shop -> Sensors & Information:** the monitor card with price, accuracy ("yield-read error ×0.6"), "field device - one field", install hours, lifetime and a details expander; the buy dialog has a field picker, cash before/after, owner hours and the NAV note.
- **Monitor detail:** field, install day, life left, status, catalog accuracy, last estimates and Replace.
- **Primary flow:** harvest -> pass card shows a wide estimate -> suggestion to add a monitor -> field picker -> install receipt -> the next pass card shows a narrower band and a confidence word -> open the variety comparison -> a verdict -> the strip-trial card shows what more data would buy.

## Data and server needs

- A pass-level yield estimate and band, published from the engine with a monitor-backed source field; today no projection exists and `yield_monitor` has no yield consumer.
- Project the strip-trial estimate (`strip-trials.ts:172-234`) through `toStripTrialState` (`info-records.ts:107-124`) instead of zeroing `seasonsObserved`.
- Per-variety, per-field yield estimates with intervals; `season-recap.ts:562-566` currently says they are not published.
- A source or monitor-backed label on harvest records, plus the settled yield beside the estimate.
- Expose `SENSOR_CATALOG` (`info-sensors.ts:34-95`) to the Shop projection.
- Join the residual to the NAV bucket (`scoring.ts:362-381`) instead of the Info desk record sum (`info-desk.tsx:1177-1195`).
- Type `DeskViews.information` (`protocol.ts:2788` is `unknown`).

## Accessibility

- Every estimate pairs a number with a band and a confidence word; the settled harvest value is labelled "settled" and never carries the band.
- Units follow the crop (bu/ac, lb/ac, kg) with tabular figures and the field name beside the number.
- Comparison verdicts are full text sentences, not colour or an arrow alone.
- Charts have text summaries and the strip-trial table has a caption plus a summary of the pooled interval.
- The install dialog traps focus, Escape closes it, focus returns to the Sensors strip, and the receipt is announced.
- At 360 px the comparison table stacks variety by variety without horizontal overflow and every target is 44 px.
- The harvest and trial surfaces are axe-clean for serious/critical violations, and each verdict's accessible name matches its visible text ("No clear difference - bands overlap").
- Reduced motion disables bar animations; the numbers and bands remain.

## Player mental model and learnability

- **Prerequisites:** the student knows yield is measured per field and that varieties can differ.
- **Likely misconception:** the monitor reveals true yield. The honesty note and the band on every estimate must say otherwise, and the settled record must sit beside it.
- **First success:** install on one field, read one pass with its band, then compare two varieties and get a verdict.
- **Teaching order:** the pass estimate, the band, the variety comparison, then strip-trial confidence.
- **Safe practice:** comparisons are non-committal, and the canonical harvest record stays separate from the device estimate.

## Usability risks

- **Reading overlapping bands as a winner** - prevention: the plain verdict "no clear difference - bands overlap"; recovery: an explanation of what would separate them.
- **Installing on no field** - prevention: the picker explains the one-field binding; recovery: choose a field.
- **Installing a duplicate monitor** - prevention: the picker shows the existing one; recovery: no cash taken.
- **Treating a strip trial as conclusive with no replicates** - prevention: confidence "none - 0 of 3 years complete" with what is needed; recovery: wait for more years.
- **A missing pass estimate read as zero yield** - prevention: "no estimate yet" until a pass is recorded; recovery: the canonical harvest record stays visible.
- **The monitor estimate mistaken for the settled harvest yield** - prevention: "monitor-backed estimate" on every card; recovery: the harvest record shows the settled value.

## Emotional experience and pacing

- **Before:** curiosity - "my own numbers".
- **During:** analytical satisfaction comparing varieties side by side.
- **After:** better harvest choices and humility about noise.
- **Peak and ending:** a separated variety comparison is the peak; the pooled strip-trial result is the ending. Remove false confidence.

## Juice and feedback moments

- **Pass yield** (level 2, Guided): the estimate counts in with its band drawn around it; reduced motion: final values; sound: combine rumble, opt-in. Manual stays level 1 with a static estimate.
- **Variety verdict** (level 1): the verdict line resolves to "bands overlap" or "B looks higher"; reduced motion: same; sound: none.
- **Strip trial pooled** (level 3, earned milestone in Guided): the interval tightens across years; reduced motion: final values; sound: none. The AI cockpit stays level 0.

## Open questions

- Will students read "bands overlap" as "no difference" or as "maybe a difference"?
- How many passes before an estimate feels usable?
- Should the monitor ever influence the sale, or only next year's plan?

## Acceptance criteria

- [ ] A student can buy, install and read a monitor without reading JSON or a tool name.
- [ ] Yield is always an estimate with a band; hidden truth is never shown, and the settled harvest value is labelled.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] The estimate changes a real variety, strip-trial or harvest decision.
- [ ] The purchase posts once, persists through the year boundary and is counted once in NAV.
- [ ] The canonical yield record is unaffected by the device.
- [ ] No raw tool name, JSON or sensor id appears on the shop, harvest or comparison surface; the device is named "Yield monitor".
- [ ] Every estimate is a number with a band and a confidence word; a missing estimate is stated, not zero.
- [ ] The install field is a picker; a duplicate install is refused without cash taken.
- [ ] The variety verdict is plain text and never implies a winner when bands overlap.
- [ ] A test names the honesty behaviour: the monitor never renders the hidden yield draw and the canonical harvest record is unchanged by it.

## Core dependencies (out of scope)

- Hidden yield draws, noise multipliers, strip-trial statistics and residual valuation are engine-owned; the UI displays only published estimates and bands.
- Sensor catalog rows are content; the UI reads them.
- Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it.
- Variety-level yield estimates and monitor-backed pass reads require engine and projection work before any card can be honest.
