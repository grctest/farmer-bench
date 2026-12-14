# Row hoe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-26-row-hoe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the weed row shows row spacing when the engine publishes it, a crop-injury percentage and a dedicated `Row hoe` action, but canopy status, days to closure, operator skill, the closed-canopy refusal and the booked-injury outcome have no surface.

## What the prompt asks for

- Make inter-row work feel precision-oriented: row spacing, crop stage, canopy and operator skill all matter.
- Teach the crop-injury trade-off: a pass too close or too late hurts the crop.
- Make the row hoe the cheap, skilled alternative to the wide weeder.
- Refuse wrong conditions clearly: closed canopy, solid-seeded crop, misaligned rows.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Trace every pass to weed reduction and any crop injury.
- Provide an Inter-row window card, a Row Hoe Planner, an injury warning and a canopy-closed refusal.
- Queue passes with a canopy guard and show the AI's skill match, acres, weeds removed, injury booked and fuel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Row spacing and crop stage visible | partial | partial | no | Row spacing renders only when a zone publishes `rowSpacingM` (`field-pass-planner.tsx:128-132`; `observe-views.ts:2946-2951`); crop stage is not shown in the row; the AI sees only tool calls |
| Canopy status / days to closure | no | no | no | Nothing in the field projection carries canopy cover or a closure clock (`observe-views.ts:2943-2970`) |
| Injury risk warning | partial | no | no | `injuryWarning` from `hoeInjuryRisk` (`field-ops-plan.ts:151-156`; `observe-views.ts:2961-2966`); no cause, no skill, no remedy |
| Operator skill match | no | no | no | The engine reads the operator's skill (`crop-operations.ts:1672-1676`); the planner never shows it |
| Closed-canopy / non-row refusal | partial | no | no | The broadcast-crop refusal exists (`field-ops-plan.ts:139-141`) and the row-hoe button disables for non-row crops (`field-pass-planner.tsx:159-166`); no canopy check |
| Row-hoe action with field and operator | yes | partial | partial | `weed-hoe` fixes `operation: weed, tool: row_hoe` (`action-catalog.ts:85-95`); Manual uses the generic form (`scheduler.ts:340-360`) |
| Row-hoe asset page | partial | partial | partial | Generic dossier (`equipment-desk.tsx:758-1261`); machine care wizard (`machine-care-wizard.tsx:24-80`) |
| Shop compare against the mechanical weeder | no | no | no | Prices exist (`equipment.json:663-688` weeder at $9,000; `690-714` row hoe at $4,000); the shop tab is one `Buy machinery` button (`shop-dialog.tsx:126-136`) |
| Hoeing log with injury | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The canopy clock - the core tension - is missing.** No projection carries canopy cover or days to closure, so the player cannot feel "hoe now or lose the window" (`observe-views.ts:2943-2970`).
- **Operator skill is invisible.** Injury risk is shown as a bare percentage (`field-ops-plan.ts:151-156`) while the engine's main cause is the assigned worker's skill (`crop-operations.ts:1672-1676`); there is no skill chip, picker or crew shortcut.
- **The closed-canopy refusal does not exist.** Only a non-row refusal is implemented (`field-ops-plan.ts:139-141`), and the prompt's "cannot reach the row without damage" case is unhandled.
- **Injury is booked but never reported.** A pass can lower the stand (`crop-operations.ts:1661-1700`) yet the row shows no "injury booked" line and the log records nothing; the crop card does not attribute it.
- **Depth and hours are not exposed.** The planner has no depth control and the row hoe's catalog `acres_per_hour` is null (`equipment.json:690-714`), so time and fuel cannot be estimated.
- **The cheap-but-skilled trade-off is never stated.** The weeder and hoe differ only by button label; the price difference and the row-specific limitation are not compared anywhere.
- **Misaligned rows are not detected in the UI.** The field picker lists all fields; row geometry comes only from zone data when present.

## Proposed UX

- **Inter-row card** per row-crop field: `Rows 0.75 m · canopy open · closes in 4 days`, a canopy strip `Open | Closing | Closed`, an injury chip `Injury risk 8%`, and a primary `Hoe now` that becomes a quiet `Hoe anyway` after closure.
- **Row Hoe Planner** dialog: row spacing, crop stage, canopy bar, weed stage, trafficability; an operator picker with skill badges (`Novice`, `Competent`, `Skilled`) and the spacing they suit; a depth control when the engine accepts one; a preview of `Weeds removed est.`, `Injury risk`, `Fuel`, `Hours`, `Cost`.
- **Closed-canopy refusal card**: `The canopy is closed - the hoe cannot reach the row without damage` with `Wait for harvest` and `Spray instead` buttons.
- **Skill warning** above the confirm: `Operator skill is low for this spacing - injury risk elevated` with a `Pick a skilled operator` shortcut into the crew panel.
- **After-pass line**: `Injury booked: 2% stand damage` on the crop card and in the row, with the reason `low-skill operator at 0.75 m rows`.
- **Shop compare card**: `Row hoe - $4,000 - precise, row-specific, needs skill` vs `Mechanical weeder - $9,000 - wider, faster, more forgiving`.
- **Asset page**: condition ring, hours, service due, attached tractor and the last passes with injury.
- **Primary flow:** field card `Rows aligned - canopy open - 4 days before closure` -> planner -> operator match -> preview -> confirm -> weeds fall, injury booked or not -> log -> next pass before closure.
- **AI cockpit:** a row-hoeing group in the decision trace with spacing, skill, acres, weeds removed, injury booked and fuel (`decision-trace-panel.tsx:190-200`).

## Data and server needs

- Publish canopy cover and days-to-closure in the field view (`observe-views.ts:2943-2970`); if the engine cannot derive them, this is a core dependency, not UI copy.
- Publish crop stage next to row spacing so the planner can show both (`observe-views.ts:2952-2955`).
- Expose operator skill in the worker projection the planner reads (`crop-operations.ts:1672-1676`; `protocol.ts:1203`).
- Add the booked-injury outcome (stand or yield-potential change) to the turn result details so the row and log can attribute it (`protocol.ts:1231-1248`).
- Add `acres_per_hour` for the row hoe to the catalog or derive hours from width and a published speed (`equipment.json:690-714`).
- Emit a typed hoeing record (field, day, spacing, skill, weeds removed, injury) for the log and asset page.

## Accessibility

- Canopy status uses words plus a bar, not color alone; the days-to-closure number is always text.
- Injury warnings use icon plus text and state the cause.
- The planner is fully keyboard operable; the operator picker is a listbox with `aria-activedescendant`.
- Reduced motion removes field animation; the weed and injury numbers still update.
- Units shown: ac, h, L, hp, m, in/cm; row spacing is explained ("the gap between planted rows"); tables have headers.

## Player mental model and learnability

- **Prerequisites:** a planted row crop, and the idea that rows have spacing.
- **Likely misconception:** the hoe is safe as long as it is between rows. Operator skill, crop stage and canopy closure all change the injury risk, so the planner must show them together.
- **First success:** the guided pass with a skilled operator, watching weeds fall with no injury booked.
- **Teaching order:** row spacing and canopy, skill match, depth, the closed-canopy refusal, then service.
- **Safe practice:** a rejected pass does not double-hoe or double-charge, and a forced low-skill pass records and explains any injury.

## Usability risks

- **Hoeing after canopy closure** - prevention: the canopy strip and days-to-closure before the action; recovery: the refusal offers wait or spray.
- **Assigning a low-skill operator** - prevention: the skill chip and injury warning before confirm; recovery: injury is recorded and explained if forced.
- **Misaligned rows or wrong crop** - prevention: the field picker filters to row crops and flags missing row geometry; recovery: the refusal names the alternative implement.
- **Treating injury as invisible (trust)** - prevention: injury risk is in the preview in percent and in words; recovery: the crop card and log show the booked injury.

## Emotional experience and pacing

- **Before:** precision mindset - cheap and unforgiving.
- **During:** careful close work, watching the canopy clock.
- **After:** satisfaction if clean; a lesson if the crop is nicked.
- **Peak and ending:** finishing before canopy closure is the peak; the injury/weed log is the ending. Remove the overconfidence of a careless pass.

## Juice and feedback moments

- **Hoe pass** (level 2): inter-row weeds clear while the crop row stays intact on the map; reduced motion: instant; sound: scrape, opt-in.
- **Canopy strip** (level 1): the days-to-closure count ticks down; reduced motion: same; sound: none.
- **Injury warning** (level 1): an amber icon beside the skill chip; reduced motion: same; sound: none.
- **Injury booked** (level 1): the crop card shows the damage with a reason; reduced motion: same; sound: none.

## Open questions

- Is operator skill a fair mechanic, or does it punish students for a crew they cannot see?
- How tight should the injury window be between "safe" and "damaging"?
- Does the row hoe need a shop comparison with the mechanical weeder, or is that noise?

## Acceptance criteria

- [ ] A student can hoe a row crop and see the weed and injury outcome without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Row spacing, crop stage and canopy status are visible before confirming.
- [ ] A closed canopy or non-row crop is refused with a reason and a next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Booked injury is attributed on the crop card and in the log.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The hoeing log persists and records injury.
- [ ] Retrying a rejected pass does not double-charge or double-hoe.

## Core dependencies (out of scope)

- The weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI warns rather than claiming a hard block.
- Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog; the missing row-hoe capacity figure is a catalog entry.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
- **Still open** (this report's own Gaps):
  - **The canopy clock - the core tension - is missing.** No projection carries canopy cover or days to closure, so the player cannot feel "hoe now or lose the window" (`observe-views.ts:2943-2970`). - still open
  - **Operator skill is invisible.** Injury risk is shown as a bare percentage (`field-ops-plan.ts:151-156`) while the engine's main cause is the assigned worker's skill (`crop-operations.ts:1672-1676`); there is no skill chip, picker or crew shortcut. - still open
  - **The closed-canopy refusal does not exist.** Only a non-row refusal is implemented (`field-ops-plan.ts:139-141`), and the prompt's "cannot reach the row without damage" case is unhandled. - still open
  - **Injury is booked but never reported.** A pass can lower the stand (`crop-operations.ts:1661-1700`) yet the row shows no "injury booked" line and the log records nothing; the crop card does not attribute it. - still open
  - **Depth and hours are not exposed.** The planner has no depth control and the row hoe's catalog `acres_per_hour` is null (`equipment.json:690-714`), so time and fuel cannot be estimated. - still open
  - **The cheap-but-skilled trade-off is never stated.** The weeder and hoe differ only by button label; the price difference and the row-specific limitation are not compared anywhere. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - **Misaligned rows are not detected in the UI.** The field picker lists all fields; row geometry comes only from zone data when present. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
