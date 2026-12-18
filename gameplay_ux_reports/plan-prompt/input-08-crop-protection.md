# Crop protection products - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-08-crop-protection.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Pest desk is the most policy-aware input surface in the game. It reads a `protectionLabelCatalog` with max rate, wind cap, PHI, REI, rainfast, buffer, plant-back, stage and temperature for each product (`src/_astro/src/game/pest-plan.ts:480-500`, `:525-585`) and renders it as a plain-language panel (`src/_astro/src/components/game/pest-desk.tsx:1968-2062`); a `CropProtectionDrawer` compares spray / release / re-scout options, shows pressure vs threshold, resistance, a bloom-spray hive hazard and a disabled spray reason for provisional profiles (`pest-desk.tsx:1390-1665`). However the *spray form itself* is thin: `spray_field` exposes only `rate_l_ac`, `waterVolumeLPerAc` and `nozzleId` (`src/_astro/src/game/action-fields.ts:565-577`), there is no conditions checklist that passes/fails wind, rain, buffer and re-entry at a chosen hour, no rate hard-cap against the label maximum in the input, no result/residue badge on harvest lots, and no certification-mode state. The label catalog panel even prints the raw `productId` (`pest-desk.tsx:2054-2059`), breaking the "no ids on player surfaces" standard.

## What the prompt asks for

- Let the player scout a pest, pick a labelled product and understand the label in plain language.
- Enforce safe conditions visibly: rate, pre-harvest interval, re-entry interval, buffer, wind and resistance rotation.
- Make drift a real neighbour and pollinator risk, not an invisible number.
- Show residue and the plant-back consequence for the next crop.
- Make certification mode understandable: standard vs strict, and what changes.
- Record everything for an inspection.
- Guided Farm: pest alert on the crop card; `Spray planner` in the field drawer; wind-window chip; buffer ring on the farm map; residue badge on the harvest lot; certification checklist.
- Manual: `More tools` -> `Crop protection` -> `Plan spray` / `Spray`; product shelf with label cards; schema-driven spray form; residue and history panel.
- AI cockpit: a spray trace with product, rate, conditions, resistance group and the model's reason.
- Rate as a bounded stepper (label min/max, default at lowest effective), hard-capped at the label maximum; product picker filtered to target and crop label; hour picker bounded to the day with wind/rain per hour.
- Product shelf cards; plain-language label card; conditions checklist with pass/caution/fail and a fix; spray map with buffer ring; resistance meter; carryover card; exportable application log.
- Before-commit product/cost/wind/buffer/PHI date/pollinator/resistance; on-spray journal and work order; after pest-pressure drop, residue badge and PHI countdown; warnings; in-dialog receipt.
- Tutorials, later layers (IPM, resistance planning, strict mode, `Clean record` badge), failures, crew/automation and AI reasoning.
- Accessibility: text plus icon for pass/caution/fail, units, map list equivalent, keyboard wizard, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Scout / pressure vs threshold | yes | yes | partial | `thresholdStatus` and pressure outlook (`pest-plan.ts:147`; `pest-desk.tsx:140-153`); `ThresholdMeter` (`:1666-1705`) |
| Product label in plain words | yes | yes | no | `ProtectionLabelCatalogPanel` prints max rate, wind cap, PHI, REI, rainfast, buffer, plant-back, stage (`pest-desk.tsx:1979-2035`) |
| Label numbers published | yes | yes | no | `ProtectionLabelRow` with phiDays, reiHours, bufferM, maxWind, plantBackDays (`pest-plan.ts:480-500`, `:525-585`) |
| Plan / confirm a spray | yes | yes | partial | `spray` action (`action-catalog.ts:235-239`); drawer finds a spray action with `field_id` (`pest-desk.tsx:1454-1458`) |
| Rate stepper hard-capped at label max | partial | partial | no | `spray_field.rate_l_ac` is `min 0, unit L/ac` with no max (`action-fields.ts:565-577`) |
| Conditions checklist (wind/rain/buffer/REI) | no | no | no | No checklist component; the label panel is read-only values (`pest-desk.tsx:1979-2035`) |
| Hour picker with wind/rain per hour | no | no | no | Spray form has no hour field (`action-fields.ts:565-577`) |
| Drift / neighbour / pollinator | partial | partial | no | `bloomSprayHiveRisk` warning ("foraging hives are beside this field") (`pest-desk.tsx:1591-1595`); buffer distance only as a number |
| Resistance rotation | yes | partial | partial | `resistanceRisk`, `resistanceHistory`, `resistancePrograms` (`pest-plan.ts:230`, `:338`, `:430`); meter and last-spray mode (`pest-desk.tsx:1612-1635`) |
| Plant-back / carryover | yes | partial | no | `plantBackWindow` / `plantBackGate` (`pest-plan.ts:780`, `:1464`); drawer reads `PlantBackGate` (`pest-desk.tsx:1390-1396`) |
| Residue badge / sale gate | partial | partial | partial | Residue and PHI copy in glossary/language (`glossary.ts:166-171`; `language.ts:352-353`); sale-gate banner (`sale-gate-banner.tsx`); no lot residue badge |
| Certification standard vs strict | no | no | no | Certification desk exists (`certification-desk.tsx`) but no spray-mode state coupled to it |
| Application log / inspection | partial | partial | no | Generic journal/records (`journal-panel.tsx`, `records-dialog.tsx`); spray conditions not structured for export |
| Disabled option with reason | yes | partial | no | `disabledReason` for provisional/out-of-stage spray (`pest-desk.tsx:1471-1480`); buttons use `title={reason}` (`:274`, `:578`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |
| No ids on player surfaces | no | no | no | Label panel prints raw `productId` (`pest-desk.tsx:2054-2059`); picker labels append ids (`entity-options.ts:301-324`) |

## Gaps

- **The label is advisory, the form is unchecked.** The catalog publishes a wind cap, buffer, PHI and REI (`pest-plan.ts:480-500`) but `spray_field` has no hour, wind, buffer or re-entry input (`action-fields.ts:565-577`); nothing checks the conditions before commitment.
- **No hard rate cap in the input.** `rate_l_ac` is `min 0` with no `max` (`action-fields.ts:566`); the label's `maxRateLPerAcre` (`pest-plan.ts:481`) is only displayed (`pest-desk.tsx:1981-1983`).
- **No pass/caution/fail checklist or next-window fix.** The panel is a static table (`pest-desk.tsx:1979-2035`); there is no `Wait until wind drops below X` link to a chosen hour.
- **Raw ids on the surface.** `selected.productId` is printed in the label panel (`pest-desk.tsx:2059`) and product buttons titleCase the id (`:2054`); the prompt requires product names plus `Group 4A` glosses.
- **Buffer ring / map equivalent missing.** The farm map (`components/play/farm-map.tsx`) has no buffer ring or list of creek/neighbour/habitat distances; the label's `bufferM` is a number only.
- **Residue is not shown on harvest lots.** `crop-plan.ts:366-371` can publish `residueKgHa`, but no sale/lot surface pairs it with a projected-vs-settled label (`sale-gate-banner.tsx`).
- **No certification-mode state.** Standard vs strict is an engine rule; the UI cannot state which is active or what changes.
- **AI trace is a tool group.** `decision-trace.ts:65` groups `run_residue_test` under `pest` with no product/rate/conditions payload.
- **Provisional loss band is honest but not a deal.** The drawer disables spray on provisional profiles with a clear reason (`pest-desk.tsx:1471-1480`) but there is no review block gathering rate, cost, wind, buffer, PHI date, pollinator and resistance together.

## Proposed UX

- **Pest alert and planner:** keep the threshold chip and `CropProtectionDrawer` with its Decide / Compare / Review tabs (`pest-desk.tsx:1390-1495`); add a `Wind window` chip sourced from the label's wind cap and the weather panel (`components/play/weather-card.tsx`).
- **Product shelf / label card:** render label names (not ids) with target chips and a plain sentence before the numbers - `Do not spray within N m of the creek`, `Wait N days before harvest`, `Do not re-enter for N hours` - using `ProtectionLabelRow` fields (`pest-plan.ts:480-500`) and `titleCase` names, then the exact numbers (`pest-desk.tsx:1979-2035`).
- **Conditions checklist (new UI inside the shared `ActionDialog`, `action-dialog.tsx:115`):** one row per rule with pass / caution / fail as text plus icon, the current value, the limit and a `Next valid hour` fix. Hour picker bound to the day; wind and rain shown per hour from the weather slice.
- **Rate step:** bounded stepper label min -> max, default at lowest effective, hard-capped with a `Use maximum` button; the label max comes from the published `maxRateLPerAcre` (`pest-plan.ts:481`).
- **Spray map:** reuse `farm-map.tsx` with a buffer ring and a side list equivalent (`creek 22 m, neighbour 90 m, pollinator habitat 40 m`) plus a wind arrow; reduced motion keeps the arrow static.
- **Resistance meter and carryover:** keep the current meter and last-spray mode (`pest-desk.tsx:1612-1635`) and add a carryover card `Next crop: soybeans - plant back after Day N` from `plantBackWindow` (`pest-plan.ts:780`).
- **Deal before commitment / receipt:** a `PreviewPanel` gathering rate, total product, cost, wind at the hour, buffer check, PHI harvest date, pollinator warning and resistance status, with residue labelled `projection` until settled; `ReceiptStage` ends with product, rate, acres, recorded conditions, PHI date and resistance group (`action-dialog.tsx:1043`), and `Spray another field` beside `Done`.
- **Residue at harvest:** add a lot badge with the `projection` vs `settled` distinction from `crop-plan.ts:366-371` and `language.ts:352-353`; the sale dialog shows the gate before the sale.
- **Certification:** show the active mode by name from the Certification desk (`certification-desk.tsx`) and state what changes; no strict-mode behaviour invented.
- **Modes:** Guided Farm gets the alert, planner and checklist; Manual gets `More tools` -> `Crop protection` -> `Plan spray` / `Spray` with the schema form (`schema-form.tsx`) and application log; AI cockpit gets a spray trace with product, rate, conditions, group and reason (`decision-trace-panel.tsx`).

## Data and server needs

- Publish label rows with a product *name* and a `Group 4A` gloss alongside the id (`pest-plan.ts:480-500`) so the shelf can drop raw ids.
- Publish per-hour wind and rain for the planned day so the checklist can evaluate the chosen hour (`src/_elysia/app/src/sessions/observation.ts` weather slice).
- Publish a pre-flight verdict per rule (pass/caution/fail with the limit) in the spray action's preview, and the label max as the input cap (`action-fields.ts:565-577`).
- Publish residue as a projection before settlement and a settled value after (`crop-plan.ts:366-371`; `language.ts:352-353`), with a sale-gate code rendered as plain text, not a raw code.
- Publish which certification mode is active and what it changes (`certification-desk.tsx`).
- Publish a structured application log (date, product, rate, wind, temperature, acres, operator) for inspection (`journal-panel.tsx`).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so labels and scout records are safe to show.

## Accessibility

- Checklist rows use text plus icon for pass/caution/fail, never colour alone (`pest-desk.tsx:1666-1705`).
- Units follow the setting: rates in `L/ac`, wind in km/h or mph, distances in metres or feet (`pest-desk.tsx:1981-2035`).
- The buffer map has a list equivalent; the map is never the only carrier.
- The wizard is keyboard-complete with focus return (`action-dialog.tsx:76`, `:284`) and a blocked condition links to the failing field (`:264` Escape guard).
- Reduced motion removes the wind animation and keeps the arrow static (`hooks/use-reduced-motion.ts`).
- At 360 px checklist, map-list and review stack in one column; rate stepper keeps 44 px targets.
- Axe clean with the spray wizard open; each row's pass/caution/fail is in its accessible name and `Confirm spray` matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a pest can damage a crop and that spraying has rules beyond "kill the bug" (`glossary.ts:166-171`).
- **Likely misconception:** a spray that kills the pest is a good spray. The checklist must make wind, buffer, PHI and re-entry part of the decision, not fine print in the label panel.
- **First success:** plan one spray where every condition passes, confirm it, and see pressure drop with the PHI countdown (`game-ui.tsx:752`).
- **Teaching order:** read a label, check conditions, plan a clean spray, handle a blocked condition, check residues at harvest.
- **Safe practice:** the label and checklist update before anything is queued, so a blocked plan costs nothing (`pest-desk.tsx:1471-1480`).

## Usability risks

- **Spraying past the label rate** - prevention: hard-cap the input at `maxRateLPerAcre` (`pest-plan.ts:481`) with `Use maximum`; recovery: the block explains the cap and keeps the rest of the plan.
- **Ignoring the wind or buffer row** - prevention: each row shows text, value and limit; recovery: the blocked row links to the next valid hour.
- **Forgetting residues at harvest** - prevention: lot badge and PHI countdown (`crop-plan.ts:366-371`); recovery: sale dialog shows residues and certification consequence before the sale (`sale-gate-banner.tsx`).
- **A caution row read as a pass** - prevention: pass/caution/fail are distinct words with values and limits; recovery: the row links to the next valid hour.
- **Residue projection read as a lab result** - prevention: label the pre-harvest figure `projection` (' settling makes it settled) (`language.ts:352-353`); recovery: sale dialog shows the settled value and gate.
- **Spray disabled with no reason** - prevention: `disabledReason` and `title` on buttons (`pest-desk.tsx:1471-1480`, `:274`); recovery: the reason links to the failing condition.

## Emotional experience and pacing

- **Before:** urgency from a pest crossing threshold (`pest-desk.tsx:140-153`).
- **During:** professional focus - label, wind, buffer, resistance group.
- **After:** satisfaction at a clean crop, or a fair warning when the residue gate bites.
- **Peak and ending:** confirming a fully compliant spray is the peak; the harvest sale gate is the ending, where the record matters.
- **Feeling to remove:** the dread that a "clean" spray will fail an inspection later.

## Juice and feedback moments

- **Conditions all pass** (level 1): rows turn to a pass state with values and limits; reduced motion: same; sound: none.
- **Spray confirmed** (level 2): the work-order card posts and the pressure chip drops; reduced motion: instant chip; sound: none.
- **Buffer violation** (level 1): the map ring highlights with the distance list; reduced motion: list only; sound: none.
- **Residue badge at harvest** (level 2): the badge appears on the lot with PHI history; reduced motion: static badge; sound: none.

## Open questions

- Can a student learn a label from the plain-language card alone, or is the exact number needed beside every sentence (`pest-desk.tsx:1979-2035`)?
- Should a caution condition block the spray or only price it?
- How visible should the resistance meter be before it changes a recommendation (`pest-desk.tsx:1612-1635`)?

## Acceptance criteria

- [ ] A student can read a label and explain rate, PHI, REI and buffer in their own words.
- [ ] A spray with any failed condition is blocked or clearly priced, with the next valid action shown.
- [ ] The rate can never exceed the label maximum through the UI (`pest-plan.ts:481`).
- [ ] Wind, buffer and pollinator risks are visible before the spray is committed (`pest-desk.tsx:1591-1595`).
- [ ] Residues and the plant-back date are visible after spraying and at harvest (`pest-plan.ts:780`).
- [ ] Inventory and cash move exactly once.
- [ ] Every spray is recorded with conditions and can be reviewed later (`journal-panel.tsx`).
- [ ] No raw product id appears on the spray surface; products are named and groups read `Group 4A` with a gloss.
- [ ] Rate, wind, temperature, buffer and PHI are bounded, unit-labelled and defaulted, and the rate hard-caps at the label max.
- [ ] The review shows rate, total product, cost, wind, buffer, PHI date, pollinator warning and resistance together, and ends in a receipt (`action-dialog.tsx:1043`).
- [ ] A residue figure is labelled `projection` until settled; at 360 px the wizard has no overflow, 44 px targets and clean axe.

## Core dependencies (out of scope)

- Label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned (`pest-plan.ts:480-500`).
- Residue settlement, certification consequences and standard vs strict mode behaviour are engine/scoring rules; the UI only states the active mode.
- Which products exist and their label data are catalog data.
- Neighbour and pollinator proximity comes from the spatial slice (`src/_elysia/app/src/sessions/observation.ts:5024`); the UI can only draw what is published.
