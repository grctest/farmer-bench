# Greenhouse climate and IPM - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Field desk now renders a house card per protected field with mode, setpoint, humidity against the controller target, disease factor, degree-hours, sticky count, release count and a `manage_greenhouse` button, but the mode dial with preview, the humidity path and mould-hours clock, the nightly energy receipt, the release dialog, the fault/energy-rate display and the short-cash honesty the prompt asks for are still absent.

## What the prompt asks for

- One house card per protected structure: mode (vent/heat/closed), inside temperature and humidity, the 78% mould threshold, controller status and tonight's energy rate.
- A mode dial whose preview shows the humidity, temperature and energy effect of each mode before confirmation, all labeled estimates.
- A night humidity path against the 78% line with the hours above threshold shaded and counted.
- Noisy sticky-card scouting shown as a range, always labeled a sample, with a stale state when no crew scouted.
- A beneficial release dialog with species, count, cost and an estimated pressure reduction.
- A settled nightly receipt: energy charged, degree-hours, mould hours and the pest-pressure delta.
- A short-cash night reported as a real constraint ("will not heat unless you free cash"), never silently absorbed.
- Forged or invalid mode arguments refused with a plain reason, and every refusal kept in the journal.
- Warnings for humidity above threshold, high pest count, high energy rate and short cash.
- An empty state ("No greenhouse yet. Enable the climate controller on a structure to start.") and glossary entries for relative humidity, degree-hours and beneficials.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House card: mode, inside temp, humidity, 78% threshold, controller status, energy rate | partial | partial | partial | Card `field-desk.tsx:313-402`; projection `observe-views.ts:3141-3163`; shape `observe.ts:1233-1243`; status action `greenhouse.ts:215-278` |
| Mode dial with humidity/energy preview | no | partial | no | `setGreenhouseClimate` `greenhouse-climate.ts:167-212`; energy factor `greenhouse-climate.ts:292-307`; the guided climate form shows 24 of 484 schema fields (`action-catalog.ts:1252-1256`), so `mode` is hidden |
| Humidity path and mould-hours clock | no | no | no | Night blend `greenhouse-climate.ts:390-495`; only a binary humidity alert `greenhouse-climate.ts:682-689` |
| Nightly receipt: energy, degree-hours, mould hours, pest delta | no | no | no | Energy posting `greenhouse-climate.ts:310-330`, `greenhouse-climate.ts:454-462`; the day recap shows only a cash delta and alert count `feedback.ts:76-101` |
| Sticky-card scouting as a sample with freshness | partial | partial | partial | `scoutGreenhouse` `greenhouse-climate.ts:527-568`; bare count `field-desk.tsx:375-377`; `lastScoutDay` is not projected `observe.ts:1233-1243` |
| Beneficial release with species, cost, expected effect | partial | partial | partial | Count only `field-desk.tsx:378-380`; release path `greenhouse.ts:127-214`; pest desk release records `pest-desk.tsx:145`, `pest-desk.tsx:582-598` |
| Short-cash night stated honestly | no | no | no | Charge skipped `greenhouse-climate.ts:317`, but heat is still applied `greenhouse-climate.ts:434-440`, `greenhouse-climate.ts:469` |
| Controller fault with repair verb | no | partial | partial | Fault state `greenhouse-climate.ts:35-39`, `greenhouse-climate.ts:179-191`; alerts `greenhouse-climate.ts:690-699`; absent from `observe.ts:1233-1243`; status shows it `greenhouse.ts:234` |
| Invalid mode refused with a plain reason | no | partial | partial | Engine codes `greenhouse-climate.ts:176-201`; tool `greenhouse.ts:89-111`; no greenhouse code text in `language.ts`, generic fallback `language.ts:104-111` |
| Warnings: humidity, pest, energy rate, short cash | partial | no | partial | `greenhouseAlerts` `greenhouse-climate.ts:665-723`; the office shows six alerts `office-dialog.tsx:415`; status alert ids `greenhouse.ts:268` |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- The humidity gauge is drawn against the wrong line: `MetricGauge` runs 0-100 and the warning tone comes from the controller target (`field-desk.tsx:341-359`, `game-ui.tsx:116-153`), while the mould threshold is 78 (`greenhouse-climate.ts:28`) and the target defaults to 70 (`observe-views.ts:3148-3149`). At target 90 the card is calm at 85% though the house is above the mould line; at target 70 it warns at 71% though it is not.
- The observation publishes no inside temperature, controller fault, energy rate or estimate, mould hours, last scout day or release detail (`observe.ts:1233-1243`), so the card cannot show four of the prompt's header facts; `enablingTool` is collected into `GreenhouseHouse` (`field-desk.tsx:255`, `field-desk.tsx:305-307`) and never rendered.
- Sticky cards are presented as a certainty ("18 sticky traps", `field-desk.tsx:375-377`) even though scouting is noisy (`greenhouse-climate.ts:542-550`) and capped at 40 (`greenhouse-climate.ts:29`); there is no range, sample label, read day or stale state, although `lastScoutDay` exists in state (`greenhouse-climate.ts:130-131`, `greenhouse-climate.ts:535-540`).
- Beneficial releases are a bare count (`field-desk.tsx:378-380`): no species, cost, days remaining or expected suppression, even though the release records exist (`greenhouse-climate.ts:498-524`).
- The `manage_greenhouse` button (`field-desk.tsx:382-395`) opens the generic specialist form in the guided action dialog, which lists only the first 24 of the tool's 484 schema properties (`action-catalog.ts:1252-1256`; `docs/reference/tools/field-work-30.json`), so `mode`, `setpointC`, `targetHumidityPct` and `beneficialId` are unreachable without the raw JSON editor; the pre-filled `field_id` is submitted (`GameScreen.tsx:380-395`) but never displayed.
- No mode preview: the climate action's preview reports only "Would change: fields" from the dry run (`action-dialog.tsx:268`), because the humidity blend and energy factor are server-side (`greenhouse-climate.ts:292-307`, `greenhouse-climate.ts:390-462`).
- No humidity path, mould-hours clock or nightly receipt: the only night feedback is the day recap's cash line (`feedback.ts:76-101`), and the season recap has no energy, mould or release rows (`season-recap.tsx:100-115`, `game/season-recap.ts`).
- No short-cash state and no honest receipt: the charge is silently skipped when cash is short (`greenhouse-climate.ts:317`) while the heat effect is still applied (`greenhouse-climate.ts:434-440`, `greenhouse-climate.ts:469`); scouting is likewise free when cash is short (`greenhouse-climate.ts:551-557`).
- The fault has no in-card presence and no repair verb beside the house; only a generic alert mentions `manage_greenhouse action=service` (`greenhouse-climate.ts:690-699`).
- No empty state: `GreenhouseBoard` returns `null` when no field has a greenhouse (`field-desk.tsx:319`), so a new player cannot discover the feature from the Field desk.
- The prompt places the card on the Crop desk; it lives on the Field desk (`field-desk.tsx:549`), which is the `fields` tab of the Farm Office (`office-dialog.tsx:227`).
- No glossary entries for relative humidity, degree-hours or beneficials; the handbook has `Growing degree days` and `Moisture` only (`glossary.ts:43-48`, `glossary.ts:86-90`).

## Proposed UX

Primary flow on the Field desk, upgrading the existing card rather than adding a desk:

1. **House card** - `Greenhouse G-1 · Vent` header with a fault badge; `Inside 24 °C / 82% RH` as figures plus a gauge with a drawn and labeled 78% line and a shaded above-threshold span; `Target 70%` as a separate controller line, never conflated with the mould line; `Energy: est. $18 tonight (heat)`; `Pest: 18-26 (sample, read 1 day ago)`.
2. **Mode dial** - three segmented choices (Vent / Heat / Closed) plus setpoint and target steppers; selecting a mode only opens the preview.
3. **Mode preview** - a small table of `Humidity by dawn`, `Degree-hours` and `Energy est.` per mode, each labeled `estimate`, with the closed-on-a-damp-night trapped-moisture warning and the short-cash warning shown before confirm.
4. **Confirm** - one primary button; the card shows `Night pending` until the next turn settles.
5. **Nightly receipt** - the humidity line against 78% with the shaded hours counted (`11 h above 78%`), degree-hours, energy charged (`settled`, not an estimate), pest-pressure delta and `not heated: cash short` when it applies; a text summary repeats the chart.
6. **Scouting** - `Scout sticky cards ($10)` opens a small result card with the range, sample size and read day; `Sample is stale - last read 3 days ago` replaces an old count.
7. **Release dialog** - species, count, cost and `expected pressure reduction: estimate`, with incompatible species refused by reason.
8. **Controller fault card** - `Fault: vent sensor - mode held at closed` with `Service ($25)` and the risk of a closed house on a damp night.
9. **Empty state** - "No greenhouse yet. Enable the climate controller on a structure to start." with the enable action.
10. **Controller wizard** - replace the 484-field schema with small greenhouse steps (enable / mode / scout / release / service / status), so the raw form is no longer the only manual path.

Progressive disclosure: mode and humidity first; receipt and mould hours after the first night; scouting and releases at mid game; the degree-hours-to-quality marker only after the first heat night.

## Data and server needs

- Extend the field greenhouse projection (`observe-views.ts:3141-3163`, shape `observe.ts:1233-1243`) with `insideTempC`, `mouldThresholdPct`, `fault {kind, untilDay}`, `energyRateCentsPerKwh` or `energyEstimateCents`, `mouldHours`, `lastScoutDay`, `scoutRange`, `sampleSize`, `releaseRecords[]` and `cashShortTonight`.
- A server-computed mode preview: per-mode humidity estimate, degree-hours estimate and energy estimate from the same engine functions (`greenhouse-climate.ts:292-307`, `greenhouse-climate.ts:434-462`), labeled `estimate`; never re-derived in the UI.
- A persisted nightly receipt record: humidity before/after and path samples, hours above 78, degree-hours, energy charged, `notHeatedCashShort`, pest-pressure delta (`greenhouse-climate.ts:390-495`).
- A short-cash flag that matches engine behavior: either the engine withholds heat when the charge is skipped (`greenhouse-climate.ts:317`), or the receipt must say `heated on credit`, not `not heated`; the UI cannot invent either.
- Fault state and the service quote (`GREENHOUSE_SERVICE_COST_CENTS`, `greenhouse-climate.ts:39`) in the projection, not only in the tool status (`greenhouse.ts:215-278`).
- Release cost and suppression estimate from the `beneficials.ts` profiles and the release records (`greenhouse-climate.ts:498-524`).
- Season recap counters for energy spent, mould hours and releases; glossary entries for RH, degree-hours and beneficials; `CONTROLLER_FAULT` and the other greenhouse codes in `language.ts` (today only `VALIDATION_ERROR` is mapped, `language.ts:7`).

## Accessibility

- Keyboard path: Field desk -> house card -> mode dial -> preview -> confirm -> receipt, with focus returning to the card after each dialog.
- The threshold must be a labeled text line plus a number, not the current color-only warning tone (`field-desk.tsx:346-351`); the gauge already exposes `aria-label` and `aria-valuetext` (`game-ui.tsx:147-149`).
- Sticky counts read as "18 to 26, a sample", never as an exact number; the humidity chart carries a text summary ("11 hours above 78%").
- Units and tabular figures for °C, %, degree-hours, $ and ¢/kWh; the setpoint and the inside temperature are labeled separately.
- Reduced motion: the humidity path draws statically and the receipt appears settled; sound is off by default.
- Release species chips and the fault badge use icon + text, not color alone.

## Player mental model and learnability

- **Prerequisites:** plants need warmth and air, and a damp enclosed space grows mould; humidity is not the same as temperature.
- **Likely misconception:** closed always means warmer and better. The card today shows a 70% target and a disease factor but no 78% line (`field-desk.tsx:341-370`), so the misconception is currently unopposed; the preview must show a closed house trapping moisture on a damp night.
- **First success:** venting on a damp night and watching the mould hours fall on the receipt.
- **Teaching order:** mode -> inside humidity against the mould line -> energy cost -> scouting -> release -> heat carry.
- **Safe practice:** practice mode with a guaranteed damp night and a free heating budget so both the vent and closed paths can be seen.

## Usability risks

- **The sticky count is read as an exact population** - prevention: the range, the sample size and the read day on the card; recovery: a second sample and the pressure band over several days.
- **The 70% controller target is read as the mould threshold** - prevention: two labeled lines, `Target 70%` and `Mould 78%`, with only the latter shaded; recovery: the humidity-path receipt.
- **The pre-filled field is invisible in the action form** - prevention: show the field as a read-only chip and offer a mode select in a dedicated wizard; recovery: the field id on the receipt.
- **The energy estimate is trusted over the bill** - prevention: `estimate` in the preview, `settled` on the receipt; recovery: the receipt history.
- **A short-cash night is assumed to have heated or paid** - prevention: the receipt states exactly what happened, matching the engine; recovery: the finance action.
- **A warm closed house is assumed safe** - prevention: the mould line and mould hours beside the temperature; recovery: the vent action in the alert.

## Emotional experience and pacing

- **Before:** custodial care - a small world to keep healthy.
- **During:** a gentle juggle between warm, dry and affordable, with a real pinch when cash and climate conflict.
- **After:** pride when the receipt shows a healthy night cheaply, and a fair lesson when it does not.
- **Peak and ending:** the peak is the first night where a vent decision saves a mould outbreak; the ending is the receipt. One mode choice per night, not a minute-by-minute thermostat.

## Juice and feedback moments

- **Humidity crosses the 78% line** (level 1): the shaded span appears with the hours count; reduced motion: static; sound: none.
- **Nightly receipt** (level 2): energy, mould hours and degree-hours settle in order; reduced motion: all at once; sound: none.
- **Beneficial release** (level 2): the pressure band steps down and the species chip appears on the house; reduced motion: final chip; sound: one soft insect hum, opt-in.
- **Heat-night quality marker** (level 3, milestone): the crop-quality line gets a small up or down marker; reduced motion: static marker; sound: none.

## Open questions

- Is the three-mode dial enough, or do students want a vent percentage?
- How noisy should scouting be before it stops feeling useful?
- Should the energy bill be per night or a running month total?
- Does the degree-hours-to-quality link need its own screen, or is the receipt marker enough?
- Should the greenhouse card stay on the Field desk or earn its own desk once a farm has two or more houses?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The house card shows mode, inside humidity with the 78% mould line, controller status and tonight's energy estimate.
- [ ] A mode change previews its humidity and energy effect as estimates and posts a settled night receipt.
- [ ] Scouting shows a range labeled as a sample with a read day and a stale state, and a release reduces pest pressure with its cost shown.
- [ ] A short-cash heating night is reported honestly on the receipt, never silently absorbed or silently free.
- [ ] Forged or invalid mode arguments are refused with a plain reason, and `CONTROLLER_FAULT` names the fault and the repair.
- [ ] The empty state explains how to enable the climate controller.
- [ ] Relative humidity, degree-hours and beneficials are explained on first use.

## Core dependencies (out of scope)

- Humidity blending, disease factors, degree-hours, mould hours and the energy charge are engine computation (`greenhouse-climate.ts`); the UI displays them and never recomputes them.
- Whether a short-cash night heats is engine behavior (`greenhouse-climate.ts:317`, `greenhouse-climate.ts:434-440`); the UI must report what the engine does, not what the prompt wishes.
- Beneficial suppression and pest pressure are engine systems (`beneficials.ts`); the UI shows the sample and the result.
- Energy pricing and the shared Night pass ordering are engine systems; the UI shows what was charged.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The humidity gauge is drawn against the wrong line: `MetricGauge` runs 0-100 and the warning tone comes from the controller target (`field-desk.tsx:341-359`, `game-ui.tsx:116-153`), while the mould threshold is 78 (`greenhouse-climate.ts:28`) and the target defaults to 70 (`observe-views.ts:3148-3149`). At target 90 the card is calm at 85% though the house is above the mould line; at target 70 it warns at 71% though it is not.
  - The observation publishes no inside temperature, controller fault, energy rate or estimate, mould hours, last scout day or release detail (`observe.ts:1233-1243`), so the card cannot show four of the prompt's header facts; `enablingTool` is collected into `GreenhouseHouse` (`field-desk.tsx:255`, `field-desk.tsx:305-307`) and never rendered.
  - Sticky cards are presented as a certainty ("18 sticky traps", `field-desk.tsx:375-377`) even though scouting is noisy (`greenhouse-climate.ts:542-550`) and capped at 40 (`greenhouse-climate.ts:29`); there is no range, sample label, read day or stale state, although `lastScoutDay` exists in state (`greenhouse-climate.ts:130-131`, `greenhouse-climate.ts:535-540`).
  - Beneficial releases are a bare count (`field-desk.tsx:378-380`): no species, cost, days remaining or expected suppression, even though the release records exist (`greenhouse-climate.ts:498-524`).
  - The `manage_greenhouse` button (`field-desk.tsx:382-395`) opens the generic specialist form in the guided action dialog, which lists only the first 24 of the tool's 484 schema properties (`action-catalog.ts:1252-1256`; `docs/reference/tools/field-work-30.json`), so `mode`, `setpointC`, `targetHumidityPct` and `beneficialId` are unreachable without the raw JSON editor; the pre-filled `field_id` is submitted (`GameScreen.tsx:380-395`) but never displayed.
  - No mode preview: the climate action's preview reports only "Would change: fields" from the dry run (`action-dialog.tsx:268`), because the humidity blend and energy factor are server-side (`greenhouse-climate.ts:292-307`, `greenhouse-climate.ts:390-462`).
  - No humidity path, mould-hours clock or nightly receipt: the only night feedback is the day recap's cash line (`feedback.ts:76-101`), and the season recap has no energy, mould or release rows (`season-recap.tsx:100-115`, `game/season-recap.ts`).
  - No short-cash state and no honest receipt: the charge is silently skipped when cash is short (`greenhouse-climate.ts:317`) while the heat effect is still applied (`greenhouse-climate.ts:434-440`, `greenhouse-climate.ts:469`); scouting is likewise free when cash is short (`greenhouse-climate.ts:551-557`).
  - The fault has no in-card presence and no repair verb beside the house; only a generic alert mentions `manage_greenhouse action=service` (`greenhouse-climate.ts:690-699`).
  - No empty state: `GreenhouseBoard` returns `null` when no field has a greenhouse (`field-desk.tsx:319`), so a new player cannot discover the feature from the Field desk.
  - The prompt places the card on the Crop desk; it lives on the Field desk (`field-desk.tsx:549`), which is the `fields` tab of the Farm Office (`office-dialog.tsx:227`).
  - No glossary entries for relative humidity, degree-hours or beneficials; the handbook has `Growing degree days` and `Moisture` only (`glossary.ts:43-48`, `glossary.ts:86-90`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
