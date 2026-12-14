# Cover crop mixes (crimson clover / rye / radish) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-15-cover-mix.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a cover-mix stand's biomass, stage, termination window and service credit already render in one Field-pass row, but the blend picker, nitrogen-potential meter, early-versus-late termination tradeoff, Soil Service receipt and next-crop effect chips that make the payoff legible are missing.

## What the prompt asks for

- Plan covers as part of a rotation, never as a cash crop, with a clear "no elevator sale" framing.
- Make the payoff legible: a soil-service credit plus a nitrogen credit, rotation quality and weed suppression carried into the following crop.
- Time seeding to the autumn window and termination or grazing to spring biomass.
- Watch biomass and nitrogen potential grow, then see the effects land on the next crop.
- Teach that "harvest" for a cover means termination, not a saleable lot.
- Provide a blend picker with species roles and a soil-goal selector, a termination planner with early-versus-late tradeoffs, an itemized receipt, and inherited-effect chips on the next crop.
- Handle winterkill, failed establishment, late termination, grazing without a herd, and any attempted sale with an explanation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover field card with biomass and stage | partial | partial | no | A single `CoverMixRow` in the Field-pass planner shows stage, kg/ha biomass, service credit, termination window and next tool (`src/_astro/src/components/game/field-pass-planner.tsx:173-199`, rendered at `crop-desk.tsx:1084-1087`); the map tile and entity card show only crop, stage and acres (`src/_astro/src/game/view-model.ts:129-148`). |
| "No elevator sale" banner | no | no | no | The tool observation publishes `unsellable: true`, `harvestMeans: termination_or_grazing` and `economicLoop` (`src/farmbench/tools/registry/observability.ts:1136-1160`), but the dashboard projection (`src/farmbench/engine/observe-views.ts:2846-2862`) and the UI never show them. |
| Blend picker with roles and soil goals | partial | partial | no | `plant_field` is a generic crop select; the catalog carries three component rates (`cover_mix.json:15-30`) but the crop card shows only the first rate (`src/_elysia/app/src/sessions/observation.ts:1150-1157`), so rye 70 lb/ac hides clover 16 and radish 7. |
| Autumn seeding window | partial | partial | no | Window Sep 1 - Oct 5 is in the catalog (`cover_mix.json:8-12`); no UI states it before planting. |
| Termination planner with tradeoffs | partial | partial | no | The window renders as "day 60 to 151" from a hard-coded projection (`observe-views.ts:2854-2857`); no early-versus-late comparison, rye seed-set risk or next-crop conflict. |
| Grazing | partial | partial | no | `graze_cover_crop` exists and is gated on livestock (`src/farmbench/tools/registry/intercropping.ts:64-107`); no card, herd picker or disabled-with-link state in the game UI. |
| Soil Service receipt | partial | partial | no | The potential credit is one number in the row; the actual posting is a cash/other-income ledger entry at termination, once per field-year (`src/farmbench/engine/crop-operations.ts:1513-1560`); the nitrogen applied to soil (`crop-operations.ts:1380-1386,1497-1504`) is not shown anywhere. |
| Next-crop inherited effects | no | no | no | The rotation line names a generic "legume N credit possible" (`src/_astro/src/game/crop-plan.ts:216-247`, `crop-desk.tsx:1039-1067`); no "from your cover" chips and no weed-pressure result. |
| Replant after failed establishment | partial | partial | no | The Stand & replant card offers a generic Replant button (`field-stand-card.tsx:241-257`); no cover-specific cause sentence. |
| Keyboard path | partial | partial | no | Generic action dialog and plan tray; no dedicated cover flow. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The cover story is one line: biomass, a dollar figure and a day range in `CoverMixRow`; the N-credit potential (`coverMixGddFraction` × 38 lb/ac, `phenology.ts:523-541`) is never shown even though the tool view computes it (`observability.ts:1140-1150`).
- The termination window is duplicated as literals `startDay: 60, endDay: 151` in two projections (`observe-views.ts:2854-2857`, `observability.ts:1151-1154`) instead of coming from the catalog season; students cannot know what those day numbers mean.
- The service credit is presented as if it were a pending bons: the row shows `$X service credit` before termination, while the actual cash posts only at termination and only once per field-year; the receipt fantasy has no receipt.
- The engine can bale a cover stand as hay and sell it: `COVER_FORAGE_STANDS` includes `cover_mix` (`forage.ts:104-109`) and baling mints a `hay` lot (`forage.ts:1048`). This directly contradicts the prompt's "no sale path"; the UI neither prevents it nor explains it.
- `graze_cover_crop` is invisible in Guided Farm; without an entry point the herd requirement can never be discovered.
- Weed suppression is a silent multiplier (`weedSeedbank * 0.85`, `crop-operations.ts:1505-1511`); the next crop card shows no inherited chip, so the gift is invisible.
- No early-versus-late termination preview; the rye heading risk that delays the next planting is only an engine consequence.
- `suggestions.ts:282-320` never proposes terminating before rye heads or checking biomass, and the tutorial's five objectives (`tutorial.ts:77-110`) do not include a cover.

## Proposed UX

- **Cover card** in the Crop desk and `SelectedEntity` for a `cover_mix` field: species chips (rye · clover · radish), a biomass bar with its kg/ha number, nitrogen-potential meter (lb N/ac banked so far), termination-window countdown, and the banner "No elevator sale - this crop feeds the next one". Verbs: Terminate, Graze, Replant.
- **Blend picker sheet** at seeding: one row per species with its role ("rye: winter cover and biomass", "clover: nitrogen", "radish: compaction relief") and rate; a soil-goal selector ("I need nitrogen / weed suppression / compaction relief") that reorders and explains the tradeoffs; a seed cost line.
- **Termination planner**: a date slider with biomass and expected N credit, rye seed-set risk, next-crop planting conflict, and a plain side-by-side "terminate now vs wait 10 days" summary before confirm.
- **Soil Service receipt** dialog after termination: itemized lines - nitrogen applied to soil (lb N/ac), service credit cash ($/ac), residue returned, weed seedbank factor - each with where it lands; a "posted this field-year" watermark state prevents double expectation.
- **Next-crop card chips**: "from your cover" labels on the quality credit and weed relief when the following crop is planned, linking back to the receipt.
- **Grazing card**: herd picker, days, rest-days remaining and manure return; disabled with "Requires a herd" and a link to the Animals desk.
- **Guide card**: "A cover's harvest is termination", with the three species roles and the winter/spring stages.
- Primary flow: field card → Seed cover (blend + window) → biomass watch → termination planner → receipt → next crop shown with inherited chips.

## Data and server needs

- Project the full `coverMix` record into the typed field view: `nitrogenCreditPotentialLbAc`, `unsellable`, `harvestMeans`, `economicLoop`, `enablingTool`, `serviceCreditPostedYearIndex` (`observability.ts:1136-1165` has all of them; `observe-views.ts:2846-2862` drops most).
- Derive the termination window from the catalog `harvest.season` instead of two hard-coded day ranges.
- Expose the termination result (N kg/ha applied, credit cents, residue, weed factor) through `PreviewResult.details` so the receipt can be rendered from engine truth, not recomputed in React.
- Surface the grazing bout data already returned by `get_intercrop_status` (`intercropping.ts:160-200`) as a bounded desk slice.
- Decide and enforce the bale-and-sell question at the engine boundary; if it stays possible, the UI must label it as feed value, not as a cash-crop exit.

## Accessibility

- The biomass bar always prints its numeric value and unit; colour is never the only signal (`field-pass-planner.tsx` uses text already).
- Full keyboard path through blend picker, date slider, confirm and receipt; the receipt is a semantic list read line by line.
- Species icons carry text labels; the N-potential meter has `aria-valuetext` in lb N/ac.
- Reduced motion removes growth animation but keeps the numeric changes.

## Player mental model and learnability

- **Prerequisites:** the student can plan a rotation and read a field card; no market knowledge is needed because a cover has no sale lot.
- **Likely misconception:** every crop ends in a sale, and a cover year is an idle year. The banner and the absent Sell button must make termination the harvest; the receipt must show the cash and nitrogen it paid.
- **First success:** seed rye in the autumn window, terminate in spring, and read a Soil Service receipt that credits nitrogen, cash and weed relief to the next crop.
- **Teaching order:** what a cover is for, the seeding window, biomass and nitrogen potential, termination timing, grazing, reading the receipt on the next crop.
- **Safe practice:** the first cover is a guided rye-only blend with one terminate step, and the termination planner shows early-versus-late outcomes before confirming.

## Usability risks

- **Looking for a Sell button** - prevention: the cover lot has no price and no sale action, and the banner says why; recovery: the UI explains "Cover crops don't go to the elevator - their value is credited to the soil and the next crop."
- **Terminating too late** - prevention: the planner warns about rye seed-set risk and a delayed next planting; recovery: the receipt shows the reduced benefit and a weed-pressure chip.
- **Grazing without a herd** - prevention: the action is disabled with "Requires a herd" and a link; recovery: the herd panel opens from the same card.
- **Expecting a bigger credit than the biomass earned** - prevention: the receipt itemizes each effect and the range was shown at seeding; recovery: winterkill is explained in one sentence with the reduced credit.
- **Treating the pre-termination credit as cash** - prevention: the row labels it "potential, paid at termination"; recovery: the receipt shows the posted amount with its field-year watermark.

## Emotional experience and pacing

- **Before:** stewardship curiosity - farming the soil, not the elevator.
- **During:** quiet watching, a biomass bar rising over winter, a termination decision with a real tradeoff.
- **After:** the small pride of a receipt that pays the next crop.
- **Peak and ending:** the Soil Service receipt is the peak; the next crop's inherited chips are the ending. Remove the feeling that the cover year was idle.

## Juice and feedback moments

- **Termination posts** (Guided Farm level 3, a first-time milestone; level 2 afterwards): the receipt lands and its line items tick onto the next crop's chips; reduced motion: the receipt appears fully posted; sound: opt-in soft stamp.
- **Biomass grows** (Guided Farm level 1, Manual level 1): the bar advances with its numeric value; reduced motion: same numbers; sound: none.
- **Blocked sale attempt** (level 1): the explanation card appears in place of a price; reduced motion: same; sound: none.

## Open questions

- Does a receipt with four effect lines teach the value better than a single "cover bonus" number?
- Is the early-versus-late termination tradeoff concrete enough to be a real choice?
- Should grazing be offered in the first cover season, or wait for the first receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain what a cover crop earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI ever offers a Sell action for a cover lot (or, if baling remains possible, it is labelled as feed, not a cover sale).
- [ ] Early-versus-late termination tradeoffs are previewed before confirmation.
- [ ] Grazing is discoverable when a herd exists and clearly disabled with a reason otherwise.
- [ ] The next crop visibly shows the effects it inherited.
- [ ] The flow is completable with a keyboard only.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly (`crop-operations.ts:1380-1404`).
- Grazing needs herd interaction; a no-herd persona cannot use it.
- Residue decay and the per-field-year service-credit watermark are engine-side bookkeeping the UI can only display.
- Whether a cover may be baled and sold at all is an engine policy question the UI cannot settle.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - The cover story is one line: biomass, a dollar figure and a day range in `CoverMixRow`; the N-credit potential (`coverMixGddFraction` × 38 lb/ac, `phenology.ts:523-541`) is never shown even though the tool view computes it (`observability.ts:1140-1150`). - still open
  - The termination window is duplicated as literals `startDay: 60, endDay: 151` in two projections (`observe-views.ts:2854-2857`, `observability.ts:1151-1154`) instead of coming from the catalog season; students cannot know what those day numbers mean. - still open
  - The service credit is presented as if it were a pending bons: the row shows `$X service credit` before termination, while the actual cash posts only at termination and only once per field-year; the receipt fantasy has no receipt. - still open
  - The engine can bale a cover stand as hay and sell it: `COVER_FORAGE_STANDS` includes `cover_mix` (`forage.ts:104-109`) and baling mints a `hay` lot (`forage.ts:1048`). This directly contradicts the prompt's "no sale path"; the UI neither prevents it nor explains it. - still open
  - `graze_cover_crop` is invisible in Guided Farm; without an entry point the herd requirement can never be discovered. - still open
  - Weed suppression is a silent multiplier (`weedSeedbank * 0.85`, `crop-operations.ts:1505-1511`); the next crop card shows no inherited chip, so the gift is invisible. - still open
  - No early-versus-late termination preview; the rye heading risk that delays the next planting is only an engine consequence. - still open
  - `suggestions.ts:282-320` never proposes terminating before rye heads or checking biomass, and the tutorial's five objectives (`tutorial.ts:77-110`) do not include a cover. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
