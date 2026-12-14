# Weed programme - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/41-weed-program-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pests and Crop desks already show mode history with resistance advice, a weed-window planner with weeder and hoe buttons, cover-mix credit and separate spray-label checks, but there is no Weed program card, no scouting sheet, no Seedbank drawer and no programme comparison, and the seedbank is deliberately banded rather than exposed.

## What the prompt asks for

- A Pest desk with a Weed program card and a per-field scouting sheet: species, size, pressure against a threshold and a seedbank projection.
- A Seedbank drawer with the current estimate, trend, drivers (escapes, control, cover crop, decay) and an honest unavailable state.
- A resistance strip: one chip per mode used, streak count, a warning when a streak is long, and the products at risk.
- A pass planner with spray, weed, hoe and till tabs, each showing cost, effect preview, label rows and seedbank consequence.
- Tillage and rotation understood as tools with residue, erosion and rotation-memory consequences before the system changes.
- Label checks for crop stage, rate, buffer, wind, rainfast, PHI and REI before every pass.
- A season-end programme comparison: rotated chemistry, mechanical control and treadmill chemistry.
- Warnings for same mode three passes running, pressure above threshold, a failed mechanical pass spreading seed and tillage conflicting with residue policy.
- Full keyboard path, word-plus-shape pressure bands, units, a sparkline text alternative, reduced motion and glossary terms.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed program card with species, stage, pressure, seedbank, resistance | partial | no | no | `PestDesk` weed group (`pest-desk.tsx:673-715`); field observations publish `weedStage` and a bounded `weedPressure` (`observe-views.ts:2938-2964`); no per-field card |
| Pressure against a threshold | partial | partial | no | `ThresholdMeter` for a selected record only (`pest-desk.tsx:759-812`); `weedPassPlan` shows a pressure percent with no threshold (`field-ops-plan.ts:104-175`) |
| Scouting sheet with species, size, escapes | no | partial | no | `scout_field` exists (`field-work.ts:698`); `get_scouting_history` (`info-economy.ts:759`); no species table in the UI |
| Seedbank drawer with estimate, trend, drivers | partial | partial | partial | Only a stage band reaches the field view (`observe-views.ts:2940-2964`); the projection appears as alert prose (`observe-alerts.ts:2264-2310`); `get_field_status.weedRisk` in Manual (`observability.ts:427-505`) |
| Resistance strip with streak and at-risk products | partial | partial | no | `resistanceHistory` (`pest-plan.ts:337-402`), `ModeMeter` (`pest-desk.tsx:826-857`), `resistanceAdvice` (`:405-413`); no streak warning before a spray |
| Pass planner with cost, control, label, seedbank | partial | partial | no | `FieldPassPlanner` (`field-pass-planner.tsx:202-271`) and `WeedRow` (`:116-171`); `spray` is generic (`action-catalog.ts:106-114`); `tillage` action (`:190-198`) |
| Mechanical pass seedbank consequence | partial | partial | no | `weedPassPlan` refusal and injury warning (`field-ops-plan.ts:137-156`); no seedbank effect is computed or shown |
| Tillage residue, erosion, rotation memory | partial | partial | no | `set_tillage_system` (`field-work.ts:1692`); cover-mix credit (`field-ops-plan.ts:177-217`); rotation history in `crop-desk.tsx:1040-1067` |
| Label rows: pass, advisory or block, with reason | partial | partial | no | `labelChecks` (`input-plan.ts:559-610`) renders in the Crop desk (`crop-desk.tsx:508`), disconnected from the pass dialog |
| Programme comparison: rotated, mechanical, treadmill | no | no | no | No component or projection compares weed programmes |
| Warnings for streak, over-threshold, mature-weed spread, tillage conflict | partial | no | no | Resistance advice and `weedPassPlan.refusal` only; no tillage-conflict warning |
| Journal line with pressure before/after, mode, streak, cost | partial | no | no | Local journal with generic result lines (`language.ts:132-152`) |
| AI weed view with calls, deltas and rejected codes | no | no | partial | `AIScreen.tsx` logs and timeline; rejected codes in the transcript (`history-desk.tsx:98-100`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no Weed program card. `PestDesk` is a record list plus a selected-record detail card, and the weed group is one section among seven (`pest-desk.tsx:673-715`).
- The seedbank is intentionally not a raw wire value: the field view publishes only a stage band and a bounded pressure (`observe-views.ts:2940-2964`), `weed_projection:*` ids are excluded from deadlines and settlement inputs (`observe-alerts.ts:507-530`; `observe.ts:3622-3629`), and no structured drawer exists to show the estimate, trend or drivers.
- `WeedRow` shows a pressure percent but no threshold line and no seedbank consequence, so the player cannot judge "spray or not" from it (`field-pass-planner.tsx:133-145`).
- The resistance history is record-driven; spray passes persisted as work orders can be missed, and there is no per-field, per-product streak warning before the next spray.
- There is no scouting sheet table (species, count band, size, escape flag, advice) and no map toggle.
- Label checks are a separate Crop desk section, not a row inside the pass preview, so the block reason and the pass decision are on different screens.
- Mechanical pass buttons prefill only the field id (`field-pass-planner.tsx:155-166`); there is no cost, control band or seedbank preview.
- There is no programme comparison or weed season recap; `HistoryDesk` is generic run history (`history-desk.tsx:228-253`).
- No tillage-conflict warning exists before `set_tillage_system` posts.
- No weed-specific AI view; the cockpit is a log and timeline.

## Proposed UX

- **Weed program card** in the Pests desk (field-first, beside the pest card): field name, crop and stage, top three species chips, a pressure band with a labelled threshold line, a seedbank sparkline labelled "estimated", a resistance chip and one primary next action.
- **Scouting sheet**: a table of species, count band, size, escape flag and recommended action, copyable as text, with a map toggle when zones exist. Empty state: "No weeds scouted yet. Open a field and scout it to see species and pressure."
- **Seedbank drawer**: a banded estimate (low/watch/high) with a trend arrow and driver rows - escapes, control, cover crop, decay - each with its direction. When the projection is unavailable: "Seedbank projection unavailable this tick", with no guess.
- **Resistance strip**: one chip per mode used on the selected field, a streak count, and at three or more a calm warning listing at-risk products and alternative modes that fit the crop stage.
- **Pass planner**: tabs Spray / Weed / Hoe / Till. Each shows cost, expected control band, label rows with pass, advisory or block plus a reason, and the resistance and seedbank band after the pass.
- **Mechanical pass card**: mature-weed warning, expected seed spread, and the cost before activation.
- **Tillage preview**: residue, erosion and rotation-memory notes before the policy is recorded.
- **Programme comparison**: three columns at season end - rotated, mechanical, treadmill - with cost, pressure, seedbank band and yield, each line carrying its source.
- **Primary flow**: open the field -> scout -> read pressure against the threshold -> choose a pass with a different mode or a mechanical control -> preview cost, label and effects -> confirm -> watch the pressure band and mode history update.

## Data and server needs

- Extend `PestDeskView` (`protocol.ts:986-992`) with weed rows per field: field id, species list, pressure, threshold, stage band, escapes, last modes and seedbank band (never the raw seedbank).
- Expose a per-field mode history with counts and last day from persisted state so the resistance strip is engine truth, not a record scan.
- Add seedbank trend and driver deltas as a bounded advisory projection with an explicit `basis: 'advisory-projection'` and `settlementInput: false` marker, mirroring the existing weed alert pattern (`observe-alerts.ts:2264-2310`).
- Extend `PreviewResult.details` for spray and mechanical passes with cost, expected control band, mode streak after and seedbank band after.
- Add a tillage preview that reports residue, erosion and rotation notes before the policy posts.
- Keep the hidden seedbank redaction intact: the UI renders a band, not a number, unless the engine deliberately publishes one.
- Add a programme-comparison read at season level, or return unavailable with a reason.

## Accessibility

- Keyboard path: map -> Pests -> field -> planner tab -> dialog -> confirm; `ActionDialog` is focus-trapped and must restore focus to the pass row.
- Pressure bands carry a word (low, watch, over) and a shape as well as colour; `ThresholdMeter` already prints a numeric "pressure / threshold" caption.
- Units everywhere: plants/m2, %, L/ac, $, days, with tabular figures.
- The seedbank sparkline needs a text summary and a table toggle; the resistance history already uses a real table with a caption.
- Reduced motion stops the pressure-meter and sparkline animation; the number is final (`global.css:216-219`).
- 8th-grade copy with glossary entries for seedbank, mode of action, resistance, rainfast and PHI.

## Player mental model and learnability

- **Prerequisites:** weeds compete with crops, sprays have modes of action, some control is mechanical, and a season has stages.
- **Likely misconception:** more spraying means cleaner fields. The resistance strip and the seedbank band must show that repeats of one mode raise resistance and that escapes feed the bank.
- **First success:** a scouted field where one pass visibly drops pressure below the threshold.
- **Teaching order:** scout and threshold, then spray with one mode, then rotate, then mechanical, then tillage and rotation.
- **Safe practice:** practice mode with a light-pressure field; scouting is free and a pass is previewed with cost and resistance effect before it runs.

## Usability risks

- **Pressure is sprayed below the threshold** - prevention: the meter shows the threshold line and the pass cost; recovery: the preview states the expected gain honestly, including "small".
- **Resistance builds silently** - prevention: the strip is always visible and names the streak; recovery: the warning lists at-risk products and alternative modes.
- **A failed mechanical pass spreads seed** - prevention: the planner warns when weeds are mature; recovery: the seedbank drawer shows the increase and names the pass that caused it.
- **Trust risk: the seedbank band is trusted as exact** - prevention: the band is labelled an estimate with its uncertainty and basis; recovery: the drawer explains the projection's drivers instead of showing a number.

## Emotional experience and pacing

- **Before:** curiosity as the field opens.
- **During:** detective work on species and pressure, then a deliberate choice of tool.
- **After:** quiet satisfaction when the bank trends down; caution when a streak warns.
- **Peak and ending:** the peak is a field below threshold with a falling seedbank; the ending is the programme comparison. Make restraint feel like the smart move.

## Juice and feedback moments

- **Threshold crossed down** (level 2): the pressure band steps below the line and the species list shrinks to survivors; reduced motion: static band and list; sound: none.
- **Mode rotated** (level 1): the new mode chip joins the strip with the streak reset to one; reduced motion: static chip; sound: none.
- **Resistance warning** (level 2): a calm amber card names the mode, the streak and an alternative; reduced motion: static card; sound: one low note, opt-in.
- **Programme comparison** (level 3): the three columns settle, seedbank last; reduced motion: final columns; sound: none.

## Open questions

- Is the threshold best shown as a line on a meter or as a written band with advice?
- Should mechanical passes be taught before sprays for first-time players?
- How much of the seedbank model should the drawer expose without overwhelming?
- Is a banded seedbank enough for the lesson, or does the student need a number with an error range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Pressure is always shown against the threshold, never as a bare number.
- [ ] The mode-of-action streak and resistance risk are visible before each spray.
- [ ] A mechanical pass shows its cost and its seedbank consequence before activation.
- [ ] Label rows state pass, advisory or block with a reason before any spray.
- [ ] The seedbank estimate is labelled as an estimate, with an honest unavailable state when it cannot be projected.
- [ ] The resistance strip names the mode streak before the next spray, not only in a history table.
- [ ] A mechanical pass names its mature-weed seed-spread risk before it activates.
- [ ] The scouting sheet can be copied as text and carries one row per species with an escape flag.
- [ ] The seedbank drawer says the projection is unavailable rather than showing a guessed number.
- [ ] A pass preview states the expected control band honestly, including when it is small.
- [ ] The programme comparison lines each have a source and do not mix engine values with UI estimates.
- [ ] Weeds under threshold are distinguishable from weeds over threshold without colour.
- [ ] Tillage changes show residue and erosion notes before the policy is recorded.

## Core dependencies (out of scope)

- Seedbank dynamics, herbicide carryover decay and resistance increments are engine models.
- Weed-control efficacy for sprays and mechanical passes is engine truth.
- Label rules, PHI/REI and worker-injury consequences are engine authority.
- Yield, quality and lot value effects flow through the general crop engine.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Weed program card. `PestDesk` is a record list plus a selected-record detail card, and the weed group is one section among seven (`pest-desk.tsx:673-715`).
  - The seedbank is intentionally not a raw wire value: the field view publishes only a stage band and a bounded pressure (`observe-views.ts:2940-2964`), `weed_projection:*` ids are excluded from deadlines and settlement inputs (`observe-alerts.ts:507-530`; `observe.ts:3622-3629`), and no structured drawer exists to show the estimate, trend or drivers.
  - `WeedRow` shows a pressure percent but no threshold line and no seedbank consequence, so the player cannot judge "spray or not" from it (`field-pass-planner.tsx:133-145`).
  - The resistance history is record-driven; spray passes persisted as work orders can be missed, and there is no per-field, per-product streak warning before the next spray.
  - There is no scouting sheet table (species, count band, size, escape flag, advice) and no map toggle.
  - Label checks are a separate Crop desk section, not a row inside the pass preview, so the block reason and the pass decision are on different screens.
  - Mechanical pass buttons prefill only the field id (`field-pass-planner.tsx:155-166`); there is no cost, control band or seedbank preview.
  - There is no programme comparison or weed season recap; `HistoryDesk` is generic run history (`history-desk.tsx:228-253`).
  - No tillage-conflict warning exists before `set_tillage_system` posts.
  - No weed-specific AI view; the cockpit is a log and timeline.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
