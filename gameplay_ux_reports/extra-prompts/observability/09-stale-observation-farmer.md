# Field imagery freshness and confidence - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/observability/09-stale-observation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine already dates every imagery reading, computes freshness on the correct boundary and raises alerts that name the refresh tool, but the dashboard has no imagery surface at all; only sensor expiry rows on the field desk approximate the experience.

## What the prompt asks for

- Every imagery reading shows when it was taken and the day it stops being valid.
- A reading is stale only after its valid-until day - never before and never only on that exact day.
- A stale or unusable reading names the tool that refreshes it or applies its prescription.
- An installed sensor's noise level is reflected in the reading's confidence, not hidden.
- A fresh reading still supports the prescription action it was bought for.
- A field with no reading says so instead of showing an empty chart.
- The Field Imagery card lives on the field drawer with a freshness badge, valid-until line, prescription button, sensor confidence meter and an inbox alert.
- A field-map overlay dims fields whose latest reading is stale.
- Manual has an imagery order form with field picker and revisit band, a prescription form, and a sensor picker of installed sensors.
- The AI job view lists each reading's ordered day, valid-until day, freshness, sensor, confidence and the named refresh or apply tool.
- The order preview shows cost, days to capture and the implied valid-until day; the order button reads "Order scan - $85, valid to day 134".
- A receipt keeps the old dates visible until the new reading lands.
- Dismissing the alert hides it until the next expiry, never the reading.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reading shows ordered and valid-until day | no | partial | no | The engine stores `orderedDay`, `validUntilDay` and `validUntilYearIndex` (`src/farmbench/engine/imagery.ts:68-81`) and `get_imagery_status` publishes `expiresAt`/`daysToExpiry` (`src/farmbench/tools/registry/imagery.ts:88-96`); the dashboard renders none of it - no imagery component exists outside a sensor regex (`water-plan.ts:841`) |
| Stale only after valid-until | partial | partial | no | The engine is correct: fresh is `<=` the expiry day (`info-state.ts:329-339`, `imageryFresh` `imagery.ts:95-101`) while the alert marks stale only at `days < 0` (`imagery.ts:370-381`); sensor rows follow the same arithmetic (`sensor-plan.ts:134-141,153`) |
| Stale reading names the next tool | partial | partial | no | `imageryAlerts` always sets `enablingTool: 'order_imagery'` (`imagery.ts:348-381`); a stale alert appears in the journal with that chip (`journal-panel.tsx:485-542`) but not beside the reading |
| Sensor noise reaches confidence | partial | partial | no | Sensor rows show `noise ×N` (`field-desk.tsx:1611-1615`, `selected-entity.tsx:155-158`); water desk has a confidence panel (`water-desk.tsx:1712-1763`); no imagery confidence exists |
| Fresh reading supports prescription | no | partial | no | `apply_imagery_prescription` rejects an expired reading with a reason (`imagery.ts:279`); the tool is reachable only through the generic tool index (`tool-index-dialog.tsx:20-60`), with no card or preview |
| No-reading empty state | no | no | no | No imagery card exists to hold one |
| Imagery card on the field drawer | no | no | no | Field desk shows sensors only (`field-desk.tsx:1583-1671`) |
| Field-map stale overlay | no | no | no | The board has no imagery or stale signal (`farm-board.tsx:126-195,481-585`) |
| Order form with revisit band | no | no | no | No imagery action is in the action catalog; the tool is only in the generic list |
| Confidence meter | no | no | no | No meter component bound to imagery |
| AI job view of readings | no | no | no | The AI screen has no imagery view |
| Preview and receipt | no | no | no | No imagery preview or receipt exists |

Legend: yes = the mode has a working surface for this; partial = raw data or a generic form exists but not the described experience; no = nothing renders it.

## Gaps

- No imagery card, badge, prescription panel, confidence meter or order form exists in `src/_astro/src`; the only mention is the `imagery` alternative inside a sensor-kind regex (`water-plan.ts:841`).
- `src/_astro/src/components/game/field-desk.tsx:1583-1671` shows sensor status, last read, noise and expiry, but never an imagery reading's dates, confidence or prescription.
- `src/_astro/src/components/game/farm-board.tsx:126-195` says "expired" for a field sensor but has no imagery staleness overlay.
- `src/farmbench/tools/registry/imagery.ts:75-105` returns a rich status (orders, expiry, days, fresh, advice, stale and expiring alerts) that no screen consumes.
- Sensor expiry is computed client-side from record fields (`sensor-plan.ts:82-160`); imagery would need the same discipline or an engine-published view.
- No revisit band or order preview is exposed anywhere; the tool's own inputs are the only source.
- The stale alert is a generic alert row: dismiss hides nothing persistently and there is no "until next expiry" state.

## Proposed UX

- **Field Imagery card** on the field drawer, above Sensors: thumbnail strip (procedural CSS like the map, no art dependency), field and crop, "Taken day 120 - valid until day 127", a freshness badge (Fresh / Expiring today / Stale with day count), and a confidence chip.
- **Freshness badge:** icon plus word plus day count. On the exact valid-until day it reads "Expires today", not "Stale"; the day after it reads "Stale - 2 days past valid-until".
- **Prescription panel:** what the reading supports ("Variable-rate irrigation: 3 zones"), expected effect, cost and the apply button; disabled with a plain reason and a refresh shortcut when the reading is stale.
- **Confidence meter:** a labelled bar - High / Medium / Low - with the sensor's noise in words ("probe noise ×1.8 - readings can swing 8%") and a link to a better sensor.
- **Sensor picker** in the order form: installed sensors with noise and cost per scan, never free text.
- **Revisit band:** bounded options ("3 days - $60, valid to day 130", "7 days - $85, valid to day 134") that default to the shortest useful band.
- **Order button:** "Order scan - $85, valid to day 134" so price and expiry are read together.
- **Receipt:** after ordering, the new taken and valid-until days, sensor, confidence and cost, with the old reading's dates still visible until the new one lands.
- **Stale overlay:** a field on the map with a stale latest reading gets a dimmed hatch and a "stale scan" chip, tapping through to the card.
- **Empty state:** "No imagery for this field. Order a scan to see crop stress and prescriptions." with the order action.
- **Primary flow:** badge -> card -> dates and confidence -> apply or refresh -> preview -> receipt -> alert clears.
- **Manual:** the imagery order form with field picker, revisit band, sensor picker, and the prescription form; raw tool output stays behind a details disclosure.
- **AI cockpit:** a readings table - field, ordered day, valid-until, freshness, sensor, confidence, named tool - and the alert state.

## Data and server needs

- Publish a typed imagery view from `get_imagery_status` (`imagery.ts:75-105`) - orders with field, product, ordered date, valid-until date, freshness, confidence, advice and alerts - rather than only in the tool result.
- Keep the date arithmetic in the engine (`imageryExpiry`, `imageryFresh`, `imageryDaysToExpiry` - `imagery.ts:86-108`); the UI must not re-derive the boundary.
- Expose the revisit bands and their cost/valid-until implications from the catalog.
- Expose installed sensors with noise and cost for the sensor picker.
- Carry the imagery alert's enabling tool and expiry through the inbox so dismiss can be scoped to the next expiry.

## Accessibility

- The card and its actions are keyboard reachable; the field picker supports typed search.
- Freshness and confidence use icon plus text plus number, never colour alone.
- Dates and day counts use tabular figures.
- Reduced motion removes the thumbnail cross-fade; the new reading simply appears.
- "Revisit band" is explained as "how long this scan stays useful" on first use.
- At 360 px the card stacks thumbnail, dates, badge and actions in one column with no horizontal overflow, and the prescription and refresh buttons keep 44 px targets.
- With the confidence meter present, axe should be clean and the badge's accessible name should read "Stale - 2 days past valid-until", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the player knows a reading can go out of date and that sensors vary in quality.
- **Likely misconception:** "A scan is good forever." The valid-until line and the stale badge teach that imagery has a short life, and the revisit band explains why.
- **First success:** refreshing an expired scan and applying the prescription it unlocks.
- **Teaching order:** fresh reading -> valid-until date -> stale alert -> refresh -> confidence -> sensor choice.
- **Safe practice:** practice mode; ordering a scan costs in-game money but never changes the field.

## Usability risks

- **A stale reading is used as if fresh** - prevention: the badge and a disabled prescription explain the expiry; recovery: refresh from the card.
- **The stale alert fires too late or too early** - prevention: the valid-until day is always visible and the boundary is the engine's; recovery: the alert history shows when it fired and why.
- **Low confidence looks like a precise number** - prevention: the meter is qualitative plus a plain explanation; recovery: inspect the sensor and rescan.
- **Trust risk: a prescription is applied from a noisy reading** - prevention: a warning and a better-sensor suggestion before applying; recovery: the field history shows the outcome.
- **A missing sensor reads as low confidence** - prevention: the meter says "sensor not installed", never "Low", and links the sensor shop; recovery: install and rescan.
- **Dismissing the alert hides the reading** - prevention: dismiss hides only the alert until the next expiry while the card keeps its stale badge; recovery: the inbox history re-shows it.

## Emotional experience and pacing

- **Before:** the slight uncertainty of holding old information.
- **During:** clarity - dates, confidence and one next action.
- **After:** confidence when the reading is fresh; patience when it is not.
- **Peak and ending:** the peak is spotting a stale scan before a wasted spray; the ending is the field drawer with a fresh reading and a clean alert list. Remove the fear of acting on old data.

## Juice and feedback moments

- **Fresh scan arrives** (level 2): the thumbnail settles in and the dates tick to their final values; reduced motion: instant values; sound: soft shutter, opt-in.
- **Stale alert** (level 2): the badge flips with a calm amber note; reduced motion: static badge; sound: none.
- **Prescription applied** (level 3): the field overlay updates and the reading stamps "used"; reduced motion: static stamp; sound: quiet chime, opt-in.

## Open questions

- How long should imagery stay valid for a student to still remember why they ordered it?
- Should confidence be a word, a number, or both?
- Is a dimmed map overlay enough to notice staleness, or does every field need an inbox alert?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its ordered day and valid-until day.
- [ ] A reading is flagged stale only after its valid-until day, never before or only on that day.
- [ ] A stale or unusable reading names the refresh or prescription tool.
- [ ] Sensor noise reaches the reading's confidence for an installed sensor.
- [ ] A field with no reading shows an order action instead of an empty chart.
- [ ] Applying a prescription from a low-confidence reading warns first.
- [ ] Field and sensor are pickers from the served context; the revisit band is bounded, defaulted, and previews its cost and valid-until day.
- [ ] After ordering, a receipt shows the new taken and valid-until days, the sensor, the confidence and the cost.
- [ ] A missing sensor reads "sensor not installed", not "low confidence", and links to the sensor shop.
- [ ] At 360 px the imagery card has no horizontal overflow and its actions keep 44 px targets.
- [ ] Axe reports no serious or critical violations; freshness and confidence are readable as text, not colour alone.

## Core dependencies (out of scope)

- Validity arithmetic and the comparison boundary are engine-owned.
- Imagery order bands, revisit timing and the alert filter are engine simulation.
- Sensor noise and confidence are engine model outputs.
- If a stale alert never names an enabling tool, that is an engine observation fix, not a UI guess.
