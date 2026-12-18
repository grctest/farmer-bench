# Winter wheat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/04-winter-wheat.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the new Winter wheat commitment card renders the published chilling readout (hours against the 600-hour requirement, shortfall, photoperiod) and the catalog harvest window with its year offset, so the vernalization meter is now real; but the two-year ribbon, the Feekes head-emergence window, DON and sprout risk on the field page, the straw settlement panel and a Day-365 commitment diff still have no surface, and the run-horizon warning exists only inside `get_field_status`.

## Since the last report

- **Fixed - vernalization meter**: `WinterWheatCard` now reads the published readout and draws a gauge with "500 of 600 h chilling · 100 h short" (`winter-wheat-card.tsx:237-271`), rendered in the Crops desk (`crop-desk.tsx:2054`). The readout comes from `vernalizationReadout` (`observe-views.ts:743-759`) attached to the field observation at `observe-views.ts:3914-3915`; the 600-hour constant is `phenology.ts:201` via `agronomy.ts:278-279`. The stage gate itself is real (`phenology.ts:665-674`), but the card shows the shortfall basis rather than an explicit "flowering gated" chip.
- **Fixed - raw tool name in the elevator rumour**: the tool id is now only used to match an action (`info-desk.tsx:788-792`) and the visible button is the label "Inspect the elevator" (`info-desk.tsx:850-859`); `get_elevator_slots` no longer renders as player text.
- **Partly fixed - two-year ribbon and year index**: the new card reads the harvest window and year offset from the crop catalog (`winter-wheat-card.tsx:149-157,284-299`; catalog published at `observation.ts:5896`), but there is no two-year ribbon: the shell still shows only the four-season journey with a `Y{n}` label (`season-journey.tsx:12-40`) and the rotation table is still the only per-row year (`crop-desk.tsx:1964-1980`).
- **Partly fixed - Day-365 boundary**: a generic year-boundary carry-over panel now exists on the Finance desk (`finance-desk.tsx:1467-1572`) fed by `carryoverRows`/`carryoverDelta` (`carryover-plan.ts:163-214`), plus an integrity carry-over card (`integrity-desk.tsx:697-731`) and a night-close receipt of cash, alerts and work orders (`day-clock.tsx:80-121`, `GameScreen.tsx:810`). None of it is a Day-365 snapshot/diff of the wheat stand, chilling hours, lots and tickets, and none is on the Crops desk.
- **Remains - Feekes 10.5.1 card**: the only Feekes text is still in a `get_field_status` tool output (`observability.ts:1946`); no dashboard file matches `Feekes|head emergence` and there is no glossary entry for it (`glossary.ts` has vernalization at 52-56 and mycotoxin at 159-163 only).
- **Partly fixed - harvest card year/DON/sprout**: the year offset now appears on the commitment card, and `donRiskPct` is stamped on harvest lots server-side (`crop-completion-harvest.ts:1096-1159,1438`) and folded into the mycotoxin index (`observe-views.ts:1297-1343`), but the dashboard never reads `donRiskPct` (no match under `src/_astro/src`) and `sproutRiskPct` is published only by the tool (`observability.ts:1102-1110`). The harvest readiness card still shows moisture only (`crop-desk.tsx:2086-2126`, `crop-plan.ts:809-813`).
- **Remains - straw panel**: `strawFate` is still projected on the field block (`observe-views.ts:3434`) and read by nothing in the dashboard; `sell_forage` exists as a generic form (`action-fields.ts:937-942`) and straw is still just a forage product class (`lot-quality.ts:621-622`).
- **Remains - sale gate DON row**: `estimateSale` still builds rows for quantity, base, grade, standing, moisture, dockage, bin mixing and haircut only (`sale-estimate.ts:45-121`), so a DON discount still arrives at the outlet. The lot inspection does show a mycotoxin index gauge (`market-depth.tsx:376-409` reading `lot-quality.ts:316-325`), which is the only DON-adjacent surface.
- **Partly fixed - top-dress N**: `rate_lb_ac` now carries a `lb/ac` unit chip and a floor of 0 (`action-fields.ts:578-585`), but there is no 90 lb/ac ceiling, no shortfall default and no protein/cost preview. The MRTN band stays advisory (`crop-desk.tsx:1332-1337`) and the N planner says protein is "on the barley field read, not this view" (`crop-desk.tsx:1369-1373`).
- **Remains - winterkill card**: nothing in the dashboard matches `winterkill|winter kill|winter kill`; the stand card reports emergence, crust loss and an engine replant call only (`field-stand-card.tsx:426-619`).
- **Remains - untested DON renders "not tested"**: there is no DON row on the bin, field or sale gate, so the "never 0" state still has nowhere to render; the glossary explains mycotoxin (`glossary.ts:159-163`) but no surface asks for a test.
- **Remains - boundary diff Escape/focus**: the action dialog does return focus on Escape (`action-dialog.tsx:264`), but there is no boundary diff to open or close.
- **Newly found - replant button name mismatch**: the button has `aria-label="Replant ${row.fieldId}"` with visible text "Replant this field" (`field-stand-card.tsx:602-607`), so its accessible name is "Replant F-001", not "Replant this field".
- **Newly found - run-horizon warning unreachable**: `get_field_status` computes `requiresMultiYear` and `harvestHorizonNotice` from the catalog window (`observability.ts:1054,1082-1089`), but no field observation carries it, so the commitment card always falls back to "not published here" (`winter-wheat-card.tsx:300-315`) and the plant form has no horizon guard. A 365-day run still accepts a crop whose harvest is past the horizon.
- **Newly found - chilling fraction computed for every stand**: `vernalizationFraction` and `photoperiodFactor` are projected from `WINTER_WHEAT_CHILLING_HOURS` for any crop stand (`observe-views.ts:3356-3364`), including corn, even though the card filters to winter wheat (`winter-wheat-card.tsx:131-136`). The number is meaningless for non-vernalizing crops and could mislead a reader of the raw field block.

## What the prompt asks for

- Baseline on both sides of the boundary: field id, stand GDD, vernalization hours, autumn plant date, soil and weeds, seed stock, year index and opening NAV.
- Trigger in the player's words: planted past Oct 5, a warm autumn leaving the 600-hour requirement unmet, a missed Feekes 10.5.1 spray, winterkill, no harvest by Jul 20 next year, or a damp bin.
- Immediate damage: a stage hold from unmet vernalization, winterkill stand loss, blight pressure and DON risk, compaction, or grain and straw lots with grade and moisture.
- Delayed degradation under visible bounds: autumn establishment cost, lost vernalization, boot-to-anthesis water stress, shatter and sprout damage, Fusarium/DON grade loss and night spoilage.
- Spread: pressure on neighbouring small grains, the following rotation crop, shared machines, bins, the straw buyer and liabilities.
- Persistence: the stand and its stage cross Day 365 rather than resetting; a failed stand, seedbank, pathogen pressure, lot condition and debts survive.
- Observation: unmet vernalization, winterkill risk, a wet head-emergence window, sprout risk or a wet bin, each with the resolving action.
- Recovery priced once: replant, a Feekes-timed spray, drying and aeration, with residual damage kept.
- Refusal and valuation: grain and straw through every outlet at the same grade, moisture and DON truth.
- Settlement: autumn costs in year one and summer revenue in year two, reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,650, stand, moisture, N, disease | partial | partial | no | Stress chips `crop-plan.ts:73-174`; risk strip `crop-plan.ts:203-433`; GDD only as a percent `crop-plan.ts:113-121`; `baseTempC`/`upperTempC` projected `observe-views.ts:3352-3355` but unread; N planner `crop-desk.tsx:1252-1381` |
| Two-year ribbon: autumn, dormancy, spring, harvest with year index | no | no | no | Four-season ribbon only `season-journey.tsx:12-40`; year index exists in the calendar contract `protocol.ts:804`; the wheat card shows one harvest row `winter-wheat-card.tsx:284-299` |
| Vernalization meter: hours of 600, flowering gated until complete | partial | partial | no | Gauge and shortfall `winter-wheat-card.tsx:237-271`; readout `observe-views.ts:743-759`; 600 h `phenology.ts:201`; stage gate `phenology.ts:665-674`; tool progress `observability.ts:1056-1073`; no explicit gate chip |
| Planting card: autumn window, chilling outlook per date | partial | partial | no | Window text in the season wizard `season-plan.ts:114-125`; fall soil-temp copy `season-plan.ts:137-148`; no chilling outlook |
| Spring N top-dress: bounded 0-90 lb/ac with cost preview | partial | partial | no | MRTN band `crop-desk.tsx:1332-1337`; `rate_lb_ac` min 0, unit lb/ac `action-fields.ts:578-585`; no max, default or live preview |
| Feekes 10.5.1 card: window, wet-head warning, spray action | no | partial | no | Wheat note only in a tool output `observability.ts:1946`; generic spray form `action-catalog.ts:240-243` |
| Harvest card: moisture, DON/sprout risk, year the ticket lands | partial | partial | no | Moisture only `crop-plan.ts:780-936`; year offset on the commitment card `winter-wheat-card.tsx:284-299`; DON unread in the client, sprout risk tool-only `observability.ts:1102-1110` |
| Boundary card: Day-365 snapshot and diff | partial | partial | no | Generic carry-over panel `finance-desk.tsx:1467-1572`; carry-over card `integrity-desk.tsx:697-731`; night receipt `day-clock.tsx:80-121`; no crop commitment snapshot |
| Straw panel: bales, moisture, buyer quote, separate settlement | no | partial | no | `strawFate` published `observe-views.ts:3434` and unread; forage sale form `action-fields.ts:937-942`; straw is a forage lot class `lot-quality.ts:621-622` |
| Sale gate: grain grade, moisture, DON; straw on its own line | partial | yes | yes | Gate `sale-estimate.ts:189-300`; no DON row; mycotoxin gauge `lot-quality.ts:316-325`; generic sale ticket `grain-sale-wizard.tsx:128-132` |
| Bin page: moisture, heat, sprout/DON risk, days held | partial | partial | no | Bin strip `crop-plan.ts:985-1010` (moisture, holding window, heating only); passport `lot-quality.ts:378-552`; crop-aware safe band only on the storage desk `lot-quality.ts:784-841`, `storage-desk.tsx:268` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:146-194`; receipt basis settled/estimate `game-ui.tsx:352-463`; moisture gauge labels "(estimate)" `crop-desk.tsx:2089` |
| History: events with cause, magnitude and year | partial | no | no | Rotation timeline with year column `crop-desk.tsx:1922-2035`; seasons and yield only |

## Gaps

- The vernalization card reads a generic fraction: the field block computes chilling for every stand (`observe-views.ts:3356-3364`), while the card filters to wheat, so the published number has no crop gate and non-wheat readers see a winter-wheat percentage.
- The stage hold is not named: `stageForStandGdd` returns `vegetative` when flowering/grain-fill/mature is reached without chilling (`phenology.ts:665-674`), and the card prints "Stage vegetative" without saying the stage is gated.
- No two-year ribbon: the only year-stamped crop row is the harvest line in the commitment card; the shell is a four-season loop (`season-journey.tsx:12-40`).
- No Day-365 commitment diff: the carry-over panels flatten money/count/state rows (`carryover-plan.ts:163-214`) and the night receipt lists cash, alerts, deadlines and work orders (`day-clock.tsx:80-121`); stand, chill hours, inventory and the ledger are not compared.
- The Feekes stage and wet-head warning are tool-output truth (`observability.ts:1946`), not a card; the spray form never shows the head-emergence window.
- Harvest hides DON and sprout risk: `harvestReadiness` reads only moisture from the explain block (`crop-plan.ts:809-813`), while `donRiskPct` (stamped at `crop-completion-harvest.ts:1438`) and the sprout limiter (`observe-views.ts:3253-3264`) are unread.
- Straw is invisible: `strawFate` is published (`observe-views.ts:3434`), the catalog flags `straw_yielding` (`winter_wheat.json:72`) and `sell_forage` exists (`action-fields.ts:937-942`), but no panel ties a straw lot to its harvest or its settlement.
- The sale gate has no DON row (`sale-estimate.ts:45-121`) and no commodity stamp, so the 600¢/bu reference (`winter_wheat.json:64-68`) is never shown against the lot.
- Top-dress N is a generic form: `rate_lb_ac` has a unit but no 0-90 bound displayed as a bound, no shortfall default and no protein or cost preview (`action-fields.ts:578-585`).
- No winterkill card: the stand card reports emergence and crust (`field-stand-card.tsx:426-619`) but not frost-killed stand or its replant/cut-for-straw fork.
- The replant CTA's accessible name is the field id, not its visible label (`field-stand-card.tsx:602-607`).

## Proposed UX

- **Entry:** Crops desk -> Winter wheat group -> field card -> the active-field panel, with a "two-year crop" badge beside the name.
- **Two-year ribbon at the top of the field page:** autumn (year 1) -> dormancy -> spring -> harvest (year 2), the current segment highlighted, `Y{n}` stamped on every segment and every ticket line. It wraps at 360 px instead of scrolling.
- **Vernalization meter:** keep the new gauge, add the explicit stage chip "flowering gated" with the reason and a hint that names a warm autumn when the pace lags. It reads the published fraction; it never estimates hours itself.
- **Feekes card (spring):** the head-emergence window as a date band, a wet-head warning with the Fusarium note, and a spray button carrying the product and cost preview.
- **Top-dress control:** a bounded number field 0-90 lb/ac, step 1, default the shortfall, unit chip lb/ac and a live cost estimate; the split-pass note stays with the fertilize work order.
- **Harvest card:** moisture gauge (already), DON and sprout risk chips with their source, the harvest window with days left, and "settles in Y2" on the ticket.
- **Boundary card:** on Day 365, a snapshot of stand, chill hours, open work orders, inventory and ledger, then a diff after the boundary ("stand persisted 0.83; 4 work orders moved; 2 lots carried"). It is re-openable from the journal and closes on Escape back to the card.
- **Straw panel:** bales, moisture, buyer quote and "settles on its own line", tied to the same harvest id so a bale is counted once.
- **Primary flow:** plant in the autumn window -> watch the meter through winter -> top-dress -> Feekes spray -> boundary diff -> harvest in Y2 -> grain and straw tickets side by side -> sale gate.
- **Empty state:** "No winter wheat yet. Plant in the autumn window; harvest comes after the year boundary."

## Data and server needs

- Read and render the chilling readout (`observe-views.ts:743-759`) and gate the raw fraction to vernalizing stands so other crops do not carry a wheat percentage (`observe-views.ts:3356-3364`).
- Publish the stage-hold flag beside the stand stage so the card can say "flowering gated" from `phenology.ts:665-674` rather than infer it.
- Add planting day and the harvest year offset to the field block, and project `harvestHorizonNotice`/`requiresMultiYear` (`observability.ts:1054-1089`) so the card can warn inside a 365-day run.
- Publish the Feekes stage or a stage alias and the head-emergence window from the engine instead of a tool-only note (`observability.ts:1946`).
- Carry DON (tested value, threshold, discount) and the sprout-damage limiter into the harvest explain block and the sale gate (`observe-views.ts:3253-3264`, `sale-estimate.ts:189-300`).
- Expose `strawFate` and the straw lot tied to a harvest id in the storage and field projections (`observe-views.ts:3434`).
- Publish a boundary diff (stand, chill hours, work orders, inventory, ledger deltas) keyed to Day 365; the calendar contract already carries `yearIndex` (`protocol.ts:804`).
- Top-dress: expose the 0-90 lb/ac plan bound and the shortfall default in the action input schema (`action-fields.ts:578-585`).

## Accessibility

- Keyboard path: Crops desk -> wheat field -> year tab -> action -> confirm; the year tab is a real button with `aria-pressed`.
- Chill hours, DON and boundary state are icon plus text, never colour alone; the ribbon segments carry `aria-current` like the season ribbon (`season-journey.tsx:21-23`).
- Numbers in chill hours, bu/ac, bales, % and ¢/bu, tabular; the year index is part of each number's label ("Harvest, year 2").
- Reduced motion freezes the ribbon; sound is opt-in.
- At 360 px the ribbon wraps, the boundary diff stacks, and the spray and year controls keep 44 px targets. The new commitment card already uses flex-wrap rows (`winter-wheat-card.tsx:215,228,255`), but 360 px and axe were not re-tested this pass.
- Axe is serious/critical clean with the boundary card open; Escape closes it and returns focus to the boundary card.
- Plain copy for vernalization, Feekes, head emergence, DON and straw, with first-use glossary links (`glossary.ts:52-56`; a Feekes entry is missing).

## Player mental model and learnability

- **Prerequisites:** winter wheat needs autumn establishment, winter chill and a summer harvest; the crop spans two calendar years.
- **Likely misconception:** "the harvest belongs to this year." The ribbon and every ticket must carry the year, and the boundary card must show what moved across.
- **First success:** seeing the vernalization meter complete and the head emerge.
- **Teaching order:** autumn plant -> chill -> spring N -> Feekes spray -> cross-boundary harvest -> grain and straw sale -> rotation.
- **Safe practice:** Practice mode with a 730-day horizon so a student can see one full cycle before the real run.

## Usability risks

- **The player expects a harvest in year one** - prevention: the ribbon shows the year offset from planting; recovery: the boundary card explains what happened.
- **Unmet vernalization looks like a stuck crop** - prevention: the meter shows hours and the gated stage with a reason; recovery: a hint names the warm-autumn cause.
- **Straw is counted twice** - prevention: the straw lot is a separate object with one settlement line; recovery: the ledger shows one posting per bale.
- **A DON discount is mistrusted** - prevention: the ticket shows the test, the threshold and the discount; recovery: the history shows the wet window that caused it.
- **The boundary diff traps the player** - prevention: Escape closes it with focus returning to the boundary card; recovery: the diff stays re-openable from the journal.
- **An untested DON value reads as zero** - prevention: the sale gate shows "DON not tested" with the test action, never 0; recovery: the ticket prints the result and threshold once tested.
- **A replant CTA is mislabelled to assistive tech** - prevention: the accessible name matches the visible text "Replant this field"; recovery: screen-reader users can still find the field id in the stand card heading.

## Emotional experience and pacing

- **Before:** patience - the field is a promise across the winter.
- **During:** quiet monitoring in dormancy, tension at head emergence.
- **After:** relief at a clean cross-boundary ticket, or resolve after a DON discount.
- **Peak and ending:** the peak is the first harvest after the long wait; the ending is the boundary diff. Remove boredom from the winter, keep the anticipation.

## Juice and feedback moments

- **Vernalization completes** (level 3): the meter fills to 600 and the stage unlocks with one soft pulse; reduced motion: final meter; sound: a single low bell, opt-in.
- **Boundary diff** (level 2): the Day-365 card flips to show what persisted; reduced motion: static table; sound: none.
- **Grain and straw settle** (level 3): two tickets land side by side; reduced motion: final tickets; sound: one dry rustle, opt-in.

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
- [ ] Top-dress N is bounded to 0-90 lb/ac with a unit chip and a default, and Review is reachable without typing.
- [ ] The boundary diff closes on Escape and returns focus to the boundary card.
- [ ] An untested DON value renders "not tested", never 0, at every outlet.
- [ ] Grain and straw each end in their own in-dialog receipt carrying the year index.
- [ ] The ribbon and boundary card have no horizontal overflow at 360 px and no serious or critical axe violations.
- [ ] The run-horizon warning is visible before planting in a 365-day run.

## Core dependencies (out of scope)

- Vernalization, photoperiod and the year-offset scheduler are engine models.
- DON grading, straw byproduct accounting and grade discounts are engine and catalog truth.
- Settlement across the save boundary is engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
