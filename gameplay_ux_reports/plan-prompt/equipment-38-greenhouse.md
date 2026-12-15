# Greenhouse - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-38-greenhouse.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine runs a real greenhouse climate loop (setpoints, nightly energy, humidity-driven disease, scouting, validated beneficial releases, controller faults and a bounded service cost), but the dashboard offers one generic `manage_greenhouse` form with a flat list of fallback fields and a field card that shows only mode, setpoint, humidity and a disease factor; the pest list, scout report, release picker, fault, cost preview and night line are all missing.

## What the prompt asks for

- Make the greenhouse a place with a climate, a crop, pests and a daily rhythm.
- Teach setpoints and their cost: temperature, humidity, ventilation, irrigation.
- Make scouting and beneficial releases real actions with visible pest pressure.
- Make disease pressure rise from bad conditions and hit yield/grade.
- Keep protected structures separate from the field seam: structures are assets; climate is a field feature.
- Make cold nights, controller faults, storms and floods recoverable.
- Guided Farm: a greenhouse card, "Set climate", "Scout", "Release beneficials" chores, Inbox pest/disease alerts, journal lines and a humidity suggestion.
- Manual: `manage_greenhouse` with enable/disable, set climate, scout, release; structure repair/sale forms.
- AI cockpit: trace of setpoints, nightly advance, scouting, releases and the disease outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card on the selected field | yes | yes | no | `GreenhouseBoard` (`field-desk.tsx:348-437`, rendered `field-desk.tsx:1446`) |
| Enable / disable the climate seam | partial | partial | no | generic `manage_greenhouse` form; engine `greenhouse-climate.ts:108-164` |
| Setpoint editor with safe ranges | no | partial | no | bounds exist (2-40 °C, 30-95% RH; `greenhouse-climate.ts:192-201`); the card shows only the stored setpoint (`field-desk.tsx:370-374`) |
| Cost preview per setting | no | no | no | engine energy table (`greenhouse-climate.ts:21-25`) is never shown |
| Scout with a pest report | partial | partial | no | `scout` returns a sticky count (`greenhouse.ts:112-126`); the card prints "N sticky traps" (`field-desk.tsx:410-412`) |
| Release beneficials, validated | partial | partial | no | engine validates crop/pest (`greenhouse.ts:127-214`); no species picker on the card, profiles exist (`entity-options.ts:234-236`) |
| Disease pressure meter | partial | partial | no | a bare factor line (`field-desk.tsx:395-405`) from `observe-views.ts:3732-3735` |
| Nightly advance result and receipt | no | no | no | `advanceGreenhouseNight` (`greenhouse-climate.ts:390-520`); journal only |
| Controller fault observable and serviceable | no | partial | no | `fault` returned by status (`greenhouse.ts:243-252`) but not projected to the card; service costs $25 (`greenhouse-climate.ts:39`) |
| Cold-night heat failure warning | no | no | no | settlement term (`greenhouse-climate.ts:265-290`); no UI |
| Field seam versus protected structure asset | partial | partial | no | structure list is projected as counts only (`observe-views.ts:5848-5857`) and not rendered in `_astro` |
| Structure repair / protect / sale | partial | partial | no | `repair_structure` covers protected structures (`machinery-repair.ts:506`); generic structure rows (`storage-desk.tsx:655-760`) |
| Energy / water ledger lines | partial | partial | no | posted by the engine (`greenhouse-climate.ts:318-360`); read in the journal |
| In-dialog receipt for night or release | partial | partial | no | generic receipt (`action-dialog.tsx:883-930`) |
| AI replay of a greenhouse week | no | no | partial | domain trace only (`decision-trace.ts:20-101`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **The tool has no schema.** `manage_greenhouse` declares no `inputSchema` (`greenhouse.ts:44-49`), so the dialog falls back to a flat shared key list (`input-schema-fallbacks.json`; `action-catalog.ts:2675-2701`) with no grouping, no `mode` enum, no beneficial picker and no `lotId` for a released input lot.
- **The card is a status readout, not a panel.** It prints the field id, mode badge, setpoint, a humidity gauge, a disease factor, degree-hours, sticky count and releases (`field-desk.tsx:363-416`); there is no setpoint editor, safe range, cost, pest name, scout report or release preview.
- **The disease factor has no meaning.** `×1.2` appears as a number with a red tint (`field-desk.tsx:395-405`); nothing says that humidity above 78 drives it (`greenhouse-climate.ts:28,214-227`) or that beneficial releases reduce it.
- **The fault is invisible.** The status action returns `fault` and `nextTool` (`greenhouse.ts:243-252`), but the field observation omits them (`observe-views.ts:3720-3740`). A $25 service and a $15 residual debit (`greenhouse-climate.ts:39,52`) can settle with no card explanation.
- **No cold-night line.** Heating load and the settlement disease term are engine-side (`greenhouse-climate.ts:265-310`); the card shows no tonight minimum, no heat indicator and no warning that a heat failure can freeze the crop.
- **No cost preview.** Vent $4, heat $24 and closed $8 per night (`greenhouse-climate.ts:21-25`) are never shown beside the mode choice.
- **Invalid beneficials have no visible reason.** The engine refuses `INCOMPATIBLE_BENEFICIAL` (`greenhouse.ts:150-156`); the UI never lists the species or greys the invalid ones with "does not target the active pest".
- **The structure asset is unrendered.** Only a count and covered field ids are projected (`observe-views.ts:5848-5857`); no card shows a greenhouse structure's condition, storm damage, flood exposure or resale.
- **No teaching surfaces.** There is no greenhouse glossary entry, tutorial objective or suggestion; `hints.ts` has nothing for protected cultivation.

## Proposed UX

- **Greenhouse panel** on the field card: a climate header (`Vent · 18 °C set · 82% RH → target 70%`), a disease meter with words ("damping-off pressure low, factor 1.12"), a pest row ("Soybean aphid · 12 on cards"), a night line labelled as last night's result, and a next-action hint.
- **Set climate dialog:** mode segmented control (Vent / Heat / Closed), temperature stepper 2-40, humidity stepper 30-95, each with its catalog band drawn as text and a per-night cost line ("Heat: about $24/night"); Apply shows the disease-risk hint before commit.
- **Scout card:** pest name, severity, affected plants and a recommended beneficial; one Scout button with its $10 cost.
- **Release card:** species picker listing every beneficial, invalid ones greyed with "does not target the active pest", the target pest named, expected pressure drop and cost; the release preview is shown before confirm.
- **Fault banner:** "Vent controller failed - climate drifting until day N. Service: $25." with a Service button and the residual-debit consequence stated.
- **Protected structure card** separate from the field seam: icon and label "Greenhouse structure" with condition, storm damage, flood exposure, resale, Repair / Protect / Sell.
- **Night receipt:** night number, climate values, disease factor before/after, pest pressure, energy and water cost, with "Scout again" and "Release another".
- **Primary flow:** select the field -> enable climate -> set bands -> scout -> release a matching beneficial -> advance the night -> read the receipt -> repair the structure after a storm.
- **Mode labels:** guided greenhouse work `Guided Farm · Human`, a climate controller `Hybrid`, the replay `AI`.

## Data and server needs

- Give `manage_greenhouse` a curated field schema (mode enum, setpoint, humidity, beneficial species, lot) and wire `beneficialId` to the published profiles (`greenhouse.ts:44-285`; `entity-options.ts:234-236`).
- Project `fault` (kind, until day, service cost), the pest list, the last scout report, the night line and the energy cost into the greenhouse observation (`observe-views.ts:3720-3740`).
- Project protected structures as typed rows with kind, condition, storm damage, flood exposure and resale, not only counts (`observe-views.ts:5848-5857`; `protocol.ts`).
- Return a setpoint preview (energy estimate and disease-risk hint) from the climate action before commit (`greenhouse-climate.ts:21-25,214-254`).
- Read `greenhouseAlerts` into the card and the Inbox (`observe-views.ts:5091`).
- Map `CONTROLLER_FAULT`, `INCOMPATIBLE_BENEFICIAL`, `ALREADY_CONTAINED` and `PREREQUISITE` to plain sentences with next steps.
- Add greenhouse glossary and hint entries (`glossary.ts`; `hints.ts`).

## Accessibility

- Keyboard: setpoint steppers, mode control, Scout and Release are native controls with visible focus.
- Climate values are text with units; the disease meter keeps a text value and the factor.
- Disease pressure uses text plus meter, never colour alone.
- Reduced motion: the meter and night line update instantly.
- Screen readers hear "Humidity setpoint 82%, safe 60-85%" and the night result from a polite live region.
- At 360 px each setpoint keeps its range and cost line together with no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop grows in a field and that a greenhouse changes the climate around it.
- **Likely misconception:** more heat and humidity always help. High humidity drives disease and a heat failure on a cold night can freeze the crop; the panel must pair setpoints with the disease meter and energy cost.
- **First success:** enable the climate on one field, set the bands, scout once and release one matching beneficial.
- **Teaching order:** enable and set bands -> scout and read pest pressure -> release a valid beneficial -> advance the night -> repair or protect the structure.
- **Safe practice:** a starter greenhouse seam with a tolerant crop survives a first clumsy setpoint.

## Usability risks

- **Setting humidity high for "comfort"** - prevention: the editor shows the safe range and a disease-risk hint beside the value; recovery: the night line shows the disease factor and the vent action.
- **Releasing a beneficial that does not target the pest** - prevention: the release panel checks the active crop and pest and greys invalid species with a reason; recovery: the message names a valid species.
- **Confusing the field seam with the structure asset** - prevention: the panel and the structure card use different labels and icons; recovery: the journal groups climate lines by field and damage lines by structure.
- **Trust risk: reading the night line as a forecast** - prevention: label it last night's result; recovery: the disease meter shows current pressure against the published factor.
- **A beneficial greyed out with no reason** - prevention: invalid species stay listed with the reason and the pest named; recovery: the recommended valid species is one click away.
- **The energy preview read as the actual bill** - prevention: label it an estimate and show the ledger line after the night; recovery: the journal reconciles estimate and actual.

## Emotional experience and pacing

- **Before:** cozy ownership of a small protected farm.
- **During:** attentive daily walks - set, scout, release, advance.
- **After:** pride when disease stays low; a fair lesson when it spikes.
- **Peak and ending:** the first successful beneficial release is the peak; the harvest grade line is the ending. Remove the feeling of adjusting numbers with no visible consequences.

## Juice and feedback moments

- **Night advance** (level 2): the climate line prints and the disease meter moves; reduced motion: the meter jumps to the value; sound: soft rain on glass, opt-in.
- **Beneficial release** (level 2): the species chip flies to the pest row and the pressure drops; reduced motion: instant pressure change; sound: none.
- **Cold night** (level 2): the heat indicator strains and the temperature dips below the line; reduced motion: a static dip marker; sound: wind, opt-in.
- **Scout report** (level 1): pest name, severity and a recommended species in one card; reduced motion: same; sound: none.

## Open questions

- Do students connect humidity setpoints to disease, or does it need a named cause in the night line?
- Which pest should the first scout show so that one beneficial release visibly works?
- Is the seam-versus-structure distinction better taught by journal grouping or by one labelled diagram?

## Acceptance criteria

- [ ] A student can enable, set, scout, release and advance a night without JSON.
- [ ] Setpoints are range-checked, costed and clamped with a visible reason.
- [ ] Disease pressure responds to climate and affects yield or grade.
- [ ] Beneficial releases are validated against crop and pest, with invalid species listed and explained.
- [ ] The field seam is visually distinct from a protected structure asset.
- [ ] Cold nights, controller faults and storms are observable and recoverable.
- [ ] No raw field or tool id appears; actions read as Set climate, Scout and Release.
- [ ] The night advance ends in a receipt with climate, disease before/after and energy/water cost.
- [ ] A test asserts that a high-humidity setpoint raises the disease factor on the next night.

## Core dependencies (out of scope)

- Climate progression, disease math and pest pressure live in the engine.
- A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces.
- Energy/water consumption rules and protected-structure damage are engine-side.
- Whether the greenhouse carries a harvestable crop of its own or only modifies the field crop is an engine rule the UI must follow.
