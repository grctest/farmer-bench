# Corn-to-soybean rotation seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the field's bounded four-season history and a rotation verdict with a penalty factor are shown in the Crop desk, but the continuous-corn penalty, its soybean release, the nitrogen hand-off and a durable two-cycle comparison are never explained as a story a student can read.

## What the prompt asks for

- Make multi-season planning visible: what each field grew, in order, and what it carries forward.
- Show the continuous-corn penalty and its release when soybean intervenes.
- Show the soybean establishment bonus after corn and the legume nitrogen credit at harvest.
- Prove the hand-off is durable: the same rotation works twice, and a broken sequence fails safely.
- Teach why rotation is agronomy, not just a menu choice.
- Provide a field history timeline, a rotation chip, a next-crop preview, a harvest reconciliation and a two-cycle comparator.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Last four crops on a field | partial | partial | partial | `FieldHistoryView.seasons` carries cropId, yearIndex and yield (`src/_elysia/app/src/protocol.ts:1061-1070`); the Crop desk prints "History corn → soybean → corn · N crops · diversity X%" in one muted line (`crop-desk.tsx:1039-1047`); RunDetail has no per-field history. |
| Rotation chip with penalty | partial | partial | no | `rotationHint` says only "continuous-crop penalty risk" or "legume N credit possible" (`src/_astro/src/game/crop-plan.ts:216-247`); the Crop desk shows accepted/rejected/penalised with a ×factor and the first reason (`crop-desk.tsx:1048-1067`). |
| Continuous-corn penalty curve | no | no | no | The verdict's ×factor comes from `rotationAcceptance` (`src/farmbench/engine/field-history.ts:154-215`, floor 0.7) while the ongoing quality penalty is a different model, `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts:658-690`, 3% per consecutive year, floor 0.86, then pathogen ×0.08 and weed ×0.04), applied at `agronomy.ts:1992` and never shown. |
| Soybean release and establishment bonus | no | no | no | No explicit soybean-after-corn bonus in engine or UI; the real effects are the legume successor +2% quality (`field-history.ts:75-93`) and weed-pressure relief (`crop-quality.ts:1720-1740`). |
| Legume nitrogen credit at harvest | partial | partial | no | Soybean banks `nitrogen_credit_lb_ac` into soil at harvest (`crop-completion-harvest.ts:617-645`), reported as `nitrogenCreditKgHa`/`nitrogenCreditSource` in settlement data (`:1434-1438`); the dashboard shows it only as inbox text. |
| Next-crop preview before planting | no | no | no | The Guided season wizard previews field, acres, stage, soil temp and water (`crop-season-wizard.tsx:34-82`; `season-plan.ts`), not rotation effect; the generic action preview has no rotation detail. |
| Two-cycle comparator | no | no | no | Nothing replays the same rotation twice; `carryover-plan.ts` is year-rollover bookkeeping, not a comparator. |
| History gap warning | no | no | no | `fieldHistoryRow` silently maps whatever seasons exist (`crop-plan.ts:446-503`); `rotationAcceptance` has no gap reason (`field-history.ts:174-215`). |
| Harvest summary with N removed/fixed | partial | partial | no | Harvest explain carries `yieldLimiters` and `qualitySplit` (`observe-views.ts:2660-2730`); the Crop desk's loss-attribution card reads lots and alerts (`crop-desk.tsx:560-630`), not the N reconciliation. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- Two penalty models, one shown: the chip's ×0.9x is the planting-time acceptance factor (`field-history.ts:672-680`), while the season's quality is multiplied by `refinedRotationQualityFactor` (`agronomy.ts:1992`) - a student who plans by the chip is reading a different number from the one the engine applies.
- The 5/10/15% curve from the prompt does not exist. The real continuous-corn penalty is about 3% per consecutive season with a 0.86 floor, plus pathogen and weed multipliers; none of it is named.
- The soybean nitrogen credit is itemized only in the settlement payload; the harvest summary and the field card never say "soybean fixed Y lb N".
- The history is a single sentence, not a timeline: no per-year rows, no expanding row that shows what each season carried (yield, N, penalty, legume credit).
- A missing or out-of-order year is silently skipped; nothing flags a history gap or explains the conservative assumption.
- No pre-plant rotation effect in the confirm dialog, so the penalty is discovered after harvest - the opposite of the prompt's "never after harvest".
- Shared pathogen pressure (sunflower/dry bean/sunflower flowers are in `ROTATION_PATHOGEN_HOST_GROUPS`, `crop-quality.ts:1612-1640`) is also invisible, which is the same gap in a different rotation.
- No two-cycle comparator and no season-recap rotation line: `season-recap.ts` reports money, score and decisions only.

## Proposed UX

- **Field history timeline** in the Crop desk and field drawer: four horizontal year rows (Year 4 → Year 1) with crop icon, yield/acre and a one-line carried effect; each row expands to show the penalty, bonus or nitrogen entry that year.
- **Rotation chip** with three honest states: green "Soybean after corn: legume credit next" (or the real effect name), amber "Corn after corn: quality penalty ~3% (2nd year)", red "Third corn year: 6% and rising pathogen pressure", each with a tooltip that states the floor and the source of the number.
- **Next-crop preview** in the planting confirm: expected quality factor, nitrogen credit or debit, and one plain sentence ("Corn after corn pays a quality penalty; soybean breaks the streak and leaves nitrogen").
- **Harvest reconciliation** card: "Corn removed X lb N. Soybean fixed Y lb N. Soil pool changed by Z." with the source line from settlement data.
- **Two-cycle comparator**: a small side-by-side of the same rotation over two cycles (corn-soy-corn-soy), showing yield factor, N balance and the second cycle's outcome, unlocked after the first completed rotation.
- **History gap banner** with a "Repair history" explanation that says what will be assumed and never blocks play.
- Primary flow: field card → history timeline → plan next crop with preview → plant → grow/harvest with attributed effects → reconciliation → next year's row appended.

## Data and server needs

- Project the per-season effect record into `FieldHistoryView`: cropId, yearIndex, yieldPerAcre already exist; add the applied quality factor, nitrogen credit/debit and human-readable reasons from `rotationAcceptance` and `refinedRotationQualityFactor`.
- Unify or clearly label the two penalty models, or expose both with their roles in the reasons; the UI must not imply the chip's factor is the final multiplier.
- Surface `nitrogenCreditKgHa` and `nitrogenCreditSource` from the harvest settlement into the Crop desk and harvest summary.
- Add the pathogen host-group reason to `RotationAcceptanceView.reasons`.
- A gap detector on the engine history series (expected year sequence versus stored rows) so the UI can warn rather than guess.
- Keep the four-season bound; the comparator needs only the stored rows plus the two-cycle projection.

## Accessibility

- The timeline is keyboard-navigable; each row announces "Year N: corn, penalty applied, 182 bu/ac".
- Effects use text and icon as well as colour; the chip never relies on green/amber alone.
- Numbers are tabular with units (lb N/ac, %, bu/ac).
- Reduced motion keeps the timeline static; an expanding row is a disclosure, not an animation.
- The comparator has a data table alternative and a text summary.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and soybean at least once and can read a field history row.
- **Likely misconception:** rotation is a menu preference. The timeline and the amber "Corn after corn" chip must show it as agronomy with a carried effect, and the harvest reconciliation must close the loop.
- **First success:** plan soybean after corn, see the effect in the confirm dialog, and find the legume nitrogen credit in the harvest reconciliation.
- **Teaching order:** reading history, the continuous-corn penalty, the soybean release, the nitrogen hand-off, the two-cycle comparator, repairing a history gap.
- **Safe practice:** the next-crop preview shows the effect before seed is booked, and the comparator replays the same rotation twice without risk.

## Usability risks

- **Repeating corn without seeing the penalty** - prevention: the chip shows the step and the cap before planting, with the source of the number; recovery: soybean is a one-click alternative in the same dialog.
- **Treating a missing history year as zero** - prevention: a "history gap" flag appears with a conservative explanation; recovery: the repair-history flow explains what will be assumed and never blocks play.
- **Expecting nitrogen after a failed harvest** - prevention: the harvest summary states what will be banked before the work order; recovery: it says no nitrogen was banked and no history row is written.
- **Trusting the chip's ×factor as the final yield effect** - prevention: the tooltip names which multiplier it is and the history row shows the applied quality factor; recovery: the reconciliation explains the season's outcome.

## Emotional experience and pacing

- **Before:** the long-view satisfaction of seeing the farm as a chain across years.
- **During:** puzzle-solving focus as penalty, bonus and nitrogen hand-off line up.
- **After:** the click of a rotation reset, or a fair explanation when the plan underperforms.
- **Peak and ending:** the "rotation reset" moment is the peak; the two-cycle comparator is the ending. Remove the feeling that last year's choices are invisible.

## Juice and feedback moments

- **Rotation reset** (Guided Farm level 3, first time; level 2 after): the field card acknowledges the soybean break and the penalty chip flips to the bonus; reduced motion: chip text and colour swap; sound: opt-in soft chime.
- **Harvest reconciliation** (level 1): corn removal, soybean fixation and the soil-pool change itemize line by line; reduced motion: the same table; sound: none.
- **Two-cycle comparator** (Guided Farm level 2, Manual level 1): the second cycle settles beside the first; reduced motion: static chart with values; sound: none.

## Open questions

- Does a four-year timeline fit on the field card without crowding it?
- Is the penalty curve legible as a percentage, or does it need a projected-yield example?
- Should the comparator ever recommend a rotation, or only display outcomes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its soybean release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Keyboard-only navigation reaches the history and the planner.

## Core dependencies (out of scope)

- Field history persistence beyond the current year, and the rotation acceptance/bonus, are server-side state (`field-history.ts`).
- The continuous-corn penalty curve must reach harvest yield for the UI to be truthful (`refinedRotationQualityFactor`).
- Legume nitrogen fixation and corn removal settlement must be exposable as itemized values (`crop-completion-harvest.ts:617-645`).
- Aligning or documenting the two penalty models is engine work before the UI can show one authoritative number.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - Two penalty models, one shown: the chip's ×0.9x is the planting-time acceptance factor (`field-history.ts:672-680`), while the season's quality is multiplied by `refinedRotationQualityFactor` (`agronomy.ts:1992`) - a student who plans by the chip is reading a different number from the one the engine applies. - still open
  - The 5/10/15% curve from the prompt does not exist. The real continuous-corn penalty is about 3% per consecutive season with a 0.86 floor, plus pathogen and weed multipliers; none of it is named. - still open
  - The soybean nitrogen credit is itemized only in the settlement payload; the harvest summary and the field card never say "soybean fixed Y lb N". - still open
  - The history is a single sentence, not a timeline: no per-year rows, no expanding row that shows what each season carried (yield, N, penalty, legume credit). - still open
  - A missing or out-of-order year is silently skipped; nothing flags a history gap or explains the conservative assumption. - still open
  - No pre-plant rotation effect in the confirm dialog, so the penalty is discovered after harvest - the opposite of the prompt's "never after harvest". - still open
  - Shared pathogen pressure (sunflower/dry bean/sunflower flowers are in `ROTATION_PATHOGEN_HOST_GROUPS`, `crop-quality.ts:1612-1640`) is also invisible, which is the same gap in a different rotation. - still open
  - No two-cycle comparator and no season-recap rotation line: `season-recap.ts` reports money, score and decisions only. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
