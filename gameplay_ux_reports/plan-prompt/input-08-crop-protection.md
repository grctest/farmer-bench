# Crop protection products - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-08-crop-protection.md` against the current FarmBench dashboard.

## Verdict

Partially supported - scouting and spraying are Guided chores and the sprayer and stop-status tools exist, but there is no label card, conditions checklist, buffer map, resistance meter, residue badge or PHI countdown.

## What the prompt asks for

- Let the player scout a pest, pick a labelled product, and understand the label in plain language.
- Enforce safe conditions visibly: rate, pre-harvest interval, re-entry interval, buffer, wind and resistance rotation.
- Make drift a real neighbour and pollinator risk, not an invisible number.
- Show residue and the plant-back consequence for the next crop.
- Make certification mode understandable: standard vs strict, and what changes.
- Record everything for an inspection.
- Guided Farm: pest alert on the crop card, `Spray planner` in the field drawer, `Wind window` chip, buffer ring on the farm map, residue badge on the harvest lot, certification checklist.
- Manual: `More tools` -> `Crop protection` -> `Plan spray` / `Spray`, product shelf with label cards, spray form, residue and history panel.
- AI cockpit: a spray trace with product, rate, conditions, resistance group and the model's reason.
- Conditions checklist with pass/caution/fail, spray map, resistance meter, carryover card, application log, warnings and specific failure copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout a pest and see pressure | partial | partial | partial | Guided chore `Scout a field` -> `scout_field` (`field-work.ts`); results are inbox text; pest epidemiology is in `FieldObservation` but not projected |
| Choose a product and read its label | partial | partial | no | `spray_field` is a Guided chore; `shop-dialog.tsx` lists products by name/category/id with no rate range, PHI, REI or buffer; no label card exists |
| Check wind, rain, buffer and resistance before spraying | no | partial | no | Weather days (including `windMs`) are in `TurnContext.weather.days`; `get_spray_stop_status` and `set_field_setbacks` exist as tools, but the spray dialog shows no checklist |
| Rate capped at the label maximum | partial | partial | partial | The engine enforces the label; the form shows a raw rate input with no maximum, so the cap is discovered only on failure |
| PHI / REI countdown and sale gate | partial | partial | no | Engine codes such as `WITHDRAWAL_ACTIVE` are explained after the fact in `language.ts`; no countdown or field badge exists |
| Residue badge and plant-back card | no | no | no | No residue projection in the UI; the harvest lot is a generic inventory row |
| Certification checklist and mode | partial | partial | no | Certification tools exist in the catalog, but no checklist or mode banner is rendered |
| Application log for inspection | partial | partial | partial | The local journal stores tool results (`language.ts`), not a structured spray record; inbox entries hold raw text |
| AI spray trace | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript lists tool names and codes |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has `spray` and `scout` chores but no spray planner, no label card and no condition gate.
- `src/_astro/src/components/game/action-dialog.tsx` renders the spray schema flat: product, rate, machine and operator, with no plain-language label, no pass/caution/fail rows and no pollinator warning.
- `src/_astro/src/components/game/farm-board.tsx` has no buffer ring, neighbour fields, pollinator habitat or wind arrow; the map is a treemap, not a geographic field map.
- `src/_astro/src/game/view-model.ts` and `selected-entity.tsx` do not show pest pressure, PHI, REI or residue on the crop card.
- `src/_astro/src/components/game/shop-dialog.tsx` has no crop-protection shelf; products carry no label data.
- Certification mode is not stated anywhere in the session UI.
- There is no application log export and no AI spray trace.

## Proposed UX

- **Pest alert (crop card):** `Aphids above threshold - Field 2` with pressure level and a `Plan spray` button.
- **Spray planner (field drawer, Protection tab):** product list filtered to the target and crop label; each product card shows rate range, PHI, REI, buffer and `View label`.
- **Label card:** a plain-language summary (`Do not spray within 30 m of the creek`, `Wait 21 days before harvest`, `Do not re-enter for 12 hours`) followed by the exact numbers.
- **Conditions checklist:** one row per rule with pass/caution/fail, the current value, the limit and a fix suggestion (`Wait until wind drops below 15 km/h`). Wind comes from the forecast hour; buffer from field geography; resistance from this season's group counts.
- **Spray map:** the field with a buffer ring, neighbouring fields, pollinator habitat and a wind arrow, plus a list equivalent (`creek 22 m, neighbour 90 m, pollinator habitat 40 m`).
- **Resistance meter:** groups used this season with counts and a `rotate` hint.
- **Carryover card:** `Next crop: soybeans - plant back after Day 280` with the reason.
- **Review before confirm:** total product and cost, wind at the planned hour, buffer check, PHI harvest date, pollinator warning and resistance status.
- **After spray:** pest pressure drops on the crop card, a residue badge appears on the lot, the PHI countdown shows on the field card, and a work-order card appears in the plan queue.
- **Application log:** date, product, rate, wind, temperature, acres and operator, exportable for inspection.
- **Certification banner:** `Certification mode: strict` with a checklist of what changes (buffer distances, record requirements, prohibited products).
- **Failure copy:** `Rate above the label maximum` with the maximum shown and `Use maximum`; `Wind too high` with the next hour; `Within the re-entry interval` with the end time; `No stock` with the shop; `Plant-back: soybeans cannot follow for 14 months` with a different crop.
- **AI cockpit:** a spray trace with product, rate, conditions checked, resistance group and the model's reason.

## Data and server needs

- Product label data (rate range, PHI, REI, buffer, target pests, resistance group) in `TurnContext.products` or a `productLabels` block; today products are id/name/category only (`observation.ts`).
- Field-level pest pressure, PHI/REI remaining, residue and plant-back date in a typed field projection (`protocol.ts`).
- Spray preview details: cost, harvest date after PHI, buffer result, pollinator warning, resistance status.
- A buffer/geometry source for the map (field location, watercourses, neighbours, habitat). If the engine has it in `FieldObservation.locationM` or spatial data, project it.
- Certification mode and the active certification checklist in `SessionView` or a new block.
- Structured application log entries (server-side) rather than only inbox text, if inspection export must be trustworthy.
- `suggestions.ts` rule: pest threshold reached, spray window opens.

## Accessibility

- The checklist uses text plus icon for pass, caution and fail, not colour alone.
- Units follow the setting: rates in product units, wind in km/h or mph, distances in metres or feet.
- The buffer map has a list equivalent.
- The wizard is keyboard-complete; a blocked condition links directly to the failing field.
- Reduced motion removes the wind animation and keeps the arrow static.
- Tables (resistance, log) have headers and keyboard navigation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can read a product label and explain rate, PHI, REI and buffer in their own words.
- [ ] A spray with any failed condition is blocked or clearly priced, with the next valid action shown.
- [ ] The rate can never exceed the label maximum through the UI.
- [ ] Wind, buffer and pollinator risks are visible before the spray is committed.
- [ ] Residues and the plant-back date are visible after spraying and at harvest.
- [ ] Inventory and cash move exactly once, and every spray is recorded with conditions and can be reviewed later.

## Core dependencies (out of scope)

- Label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned.
- Residue settlement and certification consequences are engine and scoring rules.
- Which products exist and their label data are catalog data.
- Standard vs strict mode behaviour is an engine rule; the UI must state which mode is active and what it changes.
