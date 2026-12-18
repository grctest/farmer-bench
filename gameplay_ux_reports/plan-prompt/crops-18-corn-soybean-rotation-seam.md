# Corn-to-soybean rotation seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a naming trap worth recording. The field-history model is real: the server slices the last four seasons per field and computes a rotation verdict (`src/_elysia/app/src/sessions/observation.ts:4685-4726`, published at `:5372-5379`), the client reads seasons, yield per acre, accepted/rejected/penalised, penalty factor, consecutive years, required interval, reasons and advice (`src/_astro/src/game/crop-plan.ts:1012-1108`), and the crop desk renders a Rotation timeline plus a field chip (`src/_astro/src/components/game/crop-desk.tsx:1885-1913`, `:1922-2035`). The causal story is also present: a rotation hint says "continuous-crop penalty risk", "soybean banked legume N in the soil" and, for an oilseed, "fixes no nitrogen of its own" (`crop-plan.ts:540-557`), and the nitrogen planner shows advisory "legume X" credits (`crop-desk.tsx:888-901`). What is missing is the *seam* as a played event: no two-cycle comparator, no harvest reconciliation that itemises corn removal and soybean fixation in lb N/ac, and no durable proof that a broken sequence fails safely. Note that `HistoryDesk` is a **run transcript/timeline** desk (`src/_astro/src/components/game/history-desk.tsx:941-1024`), not field history — an old lead could mistake it for the rotation story.

## What the prompt asks for

- Make multi-season planning visible: what each field grew, in order, and what it carries forward.
- Show the continuous-corn penalty and its release when soybean intervenes.
- Show the soybean establishment bonus after corn and the legume nitrogen credit at harvest.
- Prove the hand-off is durable: the same rotation works twice, a broken sequence fails safely.
- Teach why rotation is agronomy, not just a menu choice.
- Guided Farm: rotation story card with last four crops and a next-crop suggestion explaining bonus or penalty.
- Manual: field history panel, crop planner with rotation-warning chip, harvest nutrient reconciliation.
- AI cockpit: two-cycle replay showing penalty, establishment bonus and N hand-off as separate events.
- Next crop is a picker whose options carry the rotation-effect chip; comparator selects two plans from farm history, not typed years.
- History rows expand in place; a history gap is a flagged row with a repair action.
- Accessibility: keyboard timeline rows announced "Year N: corn, penalty applied", text+icon, tabular lb N/ac, 360 px, 44 px, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field history / last four crops | partial | partial | no | Rotation timeline table shows Year, Crop, Yield/acre (`crop-desk.tsx:1938-1984`); server slices last four (`observation.ts:4689`) |
| Rotation chip on the field | yes | yes | partial | Field chip shows accepted/penalised/rejected, penalty factor and first reason (`crop-desk.tsx:1885-1913`) |
| Continuous-corn penalty explanation | partial | partial | no | Penalty factor, consecutive years and reasons shown (`crop-desk.tsx:1990-2021`); no 5/10/15% step or cap named |
| Soybean release / rotation reset | partial | partial | no | Rotation hint says "soybean banked legume N in the soil" (`crop-plan.ts:549-553`); no reset celebration |
| Establishment bonus after corn | partial | partial | no | Establishment credit exists but is plant-population based (`field-stand-card.tsx:543-570`); rotation-specific bonus not published |
| Legume N credit visible | partial | partial | no | Advisory "legume X" N credit in the planner (`crop-desk.tsx:888-901`; `input-plan.ts:386,467`); no harvest reconciliation |
| Harvest nutrient reconciliation | no | no | no | Harvest action help is generic (`action-fields.ts:1163-1165`); no removal/fixation/soil-pool lines |
| Two-cycle comparator | no | no | no | No comparator; `HistoryDesk` is a run transcript desk (`history-desk.tsx:941-1024`) |
| History gap / repair flow | no | no | no | Server slices available seasons; no flagged gap row or repair action |
| Crop picker with rotation chip | partial | partial | no | Plant action targets a field (`action-catalog.ts:263-272`); crop options come from name/id pairs (`entity-options.ts:171-200`) |
| Harvest summary / ledger row | partial | partial | no | Ledger and settlement views exist but no N banking line (`settlement-preview.ts` generic) |
| AI replay of penalty/bonus/hand-off | no | no | no | Generic job log/timeline (`AIScreen.tsx:62-90`, `:243-297`) |

## Gaps

- **The penalty is a factor, not a story.** The chip shows `×factor` and consecutive years (`crop-desk.tsx:1906-2008`) but never names the 5/10/15% step or its cap, and the view admits "Per-year penalty in bushels and dollars … are not published in this view" (`:2027-2030`).
- **No harvest reconciliation.** The settlement and harvest surfaces carry no corn-removal, soybean-fixation or soil-pool lines; the only legume credit is an advisory planner row (`crop-desk.tsx:888-901`).
- **No two-cycle comparator.** The existing history desk is for run transcripts (`history-desk.tsx:941-1024`), so durability cannot be demonstrated.
- **No history-gap treatment.** A missing year is simply absent from the season rows (`crop-desk.tsx:1957-1963`), with no flag or repair explanation.
- **Establishment bonus is mislabeled risk.** The only establishment credit on a field card is plant-population based (`field-stand-card.tsx:543-570`), not the rotation bonus after corn.
- **The next-crop picker carries no effect chip.**

## Proposed UX

- **Rotation story card.** Keep the four-row timeline (`crop-desk.tsx:1922-1984`), make each row expand in place, and add a next-crop suggestion whose picker options carry chips: "soybean after corn: establishment bonus", "corn after corn: 5/10/15% yield penalty, capped". The chip says "expected" and the confirm dialog repeats it as a factor.
- **Confirm dialog.** Restate rotation effect, seed cost and expected yield factor before seed is booked; soybean is a one-click alternative to a penalised corn plan. Use the action dialog preview stage (`action-dialog.tsx:115,427-428`).
- **Rotation reset moment.** When soybean breaks a corn streak, the field chip flips from amber penalty to bonus with a worded celebration at juice 2-3 in Guided Farm, level 1 in Manual.
- **Harvest reconciliation receipt.** Inside the dialog: "Corn removed X lb N. Soybean fixed Y lb N. Your soil pool changed by Z." with units (lb N/ac), a link back to the history row it wrote, and "Plan next year". If harvest fails, say no nitrogen was banked and write no history row.
- **Two-cycle comparator.** A small chart replaying the same rotation twice with second-cycle values; select two real plans from farm history, never typed years. The AI cockpit shows penalty, establishment bonus and N hand-off as separate, inspectable log events at juice 0-1.
- **History gap row.** A flagged row with a "repair history" explanation that states assumptions conservatively and never blocks play.
- Reuse **Records/Crop guide**, **farm map**, **field card**, **action dialog**, **plan tray**, **journal/inbox**, **history desk** (for evidence, not the field story), **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish the penalty step and cap per consecutive year in the rotation verdict; currently only a penalty factor and reasons are projected (`crop-plan.ts:1012-1021`; `observation.ts:4698-4726`).
- Publish an itemised harvest reconciliation: corn N removal, soybean fixation and soil-pool change in lb N/ac. The planner's legume credit is advisory today (`input-plan.ts:386,467`; `crop-desk.tsx:888-901`).
- Publish a rotation establishment bonus distinct from the plant-population credit (`field-stand-card.tsx:543-570`).
- Publish gap flags/repair assumptions and two comparable rotation plans for the comparator.
- Redaction: a missing history year is a flagged gap, never a zero row.

## Accessibility

- The four-year timeline is keyboard navigable; each row is announced "Year N: corn, penalty applied", matching visible content.
- Effects use text and icon as well as colour; numbers are tabular with units (lb N/ac, %, bu/ac).
- Reduced motion keeps the timeline static; the comparator has a table alternative.
- At 360 px the timeline and comparator fit with no horizontal overflow; each row expands from a 44 px target; axe reports no serious/critical violations.

## Player mental model and learnability

- **Prerequisites:** grown corn and soybean at least once; can read a field history row.
- **Likely misconception:** rotation is a menu preference. The timeline and amber chip show a carried agronomic effect (`crop-plan.ts:540-557`).
- **First success:** plan soybean after corn, see the bonus in the confirm dialog, find the legume credit in the harvest reconciliation.
- **Teaching order:** reading history, continuous-corn penalty, soybean release, N hand-off, two-cycle comparator, repairing a gap.
- **Safe practice:** the next-crop preview shows the effect before seed is booked; the comparator replays the rotation twice without risk.

## Usability risks

- **Repeating corn without seeing the penalty** - prevention: chip names the step and cap before planting; recovery: soybean is a one-click alternative.
- **Missing history year read as zero** - prevention: "history gap" flag with conservative explanation; recovery: repair flow never blocks play.
- **Nitrogen expected after a failed harvest** - prevention: summary states what will be banked before the work order; recovery: says none was banked and writes no row.
- **Penalty shown as one flat number** - prevention: chip names the step and the triggering year; recovery: comparator replays the curve.
- **Rotation chip read as a guarantee** - prevention: "expected" label and factor in confirm; recovery: harvest receipt reconciles settled numbers.

## Emotional experience and pacing

- **Before:** long-view satisfaction of seeing the farm as a chain across years.
- **During:** puzzle-solving focus as penalty, bonus and N hand-off line up.
- **After:** the click of a rotation reset, or a fair underperformance explanation.
- **Peak and ending:** the "rotation reset" celebration is the peak; the two-cycle comparator is the ending. Remove the feeling that last year's choices are invisible.

## Juice and feedback moments

- **Rotation reset** (level 3): field card celebrates and the chip flips to bonus; reduced motion: text and colour swap; sound: opt-in chime.
- **Harvest reconciliation** (level 1): removal, fixation and soil-pool change itemise line by line; reduced motion: same table; sound: none.
- **Two-cycle comparator** (level 2): second cycle settles beside the first; reduced motion: static chart with values; sound: none. Policy from `juice.ts:4-34`.

## Open questions

- Does a four-year timeline fit on the field card without crowding it?
- Is the 5/10/15% penalty legible as a curve, or does it need a projected-yield example?
- Should the comparator ever recommend a rotation, or only display outcomes?

## Acceptance criteria

- [ ] The last four crops are visible on a field without opening a report.
- [ ] Continuous-corn penalty and soybean release are explained before planting.
- [ ] The legume N credit appears in the harvest summary and ledger.
- [ ] A missing history year produces a gentle warning, not a silent skip.
- [ ] The same rotation can be run twice with a consistent second cycle.
- [ ] Keyboard-only navigation reaches history and planner; crop/seed/machine are pickers.
- [ ] Rotation effect is labelled expected and reconciled to settled harvest numbers.
- [ ] The harvest receipt itemises removal, fixation and soil-pool change with lb N/ac units.
- [ ] The timeline fits 360 px with no overflow and no serious/critical axe violations.
- [ ] A history gap is announced in words and never rendered as a zero row.

## Core dependencies (out of scope)

- Field-history persistence beyond the current year and rotation acceptance/bonus (server state).
- The continuous-corn penalty curve reaching harvest yield for the UI to be truthful.
- Legume nitrogen fixation and corn removal settlement exposed as itemised values.
- Publishing the penalty step/cap, establishment bonus and gap flags.
