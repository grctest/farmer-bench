# Greenhouse - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-38-greenhouse.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the climate, scouting, beneficial-release and structure tools exist, but the greenhouse has no panel, no setpoint editor, no pest list and no nightly climate line in either play mode.

## What the prompt asks for

- The greenhouse as a place with a climate, a crop, pests and a daily rhythm.
- Setpoints and their cost taught: temperature, humidity, ventilation, irrigation.
- Scouting and beneficial releases as real actions with visible pest pressure.
- Disease pressure rising from bad conditions and hitting yield/grade.
- Protected structures kept separate from the field seam: structures are assets; the climate is a field feature.
- Cold nights, controller faults, storms and floods recoverable.
- Greenhouse panel with current climate, setpoint editors and safe ranges, energy/water cost, disease meter, pest list and next action.
- A night line, a scout report and a validated beneficial release card.
- Structure cards separate from the field seam.
- An AI-cockpit trace of setpoints, nightly advance, scouting, releases and disease outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enable climate and persist it | partial | partial | no | `manage_greenhouse` is a specialist form (`tool-index-dialog.tsx`); no field marker or enable state |
| Set climate with cost preview and range checks | partial | partial | no | Setpoints are schema fields; ranges come from the schema, cost is not previewed |
| Scout and list pests/disease | partial | partial | no | `scout_field`, `get_disease_risk` tools; no scout report card |
| Release beneficials validated against crop/pest | partial | partial | no | `release_beneficials` raw form; no crop/pest validity feedback before submit |
| Night climate/disease line | no | partial | no | Only journal code/message and inbox prose; no grouped nightly lines |
| Structure separate from field seam | partial | partial | no | `build_protected_structure`, `get_protected_structure_status`, `repair_structure`; farm board shows buildings as generic tiles |
| Repair / protect / sell structure | partial | partial | no | Raw forms; no structure card |

## Gaps

- No greenhouse panel: climate values, setpoints, disease pressure and pests are not projected into `TurnContext`.
- The field tile does not indicate that a greenhouse seam is active, so the field and structure concepts blur.
- Beneficial validity is only known after the server responds; no pre-submit check.
- Energy/water costs are not shown before setting a climate.
- Nightly climate and disease changes are not grouped by field in the journal.

## Proposed UX

- **Greenhouse panel** opened from a field tile (when the greenhouse seam exists) or from the protected-structure card:
  - Current climate: temperature, humidity, ventilation, irrigation.
  - Setpoint editors with safe ranges, defaults and an energy/water cost estimate that updates as values change.
  - Disease-pressure meter with a text label and contributing factors.
  - Pest list: name, severity, affected plants, recommended beneficial.
  - "Next action" hint.
- **Scout report** card: pest name, severity, affected plants, recommended beneficial, and "Release" as a one-click action.
- **Release card:** species, target pest, cost, expected effect, and a validity check ("This beneficial does not target the active pest") before submit.
- **Night line** in the journal, grouped by field: "Night 3 - 18 °C, 82% RH, disease factor 0.12 - damping-off pressure low".
- **Structure cards** in Holdings: condition, storm damage, flood exposure, resale, with Repair / Protect / Sell.

## Data and server needs

- Project greenhouse state per field into `TurnContext`: enabled, setpoints, current climate, disease pressure, pest observations, energy/water cost to date. The observation carries extended-systems state; `protocol.ts` has no greenhouse view.
- Project protected structures with condition/damage/exposure/resale.
- Expose beneficial catalog entries (species, target pests, compatible crops, cost) so the release card can validate before submit.
- Add numeric `details` to `TurnResultView` for climate, disease factor and cost.
- Keep the engine's disease factor authoritative; the UI must show the value it receives.

## Accessibility

- Keyboard: setpoint fields, action buttons, night advance; focus trapped in the greenhouse panel.
- Climate values in text with units; disease pressure uses text plus meter.
- Charts have summaries; screen-reader labels on the climate panel.
- Reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can enable, set, scout, release and advance a night without JSON.
- [ ] Setpoints are range-checked and costed.
- [ ] Disease pressure responds to climate and affects yield/grade.
- [ ] Beneficial releases are validated against crop and pest.
- [ ] The field seam is visually distinct from a protected structure asset.

## Core dependencies (out of scope)

- Climate progression, disease math and pest pressure live in the engine.
- A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces.
- Energy/water consumption rules and protected-structure damage are engine-side.
