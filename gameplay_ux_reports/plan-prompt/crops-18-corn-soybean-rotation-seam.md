# Corn-to-soybean rotation seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field history timeline and a rotation verdict are already player-facing with a penalty multiplier, consecutive years, interval and reasons, but the continuous-corn 5/10/15 curve, the soybean hand-off, the harvest nitrogen reconciliation and a two-cycle comparator are not shown, and a history gap has no repair path.

## What the prompt asks for

- Make multi-season planning visible: what each field grew, in order, and what it carries forward.
- Show the continuous-corn penalty and its release when soybean intervenes.
- Show the soybean establishment bonus after corn and the legume nitrogen credit at harvest.
- Prove the hand-off is durable: the same rotation works twice, and a broken sequence fails safely.
- Teach why rotation is agronomy, not just a menu choice.
- Guided Farm: a Rotation story card on each field with the last four crops and a next-crop suggestion that explains its bonus or penalty.
- Manual: the field history panel, a rotation-warning chip in the planner, and nutrient reconciliation on the harvest summary.
- AI cockpit: a replay of the rotation over two cycles with penalty, establishment bonus and nitrogen hand-off as separate inspectable events.
- Honest recovery: a missing year is flagged, never treated as zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Last four crops on a field | yes | partial | no | The rotation timeline table lists year, crop and yield/acre (`crop-desk.tsx:1918-2032`) from `FieldHistoryView` (`protocol.ts:3043-3072`, `observation.ts:3788-3830`); the engine keeps four seasons (`field-history.ts:48`). |
| Rotation chip with effect | partial | partial | no | Field strip prints accepted/rejected/penalised with `×0.96` and one reason (`crop-desk.tsx:1890-1909`) and a plain "After corn · continuous-crop penalty risk" hint (`crop-plan.ts:491-532`). |
| Continuous-corn penalty and soybean release | partial | no | no | The 5/10/15 curve exists and is applied to harvest yield (`yield.ts:327-355,70-90`); the UI shows only the separate interval/consecutive quality factor (`field-history.ts:190-204`), never the corn curve. |
| Soybean establishment bonus after corn | no | no | no | No such mechanic is implemented; the establishment bonus is population/seedbed-based (`yield.ts:487-513`), and the predecessor-legume quality credit is a separate +2% (`field-history.ts:69-88`). |
| Legume N credit at harvest | partial | partial | no | The engine banks it at harvest (`crop-completion-harvest.ts:840-863,1562-1565`); the N planner shows advisory residue/cover/legume credits (`crop-desk.tsx:1246-1375`), but no harvest receipt line. |
| Next-crop preview before planting | partial | partial | no | The season wizard lists the rotation verdict (`season-plan.ts:161-185`); no expected yield factor or N credit/debit is shown, and the verdict describes the standing crop (`observation.ts:3800-3802`). |
| History gap warning and repair | no | no | no | A missing year is simply absent from the table (`crop-desk.tsx:1953-1981`); no gap flag or repair action exists. |
| Two-cycle comparator | no | no | no | No component reads two cycles or compares plans. |
| Diversity index | yes | no | no | Shows "distinct crops · diversity %" (`crop-desk.tsx:1881-1887`) from `field-history.ts:218-229`. |
| Rotation replay in the AI trace | no | no | partial | The transcript lists plant/harvest calls (`RunDetail.tsx:642-669`) grouped by domain (`decision-trace.ts:68-69`), with no rotation replay. |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- Two different penalties are in play and the UI conflates them: `rotationAcceptance` returns an interval-plus-consecutive quality factor with a 0.7 floor (`field-history.ts:134-215`), while the continuous-corn yield curve is applied separately at harvest (`yield.ts:327-355,70-90`). The chip shows only the first as `×0.96`.
- The 5/10/15 curve is never shown before planting or in the timeline, so the player cannot see the step or the cap.
- The prompt's "soybean establishment bonus after corn" does not exist in the engine; the closest facts are the +2% predecessor-legume quality credit (`field-history.ts:75-88`) and the population-based establishment bonus (`yield.ts:487-513`). The report must not invent one.
- The legume N credit banked at harvest is not in the receipt: `nitrogenCreditKgHa` is emitted (`crop-completion-harvest.ts:1562-1565`) but no protocol or inbox line carries it to the player.
- The N planner is advisory and buried in `CropInputsCard` (`crop-desk.tsx:969-971,1246-1375`); it is not the harvest reconciliation the prompt describes.
- The rotation verdict previews only the crop already standing on the field (`observation.ts:3800-3802`), so it cannot answer "what if I plant soybean next?" before planting.
- A missing history year has no representation: the timeline shows the rows that exist, and there is no conservative assumption, no "history gap" row and no repair flow.
- The chip is not labelled "expected"; a multiplier reads like a guarantee until harvest.
- There is no two-cycle comparator and no way to replay the same rotation safely.
- The "Rotation & calendar" card groups fields by current crop (`crop-desk.tsx:1742-1795`), which can be mistaken for a chronological rotation strip.
- The timeline's own honest note says the per-year penalty in bushels and dollars and the legume N ledger are not published (`crop-desk.tsx:2024-2028`); that is a known hole, not a design.

## Proposed UX

- **Rotation story card on each field.** A four-year horizontal timeline (corn, soybean, corn, ...) with a crop icon and year label; each row expands in place to show yield, the effect it carried and the N credit or debit. A next-crop suggestion sentence sits below: "Soybean next: no corn penalty, legume N banked."
- **Penalty chip with a step and a cap.** Amber "Corn after corn · 2nd year -5% expected" or "3rd year -10%", with the cap stated; green "Soybean after corn · legume N banked" when the rotation is released. The word "expected" is always present.
- **Planting dialog preview.** Expected yield factor, nitrogen credit or debit, and one plain sentence before seed is booked; soybean is a one-click alternative when corn-after-corn is selected.
- **Harvest reconciliation receipt.** "Corn removed X lb N. Soybean fixed Y lb N. Your soil pool changed by Z." with a link to the history row it wrote; no nitrogen is banked on a failed harvest and the receipt says so.
- **History gap row.** A flagged row "Year missing - assumed conservatively" with a "Repair history" explanation that says what will be assumed; it never renders as a zero row and never blocks play.
- **Two-cycle comparator.** After the first completed rotation, a small chart of the same sequence run twice with the second cycle's yield and N outcome beside the first.
- **Diversity advisory.** Keep the index but explain it: "4 crops in 4 years - good diversity" rather than a bare percentage.
- **AI cockpit.** A read-only replay table of each season: crop, penalty step, N credit/debit and the tool call that wrote it.
- Primary flow: open the field -> read the four-year story -> pick the next crop with its effect previewed -> plant -> harvest with the reconciliation receipt -> compare the second cycle.

## Data and server needs

- Project the continuous-corn step and cap before planting: `continuousCornFactorForHistory` and `consecutiveCornSeasons` already exist (`yield.ts:61-90`).
- Add the expected yield factor and a per-year dollar estimate to `RotationAcceptanceView` (`protocol.ts:3056-3067`), and label which multiplier is quality and which is yield.
- Let the rotation verdict preview a candidate crop, not only the standing one (`observation.ts:3800-3802`).
- Carry `nitrogenCreditKgHa` and its source into the harvest result and inbox receipt (`crop-completion-harvest.ts:1562-1565`).
- Add `historyGaps` and the conservative assumption to `FieldHistoryView` (`protocol.ts:3043-3072`), or a repair route that explains it.
- Expose the predecessor-legume +2% quality credit as a named line rather than an invisible multiplier (`field-history.ts:75-88`).
- Keep field history beyond the current year; four seasons already persist (`field-history.ts:48`).
- A two-cycle comparator needs two complete cycles of the same field history, which four seasons can supply for corn-soy-corn-soy.

## Accessibility

- The timeline is keyboard-navigable and each row is announced as "Year N: corn, penalty applied".
- Effects use text and icon as well as colour; the amber penalty and green release chips both carry words.
- Numbers are tabular with units: lb N/ac, %, bu/ac.
- Reduced motion keeps the timeline static; no row slides.
- The four-year timeline and comparator fit 360 px with no horizontal overflow; each row expands from a 44 px target.
- A history gap is announced in words and never rendered as a zero row.
- The harvest receipt is a captioned table with row headers, readable line by line.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and soybean at least once and can read a field history row.
- **Likely misconception:** rotation is a menu preference. The timeline and the amber step chip must show it as agronomy with a carried effect.
- **First success:** plan soybean after corn, see the effect in the confirm dialog, and find the legume nitrogen credit in the harvest reconciliation.
- **Teaching order:** reading history, the continuous-corn penalty, the soybean release, the nitrogen hand-off, the two-cycle comparator, then repairing a history gap.
- **Safe practice:** the next-crop preview shows the effect before seed is booked, and the comparator replays the same rotation twice without risk.

## Usability risks

- **Repeating corn without seeing the penalty** - prevention: the chip shows the step, the cap and the year that triggers it before planting; recovery: soybean is a one-click alternative in the same dialog.
- **Treating a missing history year as zero** - prevention: a "history gap" flag with a conservative explanation; recovery: the repair flow explains the assumption and never blocks play.
- **Expecting nitrogen after a failed harvest** - prevention: the summary states what will be banked before the work order; recovery: it says no nitrogen was banked and no history row was written.
- **The penalty shown as one flat number** - prevention: the chip names the step and the cap; recovery: the comparator replays the rotation so the curve is visible.
- **Trust risk: a rotation chip read as a guarantee** - prevention: the chip says "expected" and the confirm dialog repeats it as a factor; recovery: the harvest receipt reconciles the settled result.

## Emotional experience and pacing

- **Before:** the long-view satisfaction of seeing the farm as a chain across years.
- **During:** puzzle-solving focus as penalty, release and nitrogen hand-off line up.
- **After:** the click of a rotation reset, or a fair explanation when the plan underperforms.
- **Peak and ending:** the "rotation reset" moment is the peak; the two-cycle comparator is the ending. Remove the feeling that last year's choices are invisible.

## Juice and feedback moments

- **Rotation reset** (level 3): the field card settles the penalty chip into the release chip; reduced motion: chip text and colour swap; sound: opt-in soft chime.
- **Harvest reconciliation** (level 1): corn removal, soybean fixation and the soil-pool change itemize line by line; reduced motion: the same table; sound: none.
- **Two-cycle comparator** (level 2): the second cycle settles beside the first; reduced motion: static chart with values; sound: none.

## Open questions

- Does a four-year timeline fit on the field card without crowding it?
- Is the 5/10/15% penalty legible as a curve, or does it need a projected-yield example?
- Should the comparator ever recommend a rotation, or only display outcomes?

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its soybean release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Keyboard-only navigation reaches the history and the planner.
- [ ] Crop, seed and machine are pickers, and the comparator selects real plans rather than typed years.
- [ ] The rotation effect is labelled expected before planting and reconciled to settled harvest numbers.
- [ ] The harvest receipt itemizes removal, fixation and the soil-pool change with units (lb N/ac).
- [ ] The history timeline at 360 px has no horizontal overflow and no serious or critical axe violations.
- [ ] A history gap is announced in words and never rendered as a zero row.

## Core dependencies (out of scope)

- Field history persistence beyond the current year, and the rotation acceptance/bonus, are server-side state.
- The continuous-corn penalty curve must reach harvest yield for the UI to be truthful.
- Legume nitrogen fixation and corn removal settlement must be exposable as itemized values.
- A soybean-after-corn establishment bonus would be a new engine mechanic; the prompt's premise cannot be satisfied by UI alone.
