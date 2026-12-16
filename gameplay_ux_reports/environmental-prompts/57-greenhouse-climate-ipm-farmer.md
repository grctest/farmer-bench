# Greenhouse climate and IPM - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a Greenhouse houses card on the Field desk already shows mode, setpoint, humidity against target, disease factor, degree-hours and sticky/release counts, but the 78% mould threshold, energy rate, mode preview, scouting sample language, release dialog and nightly receipt are absent, and a short-cash heating night is silently not heated.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/57-greenhouse-climate-ipm-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 223 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The house card shows mode, inside humidity with the 78% threshold, controller status… | UNEXPECTED FAIL | Error: the greenhouse profile is published · expect(received).toBeDefined() · Received: undefined · 75 \| Record<string, unknown> (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-57-g-8c75c--and-tonight-s-energy-rate-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-57-g-8c75c--and-tonight-s-energy-rate-/error-context.md) |
| A mode change previews its humidity and energy effect as estimates and posts a settled… | gap holds | gap: there is no mode preview with humidity/energy estimates and no settled nightly receipt - the per-mode blend formula and energy factor are engine-side only (greenhouse-climate.ts:291-307,448-469); the night energy charge fails open when cash is short (G2) and the base structure energy is charged on top of the climate energy (G3) [assertion: Error: expect(locator).toBeVisible() failed] |
| Scouting shows a range labeled as a sample, and a release reduces pest pressure with… | gap holds | gap: scouting is a bare integer with no range, "sample" note or cost, and a release is a count with no species picker, stock, cost or pressure reduction (field-desk.tsx:410-412; greenhouse-climate.ts:527-609); a release is priced on whole-field acres (G7) and scouting is free when cash is short (L3) [assertion: Error: expect(locator).toBeVisible() failed] |
| A short-cash heating night is reported honestly on the receipt, never silently absorbed | gap holds | gap: chargeGreenhouseEnergy silently returns the unchanged state when cash is short, so the house does not heat and nothing says so - there is no receipt line (greenhouse-climate.ts:310-320; G2) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forged or invalid mode arguments are refused with a plain reason | gap holds | gap: there is no mode-change form in the desk, so an invalid mode argument is never refused in the player surface - the engine validates it only behind the generic specialist form (greenhouse-climate.ts:167-213) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool argument appears; the mode is a labelled three-way control and the release… | gap holds | gap: there is no three-way mode control and no release dialog with a species picker and bounded count - the only mode input is a raw field in the generic form [assertion: Error: expect(locator).toBeVisible() failed] |
| Each mode option shows its humidity, temperature and energy estimate before it is set | gap holds | gap: mode options carry no per-option humidity, temperature and energy estimates - only a mode badge after the fact; the engine energy is 400 vent / 2,400 heat / 800 closed cents scaled by weather (stage 1/2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The night ends in a receipt with settled energy, mould hours and degree-hours, and a… | gap holds | gap: there is no nightly receipt with settled energy, mould hours and degree-hours - the card shows only running totals (field-desk.tsx:348-437), and the degree-hour accumulator never resets so the heat-carry pressure saturates (G1) [assertion: Error: expect(locator).toBeVisible() failed] |
| Every number carries a unit and the 78% threshold is a labelled line plus a number; a… | gap holds | gap: the gauge measures against the player target, not the engine 78% mould threshold, so the threshold is never drawn - and a short-cash night has no receipt line (greenhouse-climate.ts:28; G2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the closed-house damp night and asserts the humidity path and vent option… | gap holds | gap: there is no humidity path chart and no vent option, so a closed-house damp night cannot be shown - the night really does blend outside RH and can drift past 78% (stage 3), but no path or hours-above count is published [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The house card shows mode, inside humidity with the 78% threshold, controller status…` fails before its gap marker: Error: the greenhouse profile is published · expect(received).toBeDefined() · Received: undefined · 75 | Record<string, unknown>.



### Notes

- `get_protected_structure_status` does publish `profiles: PROTECTED_STRUCTURES` including `greenhouse` (crop-animal-expansion.ts:245), but `profiles` is a nested object and is dropped from `details` (sessions/manager.ts:337-350), so `profiles['greenhouse']` is `undefined` and the covered-acres and energy-rate assertions never run.
<!-- test-run-evidence:end -->

## What the prompt asks for

- One house card: mode, inside temperature and humidity, controller state, the mould threshold and tonight's energy rate.
- A mode change that shows how it moves humidity, temperature and energy before it is confirmed.
- A Night that integrates outside air into the house, can drift humidity past the 78% mould threshold and carries degree-hours into quality.
- Scouting that is honestly noisy, a beneficial release that lowers pressure, and an alert when pest count is high.
- An honest energy bill on the shared Night pass with a receipt; a short-cash night shown as a real constraint, not silently waived.
- Forged or impossible mode arguments refused with a reason.
- Accessibility: units and tabular figures, threshold as labelled line plus number, icon + text states, a text summary for the chart, 360 px stacking, axe-clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House card: mode, temperature, humidity, threshold, controller, energy rate | partial | partial | partial | `GreenhouseBoard` (`field-desk.tsx:348-437`) prints the field id, mode badge, setpoint, a humidity gauge against `targetHumidityPct`, disease factor, degree-hours, sticky count and releases, fed by `greenhouseHouses` (`field-desk.tsx:280-346`); no inside temperature, no 78% line, no energy rate, no fault |
| Mode change with a preview | no | partial | partial | `manage_greenhouse` exists (`registry/greenhouse.ts:44-285`) and validates mode, setpoint and target (`greenhouse-climate.ts:167-213`), but the dashboard form is the generic specialist surface (`action-catalog.ts:2634-2670`) |
| Night humidity blend and degree-hours | partial | partial | partial | `advanceGreenhouseNight` blends outside air and accumulates degree-hours (`greenhouse-climate.ts:390-495`); humidity and degree-hours are published on the field (`observe-views.ts:3720-3742`) with no path, no hours-above-threshold and no receipt |
| Scout with honest noise | partial | partial | partial | `scoutGreenhouse` draws a noisy count and charges $10 (`greenhouse-climate.ts:527-570`); the card shows only the bare count (`field-desk.tsx:410-412`), with no range, sample note or cost |
| Release beneficials | partial | partial | partial | `releaseGreenhouseBeneficials` and the engine release seam exist (`greenhouse-climate.ts:571-609`; `registry/greenhouse.ts:130-215`); the card shows a release count with no species picker, cost or pressure reduction |
| Energy bill with receipt and short-cash honesty | no | no | no | Modes cost 400/2400/800 cents (`greenhouse-climate.ts:20-26`) and `chargeGreenhouseEnergy` silently returns the state when cash is short (`:310-320`); no receipt line exists |
| Controller fault shown | partial | partial | partial | Faults are generated and alerted (`greenhouse-climate.ts:390-430,665-723`) and reported by `manage_greenhouse action=status` (`registry/greenhouse.ts:240-260`), but the field observation omits `fault` (`observe-views.ts:3720-3742`) |
| Forged or impossible mode refused | partial | partial | partial | The engine refuses invalid modes and faulted modes (`greenhouse-climate.ts:167-213`); the generic form is a raw field, not a labelled three-way control |
| Empty state and teaching | no | no | no | `GreenhouseBoard` returns `null` when no house exists (`field-desk.tsx:353-354`) |
| Accessibility: chart text summary, names match | partial | partial | partial | `MetricGauge` gives `aria-valuetext` (`game-ui.tsx:136-196`); there is no chart, no text summary and no receipt |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The card is one of many sections on a 1,700-line Field desk (`field-desk.tsx:1446`); there is no dedicated Greenhouse home or empty state, and `GreenhouseBoard` renders nothing when no house exists (`:353-354`).
- The gauge measures humidity against the player's target, not against the engine's `MOLD_HUMIDITY_THRESHOLD = 78` (`greenhouse-climate.ts:28`), so the number that actually drives disease is never drawn.
- No mode preview: the per-mode blend formula (`greenhouse-climate.ts:448-469`) and energy factor (`:291-307`) are engine-side only; the player sees a mode badge after the fact.
- No nightly receipt: the Night posts `Greenhouse energy: <field>` to the ledger (`greenhouse-climate.ts:454-460`) and accumulates degree-hours (`:469`), but the card shows only running totals.
- Short-cash heating is silent by construction: `chargeGreenhouseEnergy` returns the unchanged state when cash is below the charge (`:310-320`), so the house does not heat and nothing says so.
- The fault is real but invisible on the desk: `greenhouseAlerts` names it (`:665-723`) and the tool status reports it (`registry/greenhouse.ts:240-260`), while `observe-views.ts:3720-3742` publishes no `fault`.
- Scouting lacks its own truth: the count is a noisy sample of degree-hour pressure (`greenhouse-climate.ts:545-560`) yet the card prints it as a plain integer with no "sample" note.
- Release has no deal: species compatibility, stock, cost and expected pressure drop live in `beneficials.ts` and the tool (`registry/greenhouse.ts:130-215`) but not in the UI.

## Proposed UX

- Promote the board to a **Greenhouse card** with a header strip and a house detail: `GH-1 · Vent`, inside `24 °C / 82% RH`, a gauge with two labelled lines - `target 70%` and `mould 78%` - and the hours above the mould line shaded, plus a controller chip (`controller ok` or `fault: vent sensor - Service $25`) and `Energy 12 ¢/kWh tonight · est. $0.48`.
- **Mode dial:** a segmented three-way control (Vent / Heat / Closed) with one consequence line each; a Preview panel shows per-mode humidity drift, temperature and energy estimate side by side, all tagged `est.`, before Confirm. A faulted mode is disabled with its reason beside it.
- **Humidity path:** a small static line chart of the night against the 78% line, with the hours above threshold shaded and a text summary ("11 hours above 78%") as the chart's accessible name.
- **Scouting card:** `18-26 whitefly (sample)`, with "a sample, not a count" always visible, the $10 cost, and a Scout button disabled with "cards checked 2 days ago" when inside the 3-day cooldown (`greenhouse-climate.ts:536-543`).
- **Release dialog:** species picker limited to compatible beneficials, count bounded to stock and defaulted to the recommended rate, the cost, and the expected pressure reduction tagged `est.`; the button reads "No beneficials in stock - order" when empty.
- **Nightly receipt** inside the card: energy charged (settled), mould hours above 78%, degree-hours gained, pest pressure delta and a quality marker on a heat night; a short-cash night prints `Not heated: cash short` with the finance link, never a zero bill.
- **Empty state:** "No greenhouse yet. Enable the climate controller on a structure to start."
- **Primary flow:** house card -> read mode, humidity, threshold, energy -> open the dial -> compare the three mode previews -> confirm -> read the morning receipt -> scout -> release if pressured.

## Data and server needs

- Extend the greenhouse field observation with `fault`, `insideTempC`, `energyRateCentsPerKwh`, `lastNightEnergyCents`, `mouldHours`, `pestPressure` and `lastScoutYearIndex/Day` (`observe-views.ts:3720-3742`; the values exist on the climate seam or in the Night charge, `greenhouse-climate.ts:390-495`).
- Add an engine mode-preview projection: per mode, tonight's expected humidity, temperature and energy from the same blend and energy-factor functions (`greenhouse-climate.ts:291-307,448-469`), labelled estimate.
- Publish a Night receipt per house: energy charged, degree-hours delta, mould hours, pest delta and a short-cash flag (from the charge path, `:310-320,454-460`).
- Publish the scouting result as a range with the sample basis and the pressure band, not a bare count (`:545-560`).
- Expose beneficial stock and cost for the release picker (`engine/beneficials.ts`, used at `registry/greenhouse.ts:130-215`).
- Add curated `manage_greenhouse` inputs: a mode enum, bounded setpoint 2-40 °C, bounded target humidity 30-95%, a species picker and a Scout verb (`action-catalog.ts:2073-2183`).
- Provide the humidity-path series or at least the hours-above-threshold count so the chart has an engine source, never a client recomputation.

## Accessibility

- Mode and pest states are icon + text; the mode chip's accessible name matches its visible word.
- Humidity and temperature use units and tabular figures; the 78% threshold is a labelled line plus a number, and the chart's accessible name is its text summary.
- Keyboard path: Greenhouse card -> mode dial -> preview -> confirm -> nightly receipt, with focus returned to the card; Escape closes the dialog.
- Reduced motion: the humidity path draws statically and the receipt appears settled; no value depends on animation.
- At 360 px the mode preview and humidity path stack vertically with no horizontal overflow; the segmented control and release stepper are 44 px.
- Axe reports no serious or critical violations on the greenhouse card with the mode dialog open.

## Player mental model and learnability

- **Prerequisites:** plants need warmth and air, and damp enclosed spaces grow mould.
- **Likely misconception:** "closed always means warmer and better" - the humidity path shows a closed house trapping moisture on a damp night, and the preview shows the trade-off before the choice.
- **First success:** venting on a damp night and watching the mould hours fall on the receipt.
- **Teaching order:** mode -> humidity -> mould threshold -> energy cost -> scouting -> beneficial release -> heat carry, with the degree-hours-to-quality link revealed only on the first heat night.
- **Safe practice:** practice mode with a guaranteed damp night and a free heating budget so both the vent and the heat paths can be seen without cash fear.

## Usability risks

- **The scout count is read as an exact count** - prevention: always show the range and the word "sample"; recovery: a second sample after the cooldown.
- **The energy estimate is trusted over the bill** - prevention: every preview number is tagged estimate and the receipt is tagged settled; recovery: the receipt history.
- **A closed house is assumed safe because it is warm** - prevention: the humidity path and mould hours sit beside the temperature; recovery: the alert with the vent option.
- **A short-cash night is assumed to have heated** - prevention: the receipt says `Not heated: cash short` plainly; recovery: the finance action link.
- **The mode preview is read as the bill** - prevention: estimate tags on every preview cell; recovery: the settled receipt.
- **A release with no stock leaves the button inert** - prevention: the count is bounded to stock and the label says `No beneficials in stock - order`; recovery: the order link.
- **Trust risk: target humidity is confused with the mould line** - prevention: two distinctly labelled lines (target 70%, mould 78%) with different treatments; recovery: the hours-above count.

## Emotional experience and pacing

- **Before:** custodial care - a small world to keep healthy.
- **During:** a gentle juggle between warm, dry and affordable, with a real pinch when cash and climate conflict.
- **After:** pride when the receipt shows a healthy night cheaply, and a fair lesson when it does not.
- **Peak and ending:** the peak is the first night a vent decision prevents a mould outbreak; the ending is the receipt. Remove tedium: one mode choice per night, not a minute-by-minute thermostat.

## Juice and feedback moments

- **Humidity path crosses the threshold** (level 1): the shaded region appears with the hours count; reduced motion: static; sound: none.
- **Nightly receipt** (level 2): energy, mould hours and degree-hours settle in order; reduced motion: all at once; sound: none.
- **Beneficial release** (level 2): the pressure indicator steps down and the species chip appears on the house; reduced motion: final chip; sound: one soft insect hum, opt-in.
- **Heat-night quality marker** (level 3, first heat night only): the crop quality line gets a small up or down marker; reduced motion: static marker; sound: none.

## Open questions

- Is the three-mode dial enough, or do students want a vent percentage?
- How noisy should scouting be before it stops feeling useful and starts feeling random?
- Should the energy bill be shown per night or as a running month total?
- Does the degree-hours-to-quality link need its own screen to be understood?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The house card shows mode, inside humidity with the 78% threshold, controller status and tonight's energy rate.
- [ ] A mode change previews its humidity and energy effect as estimates and posts a settled night receipt.
- [ ] Scouting shows a range labelled as a sample, and a release reduces pest pressure with its cost shown.
- [ ] A short-cash heating night is reported honestly on the receipt, never silently absorbed.
- [ ] Forged or invalid mode arguments are refused with a plain reason.
- [ ] No raw tool argument appears; the mode is a labelled three-way control and the release species is a picker with a bounded count.
- [ ] Each mode option shows its humidity, temperature and energy estimate before it is set.
- [ ] The night ends in a receipt with settled energy, mould hours and degree-hours, and a short-cash night says it did not heat.
- [ ] Every number carries a unit and the 78% threshold is a labelled line plus a number.
- [ ] A test names the closed-house damp night and asserts the humidity path and vent option render.

## Core dependencies (out of scope)

- Humidity blending, disease factors, degree-hours and the energy charge are engine computation; the UI displays them and never recomputes them.
- Whether the climate seam is created and advanced from state, and whether outside weather is consumed, is engine behavior; the UI reports the settled night.
- Beneficial suppression and pest pressure are engine systems; the UI shows the sample and the result.
- Energy pricing and the shared Night pass ordering are engine systems; the UI shows what was charged.
