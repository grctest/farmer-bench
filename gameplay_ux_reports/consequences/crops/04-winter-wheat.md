# Winter wheat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/04-winter-wheat.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already tracks vernalization hours, a year-offset harvest and sprout damage for winter wheat and the dashboard has a year index, field history and a carryover desk, but there is no two-year ribbon, no 600-hour chill meter, no Feekes card, no Day-365 boundary diff and no straw settlement panel.

## What the prompt asks for

- A winter wheat field page with a two-year ribbon (autumn, dormancy, spring, harvest) and the current year index always visible.
- A vernalization meter: hours accumulated against the 600-hour requirement, with flowering shown as gated until it completes.
- A field header: stage, GDD to 1,650, stand near 0.85, moisture, N, disease pressure and compaction.
- A Feekes card: the 10.5.1 window, the wet-head warning and the spray action.
- A Day-365 boundary card: a snapshot of stand, chill hours, work orders, inventory and ledger, then a diff after the boundary.
- A straw panel: bales, moisture and the buyer quote, separate from grain.
- A sale gate: grain at 600¢/bu with grade, moisture and DON; straw priced on its own line.
- Warnings: chill behind pace, winterkill, wet head window, DON risk, sprout risk, wet bin, boundary approaching.
- Honest labels: projected harvest date and DON risk are estimates; settled grain and straw tickets are not.
- A winter wheat empty state: "No winter wheat yet. Plant in the autumn window; harvest comes after the year boundary."
- Every ticket carries the year it settles in; the boundary never silently resets a stand.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-year ribbon with the year index always visible | no | no | partial | `CalendarView` carries `yearIndex` and `day` (`src/_elysia/app/src/protocol.ts:1168-1177`) and the season recap prints "Year N" (`src/_astro/src/game/season-recap.ts:116-120`), but the Crop desk shows no year and no autumn→winter→spring→harvest ribbon (`src/_astro/src/components/game/crop-desk.tsx:807-825`). |
| Vernalization meter: hours of 600, gated flowering | no | no | partial | The engine publishes a `vernalization` readout with hours, required hours, shortfall and basis (`src/farmbench/engine/observe-views.ts:617-633`) and projects it per field (`:3316-3319`), plus `vernalizationFraction` and `photoperiodFactor` (`:2759-2766`). No frontend module reads any of them. |
| Field header: stage, GDD to 1,650, stand 0.85, moisture, N, disease, compaction | partial | partial | no | `fieldStress` shows stage, GDD%, soil temp/water, compaction and rain as at most seven chips (`src/_astro/src/game/crop-plan.ts:71-174`; `crop-desk.tsx:984-1029`). No stand fraction, disease pressure or N sufficiency. |
| Feekes 10.5.1 spray card with wet-head warning | no | partial | no | `spray` is a catalog action (`src/_astro/src/game/action-catalog.ts:106-114`) and label checks show PHI/REI/buffer/resistance (`crop-desk.tsx:507-563`). There is no head-emergence window, Feekes stage or wet-head warning anywhere. |
| Day-365 boundary card with a diff and no silent reset | no | no | partial | `carryoverRows`/`carryoverGroups` flatten the bounded carryover desk (`src/_astro/src/game/carryover-plan.ts:162-213`) and the seasonal recap summarises the year (`src/_astro/src/components/game/season-recap.tsx`). Neither is a field-level snapshot-and-diff across Day 365. |
| Straw panel: bales, moisture, buyer quote, separate from grain | partial | partial | partial | Straw is a catalog flag (`straw_yielding`, `src/farmbench/catalog/data/crops/winter_wheat.json`) and `strawFate` is projected on the field (`observe-views.ts:2837`); forage lots appear in the equipment desk (`protocol.ts:994-997`) and storage guidance has a forage class with an 18% bale band (`src/_astro/src/game/lot-quality.ts:757-796`). No straw panel or straw sale line exists. |
| Grain sale gate: 600¢/bu, grade, moisture, DON | partial | partial | partial | Saleable lots show grade, discount, moisture and mycotoxin index (`protocol.ts:647-677`; `src/_astro/src/components/game/market-depth.tsx:100-212`). The base price is the live market price, not a stamped 600 reference, and DON appears only as an index, not a tested threshold with a discount.
| Warnings: chill behind, winterkill, wet head, DON, sprout, wet bin, boundary | partial | partial | no | Alerts mention the field in the journal (`src/_astro/src/components/game/journal-panel.tsx`) and `lossExplanations` shows up to eight alert texts (`crop-plan.ts:365-389`). No chill, Feekes, DON or boundary warning card with an enabling action. |
| Sprout risk after a wet harvest | partial | partial | no | The engine computes sprout damage only for winter wheat (`observe-views.ts:2656-2668`) and lists a `sprout-damage` limiter in `explain`. The frontend never reads `explain`, and no card names sprout risk. |
| Preview before commit, with the year the cost lands in | partial | partial | partial | `CropSeasonWizard` previews field facts only (`src/_astro/src/components/game/crop-season-wizard.tsx:59-83`; `src/_astro/src/game/season-plan.ts:30-109`) and `ActionDialog` previews the generic dry-run (`action-dialog.tsx:251-381`). Neither says which year the cost or revenue lands in. |
| Journal line names the event and its year | partial | partial | no | Journal entries store `day` and `phase` but no `yearIndex` (`src/_astro/src/game/language.ts:66-76`), so "Vernalization reached 600 h on Feb 14" cannot be reconstructed with its year. |
| Winter wheat empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the cross-boundary copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- No cross-year identity in the crop UI: the desk never prints the year beside a field, stand, ticket or journal entry, although `CalendarView.yearIndex` is available (`protocol.ts:1168-1177`).
- The 600-hour vernalization truth exists only in the engine (`observe-views.ts:617-633`); the student sees a stalled crop with no meter and no reason.
- The catalog's `harvest.year_offset = 1` (`src/farmbench/catalog/data/crops/winter_wheat.json`) is invisible: the harvest-readiness panel (`crop-desk.tsx:1095-1142`) treats the crop like any annual.
- There is no boundary surface: `carryover-plan.ts` reads a desk record, not the field's stand, chill, work orders and bin state before and after Day 365.
- Straw is a byproduct with no object of its own: `strawFate` is projected (`observe-views.ts:2837`) but no component lists bales, bale moisture or a buyer quote, and the forage price line is buried in the storage hint class (`lot-quality.ts:757-796`).
- DON is shown as a bare mycotoxin index on the lot (`lot-quality.ts:149-156`), with no test, threshold, discount or route-to-feed explanation.
- The journal cannot show which year an event belongs to (`language.ts:66-76`), so the two-year lesson cannot be reconstructed from history.
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) instead of reading the vernalization and photoperiod fields the engine already publishes.
- The Guided season wizard is a two-step field-plus-operation flow with no year marker (`crop-season-wizard.tsx:43-152`).

## Proposed UX

- **Winter wheat field page:** a header with stage, GDD of 1,650, stand, moisture, N, disease and compaction, and a persistent year chip "Year 1 · day 212".
- **Two-year ribbon:** four nodes (Autumn establishment → Dormancy → Spring → Harvest) drawn on one line, with a seam marker at Day 365 and "harvest settles in year 2" written at the last node. The current node is filled; the year index is part of the ribbon, not a separate badge.
- **Vernalization meter:** a gauge "420 / 600 chill hours" with the shortfall in hours, a "flowering gated" chip on the stage strip, and a hint when the autumn was warm ("chill behind pace for the date"). When it completes, the meter fills and the stage unlocks.
- **Feekes card:** the head-emergence window with days left, the wet-head warning (humidity and rain band from the weather outlook), and a Spray now button that opens the spray form with the field prefilled and the label window read back in the preview.
- **Boundary card:** a Day-365 snapshot table (stand, chill hours, open work orders, inventory, cash, NAV) with a "what will cross" column, then after the boundary a diff view that marks carried, changed and closed items. A "no silent reset" line states that the stand and stage persisted.
- **Straw panel:** bales, bale moisture against the 18% forage band, the buyer quote and a Sell straw action, visually separated from the grain ticket.
- **Grain gate:** 600¢/bu reference, grade, moisture, DON test with threshold and discount, refusal codes and the next valid outlet.
- **History:** one chain per field with each entry carrying year, cause and magnitude, e.g. "Year 1 · planted Sep 12 · Year 2 · vernalization 600 h on Feb 14 · Year 2 · harvested Jul 8".
- **Primary flow:** farm map → wheat tile → field page → chill or wet-head warning → enabling action → preview with the year of the cost → confirm → year-stamped result → journal → boundary review.

## Data and server needs

- Add a typed `FieldView` to `protocol.ts` (stage, gddFraction, stand, vernalization hours and requirement, photoperiod factor, disease pressure, compaction) instead of `readonly unknown[]` at `:1199`.
- Read and type the existing `vernalization` readout (`observe-views.ts:617-633`) and `explain` block (`:2719-2730`).
- Put `yearIndex` on journal entries (`language.ts:66-76`) and on `InboxEntryView` (`protocol.ts:1179-1189`).
- Project the Day-365 diff server-side from the same carryover desk the UI already flattens (`carryover-plan.ts:162-213`), so the diff is engine truth, not a UI comparison.
- Type the straw lot (bales, moisture, quote, settlement line) in the storage or sales desk view; `strawFate` already exists at `observe-views.ts:2837`.
- Surface DON risk and the test threshold from `src/farmbench/engine/crop-quality.ts:1867-1925` on the saleable lot view.
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with planting and harvest windows, harvest year offset, price and GDD target.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → wheat field page → year tab → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Chill hours, DON and boundary state are icon plus text, never colour alone; the ribbon's seam is a labelled marker, not just a line.
- Numbers in chill hours, bu/ac, bales, %, ¢/bu and $, tabular; every number's label includes the year when it spans the boundary.
- The ribbon freezes to a static diagram under `prefers-reduced-motion`; the boundary diff is a table that reads in order without animation.
- Plain copy for vernalization, Feekes, head emergence, DON and straw, with first-use glossary tooltips (`src/_astro/src/game/glossary.ts:49-55`).

## Player mental model and learnability

- **Prerequisites:** winter wheat establishes in autumn, needs winter chill and harvests in the summer of the next year; the crop spans two calendar years.
- **Likely misconception:** "the harvest belongs to this year." The ribbon and every ticket must carry the year, and the boundary card must show what moved across.
- **First success:** seeing the vernalization meter complete and the head emerge in spring.
- **Teaching order:** autumn plant → chill → spring N → Feekes spray → cross-boundary harvest → grain and straw sale → rotation.
- **Safe practice:** Practice mode with a 730-day horizon so a student can see one full cycle before the real run; the chill meter is readable at any day.

## Usability risks

- **The player expects a harvest in year one** - prevention: the ribbon shows the year offset from planting; recovery: the boundary card explains what is still growing.
- **Unmet vernalization looks like a stuck crop** - prevention: the meter shows hours and the gated stage with a reason; recovery: a hint names the warm-autumn cause and the wait-or-accept choice.
- **Straw is counted twice** - prevention: the straw lot is a separate object with one settlement line; recovery: the ledger shows one posting per bale.
- **A DON discount is mistrusted** - prevention: the ticket shows the test, the threshold and the discount; recovery: history shows the wet head-emergence window that caused it.

## Emotional experience and pacing

- **Before:** patience - the field is a promise across the winter.
- **During:** quiet monitoring in dormancy, tension at head emergence and the spray window.
- **After:** relief at a clean cross-boundary ticket, or resolve after a DON discount.
- **Peak and ending:** the peak is the first harvest after the long wait; the ending is the boundary diff. Remove boredom from winter, keep the anticipation.

## Juice and feedback moments

- **Vernalization completes** (level 3): the meter fills to 600 and the stage unlocks with one soft pulse; reduced motion: final meter; sound: a single low bell, opt-in.
- **Boundary diff** (level 2): the Day-365 card flips from snapshot to diff with carried rows marked; reduced motion: static table; sound: none.
- **Grain and straw settle** (level 3): two tickets land side by side, each stamped with its year; reduced motion: final tickets; sound: one dry rustle, opt-in.

## Open questions

- Should the winter be skippable, or is the wait part of the lesson?
- How much DON detail can a student act on before it becomes opaque chemistry?
- Is the boundary diff more useful as a card or as a journal entry?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The vernalization meter shows hours against the 600-hour requirement and the gated stage.
- [ ] Every ticket carries the year it settles in.
- [ ] The Day-365 boundary shows a diff and no silent reset.
- [ ] A failed stand cannot mint grain or straw.
- [ ] Grain and straw settle once each, at their own truth.

## Core dependencies (out of scope)

- Vernalization, photoperiod and the year-offset scheduler are engine models (`chill-photoperiod.ts`, `agronomy.ts`); the UI displays them.
- DON grading, straw byproduct accounting and grade discounts are engine and catalog truth.
- Settlement across the save boundary is engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No cross-year identity in the crop UI: the desk never prints the year beside a field, stand, ticket or journal entry, although `CalendarView.yearIndex` is available (`protocol.ts:1168-1177`).
  - The 600-hour vernalization truth exists only in the engine (`observe-views.ts:617-633`); the student sees a stalled crop with no meter and no reason.
  - The catalog's `harvest.year_offset = 1` (`src/farmbench/catalog/data/crops/winter_wheat.json`) is invisible: the harvest-readiness panel (`crop-desk.tsx:1095-1142`) treats the crop like any annual.
  - There is no boundary surface: `carryover-plan.ts` reads a desk record, not the field's stand, chill, work orders and bin state before and after Day 365.
  - Straw is a byproduct with no object of its own: `strawFate` is projected (`observe-views.ts:2837`) but no component lists bales, bale moisture or a buyer quote, and the forage price line is buried in the storage hint class (`lot-quality.ts:757-796`).
  - DON is shown as a bare mycotoxin index on the lot (`lot-quality.ts:149-156`), with no test, threshold, discount or route-to-feed explanation.
  - The journal cannot show which year an event belongs to (`language.ts:66-76`), so the two-year lesson cannot be reconstructed from history.
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) instead of reading the vernalization and photoperiod fields the engine already publishes.
  - The Guided season wizard is a two-step field-plus-operation flow with no year marker (`crop-season-wizard.tsx:43-152`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
