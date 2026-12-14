# Weed seedbank - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/weed-01-weed-seedbank.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the weed window, stage band, bounded pressure, mechanical/hoe shortcuts and a one-season advisory alert exist, but the seedbank is never shown as a value or a meter, there is no multi-season forecast panel, no pass history and no escape report beyond generic alert counts.

## What the prompt asks for

- Make the seedbank a visible, bounded soil meter (0-100%) that responds to escapes, control passes and cover.
- Teach the control ladder with real costs and hours: mechanical weeder, row hoe, herbicide.
- Show the multi-season projection as an honest forecast, labelled as advice, not a guarantee.
- Make cross-season persistence visible: this year's choices change next year's starting pressure.
- Tie scouting to action: the field card says what is happening and offers the next tool.
- Provide a Weed card (seedbank meter, escapes, dominant species, cover chip, resistance chip), a ladder table, a pass preview, a forecast panel with a table alternative, a history list and an empty state.
- Report escapes at Night (`seedbank +6%`) and treat cover crops as a quiet lever.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Seedbank meter with % and band | no | no | no | The field view deliberately publishes only `weedStage` and a fixed bounded `weedPressure`, never the raw seedbank (`src/farmbench/engine/observe-views.ts:2940-2963`); bands are `small/medium/large` at 0.25/0.5 (`application-constraints.ts:846-890`); no `weedSeedbank` reference exists in `src/_astro` |
| Escaped-weed count | no | no | no | Escapes feed `advanceWeedSeedbank` (`soil.ts:1249-1266`), but no per-field escape count is projected; the only weed alerts are stage-based (`observe-alerts.ts:2267-2346`) |
| Dominant species | no | no | no | Per-species `weedSeedBankState` is persisted (`field-state.ts:114-116`) but has no observation projection or renderer |
| Cover chip | partial | partial | no | `coverMix` is observed per field (`observe.ts:1019-1030`); the cover-mix credit row renders in the pass planner (`field-pass-planner.tsx:173-199`; `field-ops-plan.ts:190-217`); no chip on a field card |
| Control ladder with cost, hours, fit | partial | partial | no | `scout_field` returns a cost-ordered `weedLadder` with cost/acre, hours/acre and chemical flag (`farmbench/tools/registry/field-work.ts:995-1008`; `application-constraints.ts:1683-1737`), but no component renders it; the planner offers only Weeder and Row hoe (`field-pass-planner.tsx:150-168`) |
| Tool fit notes and refusals | partial | partial | no | Planner refusal and next-step lines (`field-pass-planner.tsx:137-149`) mirror engine rules (`application-constraints.ts:897-966`); the herbicide label path is not in the weed row |
| Pass preview: cost, hours, seedbank before -> after | no | partial | no | The generic action dialog previews engine output (`action-dialog.tsx:249-382`); no seedbank delta or hours line exists |
| Multi-season forecast panel | no | no | no | The engine can project (`soil.ts:1268-1310`) and a one-season advisory alert is emitted (`observe-alerts.ts:2287-2310`), but there is no panel, chart or table |
| History list (date, tool, cost, seedbank after) | no | no | no | Work-order history exists in Manual (`PlayScreen.tsx` history card), but it is not weed-specific and shows no seedbank after |
| Scouting tied to the next tool | partial | partial | no | `Scout the field` suggestion comes only from a generic pest alert (`suggestions.ts:156-173`); the weed window row sits in the Crop desk (`crop-desk.tsx:1076-1089`) |
| Escapes announced on the Night report | no | no | no | The day recap lists only clock, cash, message, alert and deadline deltas (`feedback.ts:76-114`; `day-recap-dialog.tsx:37-58`) |
| Journal line with acres, cost, hours, seedbank after | partial | partial | no | Inbox entries echo tool text and code (`journal-panel.tsx:281-343`; `language.ts:32-38`); no structured weed line |
| Cross-season carryover visible at season start | no | no | no | The seedbank persists in state (`agronomy.ts:1453-1454`) but the season recap and opening screen never mention it |
| Empty state "No weeds recorded yet" | partial | partial | no | The planner says "No weed window reported." (`field-pass-planner.tsx:259-260`); the Pest desk has no weed empty state |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The central fantasy is deliberately hidden.** The field view replaces the seedbank with a three-value stage and a fixed pressure (`observe-views.ts:2940-2963`), and the UI does not even render that band outside the Crop desk planner, so the player can never watch the meter fall.
- **No forecast.** The only forward-looking weed text is one alert sentence for next season (`observe-alerts.ts:2293-2310`); the three-season projection and its assumptions have no surface.
- **No ladder.** The scout payload already ranks weeder, hoe and herbicide by cost with hours and chemical flag (`field-work.ts:995-1008`), but the outcome banner shows only a headline (`outcome-banner.tsx:197-238`), so the comparison dies in the tool result.
- **No escapes.** `seedbank` growth on escape is engine-side (`soil.ts:1262`) with no player-visible event, and the Night recap has no weed line (`feedback.ts:76-114`).
- **No history.** Nothing lists past weed passes with cost and seedbank after; the Pest desk's history is spray resistance only (`pest-desk.tsx:717-729`).
- **No cover chip or action on the field card.** Cover-mix credit exists in the planner (`field-pass-planner.tsx:173-199`) but the field card shows only crop, stage and acres (`selected-entity.tsx:13-42`), and no catalog action plants a cover mix.
- **Resistance is detached from weeds.** The resistance card lives under the Pest desk (`pest-desk.tsx:859-930`) while the weed window lives in the Crop desk (`crop-desk.tsx:1076-1089`); a weed row has no resistance chip.
- **No glossary anchor.** `seedbank` is absent from `glossary.ts` (rotation and cover crop are present at `glossary.ts:56-69`), so a new term has nowhere to open.

## Proposed UX

- **`Weeds` chip** on the field card: a small three-segment meter with the band word (`light`, `moderate`, `heavy`), the escaped count if reported, and a `Cover` sub-chip. It opens the Weed screen.
- **Weed screen** with progressive disclosure:
  - Header: field, crop, stage, `Resistance: watch` chip.
  - **Seedbank meter:** a banded bar with the word and (if the product decides to publish it) the index to two decimals; the caption `Escapes add seed · control removes it · cover suppresses it` and a `this season` vs `projected` split.
  - **Ladder table:** Tool | $/acre | Hours/acre | Best for | Availability, rows from the scout payload, with the current recommendation flagged and `Weeder`, `Hoe`, `Spray` buttons.
  - **Pass preview:** field, acres, cost, hours, `seedbank 46% -> 31% (estimate)`, and the label note for a spray.
  - **Forecast panel:** three season lines with a table toggle, headed `Forecast - advice only, not a commitment`, with the assumptions in one sentence and cover/rotation as two levers to toggle.
  - **History:** date, tool, cost, seedbank after, resistance after.
- **Primary flow:** field card -> Weeds -> read meter and escapes -> pick a ladder tool -> preview -> confirm -> meter animation -> journal line -> forecast shows next season.
- **Empty state:** `No weeds recorded yet. Scout the field to see the seedbank.` with a `Scout` button.

## Data and server needs

- Decide what weed pressure is published: a banded reading with thresholds (`application-constraints.ts:846-848`) today, or a bounded seedbank index if the product lifts the withholding in `observe-views.ts:2940-2963`.
- Project the per-species `weedSeedBankState` as a dominant-species label (`field-state.ts:114-116`).
- Add an escape count and the Night delta to the observation or alert payload so the recap can say `Weeds escaped in F-2: seedbank +6%`.
- Return the ladder as typed data in a desk slice rather than only inside `scout_field` (`field-work.ts:995-1008`).
- Project the three-season `projectWeedSeedbank` result with its assumptions, labelled advisory (`soil.ts:1268-1310`).
- Expose weed pass history from completed work orders with cost and resulting seedbank.
- Keep the resistance factor beside the weed band so the Weed screen can show one resistance chip.

## Accessibility

- Bands always pair a word and an icon with colour; the meter also carries a number when one is published.
- The forecast chart has a data-table toggle and a one-sentence text summary; it never relies on line colour.
- Units on every number: `$/acre`, `h/acre`, `%`, `acres`, `days`; seedbank uses two decimals with an `index` label.
- The ladder is a real table with headers and a caption; disabled rows say why in text.
- Keyboard path: field card -> Weeds -> ladder row -> preview -> confirm, with focus returned to the ladder on cancel.
- Reduced motion: the meter jumps to its new value; the forecast renders statically.

## Player mental model and learnability

- **Prerequisites:** the student knows weeds compete with the crop and that a field's history carries into next season.
- **Likely misconception:** spraying clears weeds for good. The seedbank meter is the long-term pressure; a spray kills plants but escapes still add seed, and the forecast only advises.
- **First success:** scout a lightly weedy field, run the guided mechanical weeder, and watch the meter drop with the journal line.
- **Teaching order:** scouting and the meter, the three ladder tools with fit notes, the multi-season forecast, then cover crops and rotation.
- **Safe practice:** the first weeding is guided on a lightly weedy field, so one mistake cannot push the band to severe.

## Usability risks

- **Reading the band as soil health** - prevention: label it `weed seedbank` with a weed glyph and the caption `lower is better`; recovery: the glossary entry and the forecast explain the direction.
- **Choosing the hoe or herbicide when the tool does not fit** - prevention: the ladder marks availability with a reason and a best-for note (`application-constraints.ts:897-966`); recovery: the refusal lists the valid tools for the stage.
- **Treating the forecast as a promise** - prevention: the `advice only` heading, assumptions sentence and dashed projected points; recovery: the history list shows actual values beside the past forecast.
- **Ignoring escapes between passes** - prevention: the Night report and the chip rise announce them; recovery: the suggestion card offers the next tool.

## Emotional experience and pacing

- **Before:** quiet worry as the seedbank creeps up.
- **During:** deliberate trade-offs between cost, hours and the tool that fits.
- **After:** satisfaction when the meter falls; honesty when a spray raised resistance instead.
- **Peak and ending:** the meter dropping after a good pass is the peak; the season-end forecast is the ending. Remove shame for a first-season mistake.

## Juice and feedback moments

- **Weeding pass completes** (level 2): the seedbank meter slides down and the escape count ticks to the settled value, skippable; reduced motion: the meter jumps to the final value; sound: mechanical rasp, opt-in.
- **Escapes reported at Night** (level 1): the meter rises with an amber flash and the report line; reduced motion: instant value; sound: none.
- **Forecast panel opens** (level 1): the three season lines draw once with the advice label visible; reduced motion: static chart plus the table alternative; sound: none.

## Open questions

- Does the seedbank percentage read as a weed amount or as a soil-health score to a first-year student?
- Is the cost gap between weeder, hoe and spray enough to make the ladder a real choice?
- Should cover crops appear before the first forecast, or after it so the forecast has a lever to show?

## Acceptance criteria

- [ ] A student can scout and reduce the seedbank without reading JSON or a tool name.
- [ ] The seedbank, escapes and cover state are visible on the field card.
- [ ] Each ladder tool shows cost, hours and when it is a good fit.
- [ ] The forecast is clearly labelled as advice and never looks like a settled result.
- [ ] A pass shows its cost and expected change before confirmation.
- [ ] Escapes raising the seedbank are reported, not hidden.
- [ ] Cross-season carryover is visible at the start of the next season.
- [ ] A rejected tool explains why and offers a valid alternative.
- [ ] The result appears in the journal/inbox and can be inspected.

## Core dependencies (out of scope)

- Seedbank growth, control and cover coefficients are engine calibration (`soil.ts:1249-1266`).
- Tool economics and stage legality are engine and catalog rules (`application-constraints.ts:897-966, 1683-1737`).
- The multi-season projection is engine advice; the UI renders it as a forecast (`soil.ts:1268-1310`).
- Resistance feedback from sprays is engine state (`agronomy.ts:614-730`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - weed screen
- **Still open** (this report's own Gaps):
  - **The central fantasy is deliberately hidden.** The field view replaces the seedbank with a three-value stage and a fixed pressure (`observe-views.ts:2940-2963`), and the UI does not even render that band outside the Crop desk planner, so the player can never watch the meter fall. - still open
  - **No forecast.** The only forward-looking weed text is one alert sentence for next season (`observe-alerts.ts:2293-2310`); the three-season projection and its assumptions have no surface. - still open
  - **No ladder.** The scout payload already ranks weeder, hoe and herbicide by cost with hours and chemical flag (`field-work.ts:995-1008`), but the outcome banner shows only a headline (`outcome-banner.tsx:197-238`), so the comparison dies in the tool result. - still open
  - **No escapes.** `seedbank` growth on escape is engine-side (`soil.ts:1262`) with no player-visible event, and the Night recap has no weed line (`feedback.ts:76-114`). - still open
  - **No history.** Nothing lists past weed passes with cost and seedbank after; the Pest desk's history is spray resistance only (`pest-desk.tsx:717-729`). - still open
  - **No cover chip or action on the field card.** Cover-mix credit exists in the planner (`field-pass-planner.tsx:173-199`) but the field card shows only crop, stage and acres (`selected-entity.tsx:13-42`), and no catalog action plants a cover mix. - still open
  - **Resistance is detached from weeds.** The resistance card lives under the Pest desk (`pest-desk.tsx:859-930`) while the weed window lives in the Crop desk (`crop-desk.tsx:1076-1089`); a weed row has no resistance chip. - still open
  - **No glossary anchor.** `seedbank` is absent from `glossary.ts` (rotation and cover crop are present at `glossary.ts:56-69`), so a new term has nowhere to open. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
