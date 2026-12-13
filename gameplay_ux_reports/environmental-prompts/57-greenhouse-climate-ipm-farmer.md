# Greenhouse climate and IPM - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine models the house, its nightly humidity blend, mould hours, degree-hours, beneficial releases and the energy charge, but the dashboard has no greenhouse surface at all: not a card, not a dial, not a receipt, only a generic tool form.

## What the prompt asks for

- One house card: mode (vent, heat, closed), inside temperature and humidity, the 78% mould threshold, controller state and tonight's energy rate.
- A mode preview: how each mode moves humidity, temperature and energy cost before confirming.
- A humidity path for the night, with hours above threshold shaded and counted.
- Noisy sticky-card scouting, always labeled a sample, and a beneficial release that lowers pressure with its cost shown.
- An honest nightly receipt: energy charged, degree-hours, mould hours and the pest-pressure delta.
- Short-cash nights reported as a real constraint, never silently waived.
- Refusals for forged or impossible mode arguments, with a reason.
- A stale-sample state when no crew could scout, rather than an old count shown as fresh.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| House card with mode, humidity, threshold, energy rate | no | no | no | Engine state `greenhouse-climate.ts:20-57`; field projection `observe-views.ts:3099-3122`; no frontend read |
| Mode preview with estimates | no | no | no | `setGreenhouseClimate` `greenhouse-climate.ts:167-215`; no UI |
| Humidity path chart | no | no | no | Night blend `greenhouse-climate.ts:390-498`; day recap only aggregates cash/alerts `feedback.ts:76-105` |
| Scouting as a noisy sample | no | partial | no | `manage_greenhouse` form `greenhouse.ts:44-49`; field beneficials desk is separate `pest-desk.tsx:145`, `pest-triage-wizard.tsx:161-175` |
| Beneficial release with cost | no | partial | no | Greenhouse beneficials `greenhouse-climate.ts:498-519`; pest desk handles field releases only `pest-desk.tsx:250` |
| Nightly receipt | no | no | no | Energy posting `greenhouse-climate.ts:309-330`, `greenhouse-climate.ts:444-498`; recap has no greenhouse row `season-recap.ts:19-40` |
| Short-cash night stated honestly | no | no | no | Charge skipped when cash is short `greenhouse-climate.ts:314-317`; nothing is shown to the player |
| Invalid mode refused with reason | no | partial | no | Tool returns codes `greenhouse.ts:59-90`; explained generically `language.ts:32-38` |
| Stale sample state | no | no | no | Sampling is engine-driven `greenhouse-climate.ts:390-470`; no card to mark stale |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- No component reads greenhouse data anywhere in `src/_astro/src` (the only "greenhouse" string is the decorative diorama `FieldDiorama.astro:13`), even though the field observation publishes humidity, mode, setpoint, target, degree-hours, sticky count, releases, disease factor and the enabling tool (`observe-views.ts:3099-3122`, `observe.ts:1208-1222`).
- The only way to act is the specialist `manage_greenhouse` form in the tool index (`greenhouse.ts:44-49`), which asks for `action`, `fieldId` and mode strings with no context: the player cannot see the house while choosing.
- No mode preview: energy per mode is a flat table (`greenhouse-climate.ts:20-27`) multiplied by a weather factor (`greenhouse-climate.ts:291-308`), but no estimate reaches the player before commit.
- Scouting is a paid action (`GREENHOUSE_SCOUT_COST_CENTS` `greenhouse-climate.ts:30`) with a bounded count (`MAX_STICKY_COUNT` `greenhouse-climate.ts:29`), yet the sample is never presented as a range with a confidence note.
- The nightly receipt does not exist; the energy debit appears only as an unexplained cash drop in the day recap (`feedback.ts:76-105`), and a short-cash night silently fails to heat (`greenhouse-climate.ts:314-317`).
- Mould hours above 78% (`MOLD_HUMIDITY_THRESHOLD` `greenhouse-climate.ts:28`) are folded into a disease factor (`greenhouse-climate.ts:215-290`) with no visual.
- Controller faults (`GREENHOUSE_FAULT_CHANCE_PER_NIGHT` `greenhouse-climate.ts:35`, service cost `greenhouse-climate.ts:39`) surface only as an engine alert if at all; no repair verb is presented in context.
- No glossary entries for relative humidity, degree-hours or beneficials, and no season recap line for energy or mould pressure.

## Proposed UX

Primary flow on a **Greenhouse card** in the Crop desk (shown only when a structure has the climate loop enabled):

1. **House card** - a compact header `Greenhouse G-1 · Vent` with `Inside 24 °C / 82% RH`, a threshold line at `78%`, controller status (`OK` or `Fault: vent sensor`), and `Energy 12 ¢/kWh tonight`. The humidity value is a number and a bar against the threshold, not a colour alone.
2. **Mode dial** - three segmented choices (Vent / Heat / Closed). Selecting one opens the preview, never commits.
3. **Mode preview** - a small two-column estimate: `Humidity by dawn: 86% (vent) vs 92% (closed)`, `Energy: $18 (vent) vs $41 (heat)`, each labeled `estimate`. One confirm button; the settled receipt follows on the next day. Closed-on-a-damp-night shows the trapped-moisture warning in the preview itself.
4. **Humidity path** - on the nightly receipt: the night's humidity line against 78%, the shaded hours counted (`11 h above threshold`), degree-hours, energy charged, and the pest-pressure delta. A text summary repeats the chart.
5. **Scouting card** - `Sticky cards: 18-26 whitefly (sample, not a count) · read 1 day ago`. If no crew scouted, `Sample is stale - last read 3 days ago`, never an old count presented as fresh.
6. **Release dialog** - species, count, cost, and `expected pressure reduction: estimate`. Incompatible species are refused with the reason.
7. **Short-cash state** - if tonight cannot be heated: `Cash short for heating ($41). The house will not heat unless you free cash.` with a finance link; the receipt repeats `not heated: cash short`.
8. **Empty state**: "No greenhouse yet. Enable the climate controller on a structure to start."

Progressive disclosure: mode and humidity first; the receipt and mould hours after the first night; scouting and releases later; the degree-hours-to-quality marker only after the first heat night.

## Data and server needs

- A typed greenhouse view from the existing field projection (`observe-views.ts:3099-3122`): mode, humidity, target, setpoint, degree-hours, sticky count, releases, disease factor, controller fault and enabling tool.
- Tonight's energy rate and the per-mode estimate from `greenhouseEnergyFactorForDay` (`greenhouse-climate.ts:291-308`); the estimate is server-computed, never re-derived in the UI.
- The nightly receipt record: humidity path samples, hours above threshold, degree-hours, energy charged, `not heated: cash short` flag, pest-pressure delta (`greenhouse-climate.ts:390-498`).
- A scout result with count range, sample size, read day and crew attribution; and a stale flag when the last read is older than the current day.
- Controller fault state with the repair verb and service cost; the release species compatibility list.
- Season recap counters for energy spent, mould hours and releases.

## Accessibility

- Keyboard path: Greenhouse card -> mode dial -> preview -> confirm -> nightly receipt.
- Humidity and temperature use units and tabular figures; the threshold is a labeled line plus a number.
- Mode and pest states use icon + text; the humidity chart has a text summary ("11 hours above 78%").
- Reduced motion: the humidity path draws statically and the receipt appears settled.
- Plain copy for relative humidity, degree-hours and beneficials, each explained on first use.

## Player mental model and learnability

- **Prerequisites:** plants need warmth and air, and damp enclosed spaces grow mould.
- **Likely misconception:** closed always means warmer and better. The preview shows a closed house trapping moisture on a damp night, and the path shows the mould hours after.
- **First success:** venting on a damp night and watching the mould hours fall on the receipt.
- **Teaching order:** mode -> humidity -> mould threshold -> energy cost -> scouting -> beneficial release -> heat carry.
- **Safe practice:** practice mode with a guaranteed damp night and a free heating budget so both paths can be seen.

## Usability risks

- **Scouting is read as an exact count** - prevention: always show the range and the word `sample`; recovery: a second sample.
- **The energy estimate is trusted over the bill** - prevention: `estimate` in the preview, `settled` on the receipt; recovery: the receipt history.
- **A closed house is assumed safe because it is warm** - prevention: the humidity path and mould hours sit beside the temperature; recovery: the alert with the vent option.
- **A short-cash night is assumed to have heated** - prevention: `not heated: cash short` on the receipt; recovery: the finance action.
- **Trust risk: a sample count is mistaken for the true pest population** - prevention: the range, the sample size and the confidence note; recovery: the pressure band over several days.

## Emotional experience and pacing

- **Before:** custodial care - a small world to keep healthy.
- **During:** a gentle juggle between warm, dry and affordable, with a real pinch when cash and climate conflict.
- **After:** pride when the receipt shows a healthy night cheaply, and a fair lesson when it does not.
- **Peak and ending:** the peak is the first night where a vent decision saves a mould outbreak; the ending is the receipt. Remove tedium - one mode choice per night, not a minute-by-minute thermostat.

## Juice and feedback moments

- **Humidity path crosses the threshold** (level 1): the shaded region appears with the hours count; reduced motion: static; sound: none.
- **Nightly receipt** (level 2): energy, mould hours and degree-hours settle in order; reduced motion: all at once; sound: none.
- **Beneficial release** (level 2): the pressure indicator steps down and the species chip appears on the house; reduced motion: final chip; sound: one soft insect hum, opt-in.
- **Heat night quality effect** (level 3): the crop-quality line gets a small up or down marker; reduced motion: static marker; sound: none. Milestone only.

## Open questions

- Is the three-mode dial enough, or do students want a vent percentage?
- How noisy should scouting be before it stops feeling useful?
- Should the energy bill be shown per night or as a running month total?
- Does the degree-hours-to-quality link need its own screen to be understood?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The house card shows mode, inside humidity with the 78% threshold, controller status and tonight's energy rate.
- [ ] A mode change previews its humidity and energy effect as estimates and posts a settled night receipt.
- [ ] Scouting shows a range labeled as a sample, and a release reduces pest pressure with its cost shown.
- [ ] A short-cash heating night is reported honestly on the receipt, never silently absorbed.
- [ ] Forged or invalid mode arguments are refused with a plain reason.

## Core dependencies (out of scope)

- Humidity blending, disease factors, degree-hours and the energy charge are engine computation (`greenhouse-climate.ts`); the UI displays them and never recomputes them.
- Whether the climate seam is created and advanced from state, and whether outside weather is consumed, is engine behavior; the UI reports the settled night.
- Beneficial suppression and pest pressure are engine systems (`beneficials.ts`); the UI shows the sample and the result.
- Energy pricing and the shared Night pass ordering are engine systems; the UI shows what was charged.
