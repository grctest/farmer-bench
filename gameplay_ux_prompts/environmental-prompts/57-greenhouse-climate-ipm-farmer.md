# Greenhouse-climate-ipm farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/57-greenhouse-climate-ipm-farmer.md`. Focus: the Guided Farm experience of running a protected structure - vent, heat and closed modes against outside weather, humidity and mould, beneficial releases and the nightly energy bill.

## Player fantasy

You are the glasshouse keeper. Outside it is cold, damp or blazing; inside you hold a narrow climate for tender plants. You choose when to vent and when to button up, you watch humidity creep toward the mould threshold, you release beneficial insects instead of spraying, and every heated night costs real cash. You want to feel the structure working with the weather, not against a spreadsheet.

## Goals

- **Read the house:** current mode (vent, heat, closed), inside temperature and humidity, the controller's state, the mould threshold and tonight's energy rate on one card.
- **Choose a mode knowingly:** each mode change shows how it will move humidity, temperature and energy cost before it is confirmed.
- **Watch the night integrate:** the outside night air blends into the house, humidity can drift past the 78% mould threshold, and a warm night carries degree-hours into crop quality.
- **Scout and release:** sticky-card scouting is noisy on purpose (it is a sample, not a certainty), a beneficial release lowers pressure, and a high pest count raises an alert.
- **Pay the energy bill honestly:** the night energy charge lands on the shared Night pass with a receipt, and a short-cash night is shown as a real constraint, not silently waived.
- **Keep the house honest:** forged or impossible mode arguments are refused with a reason.

## Where it appears

- **Guided Farm:** the Greenhouse card on the Crop desk, the climate mode dial, the pest scouting card, the release dialog, and the nightly receipt.
- **Manual:** the greenhouse tool forms with mode and humidity fields - brief.
- **AI cockpit:** the greenhouse view showing the mode, the night's humidity blend, the release call and the energy charge with its deltas - brief.

## Core loop

1. **Notice** the house card: mode, humidity against the threshold, the pest pressure indicator, the energy rate.
2. **Choose** a mode for tonight or a release for the pest count.
3. **Confirm** with a preview of humidity drift, temperature and energy cost labeled as an estimate.
4. **See** the night receipt: humidity path, mould pressure, degree-hours, energy charged.
5. **Scout again** in the morning and adjust.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the house | Greenhouse card | - | Mode, temp, humidity, threshold, energy rate, pest pressure |
| Change mode | Mode dial | Vent / Heat / Closed | Mode set; energy charge on the Night pass |
| Scout | Scouting card > Scout | House, sample | A noisy pest count with a confidence note |
| Release beneficials | Pest card > Release | Species, count | Pressure reduced; cost shown |
| Read the receipt | Nightly receipt | - | Humidity path, degree-hours, energy charged |
| Confirm a mode | Mode dial > Preview | Mode (vent, heat, closed), acknowledgement | Sets the mode; the night charges energy |

- Mode and release controls: the mode is a labelled three-way control with each option's preview; the release count is bounded to the stock on hand and defaults to the recommended rate; the beneficial species is a picker.

## Screens and panels

- **House card:** mode chip, inside `24 °C / 82% RH`, the mould threshold line at 78%, the controller status ("fault: sensor", if any), and `Energy: 12 ¢/kWh tonight`.
- **Mode preview:** a small forecast of humidity and temperature for the night under each mode, with the energy cost beside it - all labeled estimates.
- **Humidity path chart:** the night's humidity line against the 78% line, with the hours above threshold shaded and counted.
- **Scouting card:** the sticky-card count as a range ("18-26 whitefly, sample"), with "a sample, not a count" always visible.
- **Release dialog:** the beneficial species, the count, the cost, and the expected pressure reduction labeled an estimate.
- **Nightly receipt:** energy charged, degree-hours accumulated, mould hours above the threshold, pest pressure delta.
- **Empty state:** "No greenhouse yet. Enable the climate controller on a structure to start."

## Feedback and consequences

- **Before commitment:** the mode preview with humidity and energy estimates, the release cost and expected effect, and any controller fault that will affect the outcome.
- **After commitment:** the nightly receipt with settled energy, mould hours and degree-hours; the pest pressure change after a release.
- **Warnings:** humidity trending above the threshold, pest count high, energy rate high, cash short for the night's energy.
- **Never hide:** that scouting is a sample, that humidity may still drift above the threshold in a closed house on a damp night, that heating costs cash, and that a short-cash night may fail to heat (stated, not silently absorbed).
- **In-dialog receipt:** the mode change and release end in the nightly receipt stage inside the card - energy charged, mould hours, degree-hours and pest delta - with the next morning's scout action.
- **Deal visible before commitment:** the preview shows humidity drift, temperature and energy cost for each mode side by side (all labelled estimates) before the mode is set.

## Progression and unlocks

- **New player:** one small greenhouse, the mode dial and the humidity readout.
- **Early:** the night receipt and the first mould-hours warning.
- **Mid game:** scouting and beneficial releases; the energy bill becomes a real line.
- **Later:** balancing heat nights against crop quality and the cash constraint.
- **Deliberately withheld:** the degree-hours-to-quality link until the first heat night shows it on the receipt.

## Failure and recovery

- "The controller faulted: the vent sensor is unreadable. Mode held at closed." -> repair verb and the risk of a closed house on a damp night.
- "Cash is short for tonight's heating. The house will not heat unless you release cash." -> the honest consequence with the finance link.
- "That mode is not valid for this house." -> the valid modes listed with the reason.
- "Pest pressure is high: 40-55 aphids in the sample. Release or escalate." -> the release dialog with the cost.
- Every refusal stays in the journal with the reason and the enabling action.

## Workers and automation

- Scouting and releases are small work items with a crew and a window; the house card shows who did what.
- An automation may hold a target humidity band, but it shows the energy it spent and can be overridden.
- If no crew is available to scout, the card says the sample is stale rather than showing an old count as fresh.

## Accessibility and comfort

- Keyboard path: Greenhouse card -> mode dial -> preview -> confirm -> nightly receipt.
- Humidity and temperature use units and tabular figures; the threshold is a labeled line plus a number.
- Mode and pest states use icon + text; the humidity chart has a text summary ("11 hours above 78%").
- Reduced motion: the humidity path draws statically; the receipt appears settled.
- Plain copy for "relative humidity", "degree-hours" and "beneficials", each explained on first use.
- At 360 px the mode preview and the humidity path stack vertically with no horizontal overflow; the segmented mode control and the release stepper are 44 px.
- Axe reports no serious or critical violations on the greenhouse card; the humidity chart has a text summary as its accessible name and the mode chip's name matches its visible word.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need warmth and air, and that damp enclosed spaces grow mould.
- **Likely misconception:** that closed always means warmer and better. The humidity path shows a closed house trapping moisture on a damp night, and the preview shows the trade-off before the choice.
- **First success:** venting on a damp night and watching the mould hours fall on the receipt.
- **Teaching order:** mode -> humidity -> mould threshold -> energy cost -> scouting -> beneficial release -> heat carry.
- **Safe practice:** practice mode with a guaranteed damp night and a free heating budget to see both paths.

## Usability risks

- **Scouting is read as an exact count** - prevention: always show the range and "sample"; recovery: a second sample.
- **The energy estimate is trusted over the bill** - prevention: estimates labeled, receipt settled; recovery: the receipt history.
- **A closed house is assumed safe because it is warm** - prevention: the humidity path and mould hours beside the temperature; recovery: the alert with the vent option.
- **A short-cash night is assumed to have heated** - prevention: the receipt says "not heated: cash short" plainly; recovery: the finance action.
- **The mode preview is read as the bill** - prevention: every preview number is tagged estimate and the receipt is tagged settled; recovery: the receipt history.
- **A release with no stock leaves the button inert** - prevention: the count is bounded to stock and the button says "No beneficials in stock - order"; recovery: the order link.

## Emotional experience and pacing

- **Before:** custodial care - a small world to keep healthy.
- **During:** a gentle juggle between warm, dry and affordable, with a real pinch when cash and climate conflict.
- **After:** pride when the receipt shows a healthy night cheaply, and a fair lesson when it does not.
- **Peak and ending:** the peak is the first night where a vent decision saves a mould outbreak; the ending is the receipt. Remove tedium: one mode choice per night, not a minute-by-minute thermostat.

## Juice and feedback moments

- **Humidity path crosses the threshold** (level 1): the shaded region appears with the hours count; reduced motion: static; sound: none.
- **Nightly receipt** (level 2): energy, mould hours and degree-hours settle in order; reduced motion: all at once; sound: none.
- **Beneficial release** (level 2): the pressure indicator steps down and the species chip appears on the house; reduced motion: final chip; sound: one soft insect hum, opt-in.
- **Heat night quality effect** (level 3): the crop quality line on the receipt gets a small up or down marker; reduced motion: static marker; sound: none.

## Open questions

- Is the mode dial (three modes) enough, or do students want a vent percentage?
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
- [ ] No raw tool argument appears; the mode is a labelled three-way control and the release species is a picker with a bounded count.
- [ ] Each mode option shows its humidity, temperature and energy estimate before it is set.
- [ ] The night ends in a receipt with settled energy, mould hours and degree-hours, and a short-cash night says it did not heat.
- [ ] Every number carries a unit and the 78% threshold is a labelled line plus a number; a short-cash night is never silently absorbed.
- [ ] A test names the closed-house damp night and asserts the humidity path and vent option render.

## Core dependencies (out of scope)

- Humidity blending, disease factors, degree-hours and the energy charge are engine computation; the UI displays them and never recomputes them.
- Whether the climate seam is created and advanced from state, and whether outside weather is consumed, is engine behavior; the UI reports the settled night.
- Beneficial suppression and pest pressure are engine systems; the UI shows the sample and the result.
- Energy pricing and the shared Night pass ordering are engine systems; the UI shows what was charged.
