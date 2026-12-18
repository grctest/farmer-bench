# Greenhouse - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-38-greenhouse.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine still runs a real greenhouse climate loop (mode setpoints with 2-40 °C and 30-95% RH bounds, nightly energy, humidity-driven disease, scouting, validated beneficial releases, rare controller faults with a $25 service and a $15 residual debit), and the dashboard still offers only one generic `manage_greenhouse` form and a field card that reads field id, mode, setpoint, humidity gauge, disease factor, degree-hours, sticky count and releases. The tool still declares no schema; the card has no setpoint editor, safe range, cost preview, pest name, scout report, release picker, fault banner or night line. Controller, humidity and pest alerts do reach the notices tab generically, but their sentences carry raw field ids and `manage_greenhouse action=...` syntax, and the card's disease factor is not the factor that settlement uses.

## What the prompt asks for

- Make the greenhouse a place with a climate, a crop, pests and a daily rhythm.
- Teach setpoints and their cost: temperature, humidity, ventilation, irrigation.
- Make scouting and beneficial releases real actions with visible pest pressure.
- Make disease pressure rise from bad conditions and hit yield/grade.
- Keep protected structures separate from the field seam: structures are assets; climate is a field feature.
- Make cold nights, controller faults, storms and floods recoverable.
- Guided Farm: a greenhouse card, "Set climate", "Scout", "Release beneficials" chores, Inbox pest/disease alerts, journal lines and a humidity suggestion.
- Manual: `manage_greenhouse` with enable/disable, set climate, scout, release; structure repair/sale forms.
- AI cockpit: a trace of setpoints, nightly advance, scouting, releases and the disease outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Greenhouse card on the selected field | yes | yes | no | `GreenhouseBoard` (`field-desk.tsx:349-438`), rendered `field-desk.tsx:1447` |
| Enable / disable the climate seam | partial | partial | no | generic `manage_greenhouse` form; engine `greenhouse-climate.ts:105-158` |
| Setpoint editor with safe ranges | no | partial | no | bounds exist 2-40 °C / 30-95% RH (`greenhouse-climate.ts:186-195`); the card shows only the stored setpoint (`field-desk.tsx:371-375`) |
| Cost preview per setting | no | no | no | energy table `greenhouse-climate.ts:21-25` is never shown |
| Scout with a pest report | partial | partial | no | `scoutGreenhouse` (`greenhouse-climate.ts:568`); the card prints "N sticky traps" (`field-desk.tsx:411-413`) |
| Release beneficials, validated | partial | partial | no | engine validates crop/pest (`greenhouse.ts:127-214`); no species picker on the card |
| Disease pressure meter | partial | partial | no | bare factor line (`field-desk.tsx:396-406`) from `observe-views.ts:3708-3711` |
| Nightly advance result and receipt | no | no | no | `advanceGreenhouseNight` (`greenhouse-climate.ts:426-538`); journal only |
| Controller fault observable and serviceable | no | partial | no | `fault` returned by status (`greenhouse.ts:233-251`) but not projected to the card; $25 service `greenhouse-climate.ts:39`, `:651-703` |
| Cold-night heat failure warning | no | no | no | settlement term `greenhouse-climate.ts:255-279`; no UI |
| Field seam versus protected structure asset | partial | partial | no | structure list projected as counts only (`observe-views.ts:5832-5841`) and not rendered in `_astro` |
| Structure repair / protect / sale | partial | partial | no | `repair_structure` covers protected structures (`machinery-repair.ts:506-509`); storage detail `storage-desk.tsx:374-517` |
| Energy / water ledger lines | partial | partial | no | charged by the engine (`greenhouse-climate.ts:299-320`, `:327-341`); read in the journal |
| In-dialog receipt for night or release | partial | partial | no | generic receipt stage (`action-dialog.tsx:115`, `:492-493`) |
| AI replay of a greenhouse week | no | no | partial | domain grouping only (`decision-trace.ts:54`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **The tool has no schema.** `manage_greenhouse` declares no `inputSchema` (`greenhouse.ts:44-49`), so the dialog falls back to a flat shared key list with no grouping, no `mode` enum, no beneficial picker and no `lotId` for a released input lot.
- **The card is a status readout, not a panel.** It prints the field id, mode badge, setpoint, humidity gauge, disease factor, degree-hours, sticky count and releases (`field-desk.tsx:364-433`); there is no setpoint editor, safe range, cost, pest name, scout report or release preview.
- **The disease factor has no meaning, and it is not the settled factor.** `×1.2` appears as a number with a red tint above 1.2 (`field-desk.tsx:396-406`); nothing says that humidity above 78 drives it (`greenhouse-climate.ts:28`, `:209-221`) or that releases reduce it. The card calls the bare stored-humidity helper, while settlement blends outside RH and warm degree-hours (`greenhouse-climate.ts:255-279`), so the card can understate the pressure that hits yield.
- **The fault is invisible on the card.** The status action returns `fault` and `nextTool` (`greenhouse.ts:233-251`), but the field observation omits them (`observe-views.ts:3696-3718`). A $25 service and a $15 residual debit (`greenhouse-climate.ts:39`, `:49`) can settle with no card explanation. The fault does appear in the generic notices slice (`greenhouse-climate.ts:731-740`; `journal-panel.tsx:166`).
- **No cold-night line.** Heating load and the settlement disease term are engine-side (`greenhouse-climate.ts:255-297`); the card shows no tonight minimum, no heat indicator and no warning that a heat failure can freeze the crop.
- **No cost preview.** Vent $4, heat $24 and closed $8 per night (`greenhouse-climate.ts:21-25`) are never shown beside the mode choice.
- **Invalid beneficials have no visible reason.** The engine refuses `INCOMPATIBLE_BENEFICIAL` (`greenhouse.ts:150-156`); the UI never lists the species or greys the invalid ones with "does not target the active pest".
- **The structure asset is unrendered.** Only a count and covered field ids are projected (`observe-views.ts:5832-5841`); no card shows a greenhouse structure's condition, storm damage, flood exposure or resale.
- **No teaching surfaces.** There is no greenhouse glossary entry or hint; `hints.ts` has nothing for protected cultivation.
- **(partly fixed) Alerts are now readable somewhere.** Controller, humidity, pest and scout alerts are merged into the notices slice (`observe-views.ts:5068`; `journal-panel.tsx:166`), so they are no longer unread engine data - but they still do not appear on the greenhouse card, and their copy leaks ids (below).
- **(new) Player-facing alert copy leaks engine syntax and ids.** The humidity, fault, pest and scout alerts say things like `High sticky-card count on F-1; use manage_greenhouse action=beneficials` (`greenhouse-climate.ts:723-748`, `:750-759`), and they are merged into the notices the player reads (`observe-views.ts:5068`). The acceptance criterion forbids raw field or tool ids on a player surface.
- **(new) The card's one button does not say what it opens.** The button uses the tool's own label and always calls the action with only `field_id` (`field-desk.tsx:418-430`), so enable, climate, scout, release and service all funnel through the same unnamed entry.

## Proposed UX

- **Greenhouse panel** on the field card: a climate header (`Vent · 18 °C set · 82% RH → target 70%`), a disease meter with words ("damping-off pressure low, factor 1.12"), a pest row ("Soybean aphid · 12 on cards"), a night line labelled as last night's result, and a next-action hint.
- **Set climate dialog:** mode segmented control (Vent / Heat / Closed), temperature stepper 2-40, humidity stepper 30-95, each with its catalog band drawn as text and a per-night cost line ("Heat: about $24/night"); Apply shows the disease-risk hint before commit.
- **Scout card:** pest name, severity, affected plants and a recommended beneficial; one Scout button with its $10 cost (`greenhouse-climate.ts:30`).
- **Release card:** species picker listing every beneficial, invalid ones greyed with "does not target the active pest", the target pest named, expected pressure drop and cost; the release preview is shown before confirm.
- **Fault banner:** "Vent controller failed - climate drifting until day N. Service: $25." with a Service button and the residual-debit consequence stated.
- **Protected structure card** separate from the field seam: icon and label "Greenhouse structure" with condition, storm damage, flood exposure, resale, Repair / Protect / Sell.
- **Night receipt:** night number, climate values, disease factor before/after, pest pressure, energy and water cost, with "Scout again" and "Release another".
- **Primary flow:** select the field -> enable climate -> set bands -> scout -> release a matching beneficial -> advance the night -> read the receipt -> repair the structure after a storm.
- **Mode labels:** guided greenhouse work `Guided Farm · Human`, a climate controller `Hybrid`, the replay `AI`.

## Data and server needs

- Give `manage_greenhouse` a curated field schema (mode enum, setpoint, humidity, beneficial species, lot) and wire `beneficialId` to the published profiles (`greenhouse.ts:44-285`).
- Project `fault` (kind, until day, service cost), the pest list, the last scout report, the night line and the energy cost into the greenhouse observation (`observe-views.ts:3696-3718`).
- Project the settled disease factor (`greenhouseSettlementDiseaseFactor`, `greenhouse-climate.ts:255-279`) or label the card's factor as humidity-only.
- Project protected structures as typed rows with kind, condition, storm damage, flood exposure and resale, not only counts (`observe-views.ts:5832-5841`).
- Return a setpoint preview (energy estimate and disease-risk hint) from the climate action before commit (`greenhouse-climate.ts:21-25`, `:209-279`).
- Rewrite the alert messages without field ids or `manage_greenhouse action=...` syntax before they reach the notices tab (`greenhouse-climate.ts:723-759`).
- Map `CONTROLLER_FAULT`, `INCOMPATIBLE_BENEFICIAL`, `ALREADY_CONTAINED` and `PREREQUISITE` to plain sentences with next steps.
- Add greenhouse glossary and hint entries.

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
- **(new) The card's disease factor read as the settled figure** - prevention: label it "humidity only" or show the settled factor; recovery: the night receipt prints the factor that was applied.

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
- [ ] Disease pressure responds to climate and affects yield or grade, and the card shows the factor that settles.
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
