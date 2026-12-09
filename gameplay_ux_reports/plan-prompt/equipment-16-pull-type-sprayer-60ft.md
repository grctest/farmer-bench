# Pull-type sprayer (60 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Spray is a Guided chore and the sprayer tools are in Manual, but there is no label-gate checklist, weather-window verdict, pollinator notice or residue calendar.

## What the prompt asks for

- Make chemical application responsible and precise: label, rate, window, buffer, pollinator notice and a clean boom.
- Teach label gates as a protective checklist: PHI, REI, plant-back, buffer and pollinator notification.
- Make weather a real decision: wind, humidity, leaf wetness, rain forecast and inversion.
- Make calibration visible: 180-day interval, over-application and overlap waste when overdue, drift notice.
- Keep the spray-to-crop effect legible: pressure falls, residue state is recorded, yield protected.
- Keep every job traceable with product, rate, acres, cost and constraints.
- Provide a Spray Wizard, label card, weather strip, pollinator notice, residue calendar, boom status and spray log.
- Support a qualified operator, a delegated scouting-driven plan and a per-decision audit row in the AI cockpit.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray a field | yes | yes | no | Spray maps to `spray_field` (`action-catalog.ts:73-81`) |
| Product / rate / carrier inputs | partial | partial | no | Generated schema fields (`action-catalog.ts:544-561`); no product label summary |
| Label gates (PHI, REI, plant-back, buffer, pollinator) | no | partial | no | Only an engine refusal with a code; `get_crop_protection_label` output goes to the inbox |
| Weather window verdict | no | partial | no | Manual's Weather card shows today's spray work-window status and 7-day outlook (`weather-card.tsx:136-154`); Guided's HUD shows only high/low/rain (`farm-summary.tsx:63-69`) |
| Wind / humidity / inversion before confirm | no | partial | no | Weather card shows wind/humidity for today; no inversion or verdict in the spray form |
| Pollinator notice action | no | no | no | No notice action is wired to the spray flow |
| Calibration due / over-application cost | no | partial | no | `calibrate_equipment` is a separate tool form; no due banner |
| Drift risk | no | partial | no | `get_drift_risk` is a read-only tool whose output lands in the inbox |
| Boom status / cleanout | no | partial | no | `manage_sprayer` exists in Manual but is a raw form with no status card |
| Residue / PHI calendar | no | no | no | No residue timeline exists |
| Spray log by field and product | partial | partial | no | Local journal and generic records (`records.ts:135`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No label card or gate checklist.** The engine enforces PHI/REI/plant-back/buffer, but the player meets them as a rejection code after submitting, not as green/amber rows with fix actions before commitment.
- **No spray verdict in Guided.** Wind, humidity and rain are absent from the Guided HUD, and there is no "good window until late afternoon" statement in either mode.
- **Pollinator protocol is absent.** No hive/flowering-crop flag and no "Notify beekeeper" action are connected to the wizard.
- **Calibration is disconnected.** The 180-day interval and the over-application/overlap waste lines are not shown; the cost bump is invisible until the ledger moves.
- **Boom state is invisible.** Nozzle health, last cleanout and residual product are only readable by calling `manage_sprayer` and reading the inbox.
- **No residue calendar.** The PHI/plant-back timeline per field does not exist, so a harvest planned inside a PHI window is not flagged in advance.
- **The product picker is plain.** Chemical products are select options without target pests, rate range, PHI or buffer.
- **AI review is absent.** The cockpit does not show product, rate, gates, weather or result per decision.

## Proposed UX

- **Spray Wizard** from the field's Protect chip: field picker with crop stage and pressure, product picker with a label summary, rate and carrier steppers, a constraints checklist, and a live preview.
- **Label card** (expandable): product name, target pests, allowed crops, rate range, PHI days, REI hours, plant-back days, buffer distance, pollinator warning, and a "read full label" expander.
- **Weather window strip:** wind speed and direction as text, humidity, leaf wetness, rain in the next 24 h, temperature, and a verdict.
- **Pollinator notice:** nearby-hive / flowering-crop flag with a one-click "Notify beekeeper" action and its effect on the checklist.
- **Residue calendar:** each field's active PHI and plant-back windows as a timeline, with a harvest-conflict flag.
- **Boom status card:** nozzle health, last cleanout, residual product, condition.
- **Spray log** by field and product with drift/waste notes.
- **Primary flow:** field card "Aphid pressure rising" -> wizard -> checklist resolves gates -> preview with drift risk and cost -> Spray -> pressure and residue update -> log entry.

## Data and server needs

- Promote label data from `get_crop_protection_label` into `TurnContext` (product, PHI, REI, plant-back, buffer, pollinator warning) so the wizard can render it without a tool round-trip.
- Add active residue windows per field, drift risk, boom status and calibration due state to the fields/machinery projections.
- Include wind, humidity and inversion state in the Guided HUD (Manual already receives today's weather and a 7-day outlook via `observation.ts:149-166`).
- Add pollinator proximity / beekeeper notice state (or an enabling tool) to the context.
- Return typed `spray_field` preview details: acres, product, water, hours, diesel, cost, expected pressure reduction, drift risk.
- Record spray passes with product, rate, acres, cost and constraints in typed records.

## Accessibility

- The checklist is a list of actionable rows; each gate's fix is a button; the primary Spray action is last.
- Wind direction is text ("from the west"), not only an arrow.
- Pollinator and PHI warnings use icon + text + colour.
- Reduced motion stops boom animation and chart tweening.
- Units are always shown (ac, L, L/ac, mph or kph, days, hours); money uses separators.
- Tables have headers and do not rely on colour-coded rows.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The label gates (PHI, REI, plant-back, buffer, pollinator) are shown as a checklist before commitment.
- [ ] Weather refusal is explained with a next window.
- [ ] An overdue calibration visibly increases chemical use/cost and shows a calibrate action.
- [ ] The pest/disease effect and the residue timer are visible after the pass.
- [ ] Chemical, water, hours and cash each change exactly once.
- [ ] A failed or rejected job leaves the field and inventory unchanged.
- [ ] The spray log is inspectable per field and product.

## Core dependencies (out of scope)

- The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned.
- Label data, PHI/REI/plant-back values and buffer rules must come from the engine/catalog; the UI renders them rather than hard-coding.
- Boom cleanout/drain behaviour and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state.
- Chemical prices, diesel pricing, repair quotes and auction economics are engine numbers.
