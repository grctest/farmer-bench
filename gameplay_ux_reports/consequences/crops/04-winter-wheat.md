# Winter wheat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/04-winter-wheat.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field card shows stage, GDD progress, soil water, temperature and stand readings, the harvest card labels its moisture estimate, and the year index is visible in the shell and in the rotation table, but the 600-hour vernalization meter, the two-year ribbon, the Feekes window, the Day-365 boundary diff and the straw settlement have no surface, and the vernalization fraction the engine publishes on every field is read by nothing.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/04-winter-wheat.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 218 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The vernalization meter shows hours against the 600-hour requirement and the gated stage | gap holds | gap: Gate 6 (pass with one gap) - no vernalization meter exists: vernalizationFraction and photoperiodFactor are projected for every stand but no desk reads them, and the 600-hour requirement is never shown [assertion: Error: expect(locator).toBeVisible() failed] |
| Every ticket carries the year it settles in | gap holds | gap: WW-H2 - the year index is only a Y1 shell label and a rotation-table column; no harvest, grain or straw ticket carries the year it settles in, and a 365-day run accepts winter wheat that can never be harvested [assertion: Error: expect(locator).toBeVisible() failed] |
| The Day-365 boundary shows a diff and no silent reset | gap holds | gap: Gate 5 (pass for the stand, chill and lots; partial for carryover evidence) - there is no boundary card or diff: the season recap exists but it is not a Day-365 snapshot compared with the state after [assertion: Error: expect(locator).toBeVisible() failed] |
| A failed stand cannot mint grain or straw | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('button', { name: /Replant this field/ }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-004/consequences-crops-04-wint-7a99a-cannot-mint-grain-or-straw-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-004/consequences-crops-04-wint-7a99a-cannot-mint-grain-or-straw-/error-context.md) |
| Grain and straw settle once each, at their own truth | gap holds | gap: Gate 8 (pass for grain and straw truth; one DON-channel gap) - straw is invisible: strawFate is published but unread, and no panel ties a straw lot to its harvest or its own settlement line [assertion: Error: expect(locator).toBeVisible() failed] |
| Top-dress N is bounded to 0-90 lb/ac with a unit chip and a default, and Review is… | gap holds | gap: Gate 7 (pass with a caveat) - the rate is a generic "0 or more" field with no 0-90 bound, no shortfall default and no protein/cost preview; Review stays disabled until a product is typed in [assertion: Error: expect(locator).toHaveAttribute(expected) failed] |
| The boundary diff closes on Escape and returns focus to the boundary card | gap holds | gap: the action dialog does return focus on Escape, but there is no boundary card or boundary diff to open and close [assertion: Error: expect(locator).toBeVisible() failed] |
| An untested DON value renders "not tested", never 0, at every outlet | gap holds | gap: WW-H1 - no DON row exists on the bin, field or sale gate, so an untested value has no "not tested" state to render, and the whole-field harvest path never stamps donRiskPct [assertion: Error: expect(locator).toBeVisible() failed] |
| Grain and straw each end in their own in-dialog receipt carrying the year index | gap holds | gap: Gate 9 (pass, source-derived) settles grain and straw once, but the harvest dialog is a generic tool form - no grain or straw receipt, and no year index on either. [assertion: Error: expect(locator).toBeVisible() failed] |
| The ribbon and boundary card have no horizontal overflow at 360 px and no serious or… | gap holds | gap: neither the two-year ribbon nor the boundary card exists, so their 360 px reflow and axe state cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A failed stand cannot mint grain or straw` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByRole('button', { name: /Replant this field/ }) · Expected: visible · Timeout: 20000ms.



### Notes

- The failed-stand test failed before its gap marker: no `Replant this field` button is offered in the farm office dialog.
- `A failed stand cannot mint grain or straw`: a replant button is present but its accessible name is `Replant F-001` (visible text `Replant this field`), so `getByRole('button', { name: /Replant this field/ })` matches nothing.
<!-- test-run-evidence:end -->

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
| Field header: stage, GDD to 1,650, stand, moisture, N, disease | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; N planner `crop-desk.tsx:1245-1374`; GDD only as a percent `crop-plan.ts:111-119` |
| Two-year ribbon: autumn, dormancy, spring, harvest with year index | no | no | no | Four-season ribbon only `season-journey.tsx:12-40`; the calendar year index exists `protocol.ts:3207-3215` |
| Vernalization meter: hours of 600, flowering gated until complete | no | no | no | The fraction is published `observe-views.ts:3380-3383` but unread; 600 hours `phenology.ts:134`; glossary term `glossary.ts:51-56` |
| Planting card: autumn window, chilling outlook per date | partial | partial | no | Window text in the season wizard `season-plan.ts:106-126`; fall soil-temp copy `season-plan.ts:143-148`; no chilling outlook |
| Spring N top-dress: bounded 0-90 lb/ac with cost preview | partial | partial | no | MRTN band `crop-desk.tsx:1325-1334`; fertilize form `action-catalog.ts:220-229`; generic bounded input `action-inputs.ts:35-45` |
| Feekes 10.5.1 card: window, wet-head warning, spray action | no | partial | no | The wheat note exists only in a tool output `observability.ts:1946-1951`; generic spray form `action-catalog.ts:230-239` |
| Harvest card: moisture, DON/sprout risk, year the ticket lands | partial | partial | no | Moisture only `crop-plan.ts:743-914`; the catalog year offset is projected `observation.ts:4892` and unread |
| Boundary card: Day-365 snapshot and diff | no | no | no | Year index in the shell `season-journey.tsx:34-37`; the season recap exists `season-recap.tsx:51` but is not a boundary diff |
| Straw panel: bales, moisture, buyer quote, separate settlement | no | partial | no | `strawFate` is published `observe-views.ts:3458` and unread; forage sale `action-catalog.ts:1317-1319`; straw is a forage lot class `lot-quality.ts:608-621` |
| Sale gate: grain grade, moisture, DON; straw on its own line | partial | yes | yes | Gate `sale-estimate.ts:188-298`; no DON row; mycotoxin gauge on the lot `lot-quality.ts:313-322`; ticket `grain-sale-wizard.tsx:124-128` |
| Bin page: moisture, heat, sprout/DON risk, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988`; lot passport `lot-quality.ts:375-541`; sprout limiter unread `observe-views.ts:3277-3289` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; no settled stamp |
| History: events with cause, magnitude and year | partial | no | no | Rotation table carries yearIndex `crop-desk.tsx:1959-1977`; seasons and yield only |

## Gaps

- The vernalization meter has no UI: `vernalizationFraction` and `photoperiodFactor` are projected for every stand (`observe-views.ts:3380-3388`), the requirement is 600 hours (`phenology.ts:134`), and the glossary defines the term (`glossary.ts:51-56`), but no desk reads the fraction.
- No two-year ribbon or boundary diff: the Year index appears only as "Y1" text in the shell (`season-journey.tsx:34-37`), and the rotation table's year column (`crop-desk.tsx:1959-1977`) is the only place a crop's year is attached to a row.
- The Feekes stage is tool-output truth (`observability.ts:1946-1951`), not a card; the player cannot see the head-emergence window or the wet-head warning before opening a spray form.
- Harvest has no year stamp and no DON/sprout risk: `harvestReadiness` reads moisture only (`crop-plan.ts:743-914`), while the engine pushes a winter-wheat sprout-damage limiter (`observe-views.ts:3277-3289`) that the client never displays.
- Straw is invisible: `strawFate` is on the field block (`observe-views.ts:3458`), the catalog flags `straw_yielding` (`winter_wheat.json`), and `sell_forage` exists (`action-catalog.ts:1317-1319`), but no panel ties a straw lot to its harvest or its settlement.
- The sale gate has no DON row (`sale-estimate.ts:278-286` shows sample grade only), so a DON discount arrives at the outlet rather than in the preview.
- Top-dress N is a generic fertilize form: no 0-90 lb/ac bound displayed as a bound, no protein or cost preview, no default of the shortfall.
- No winterkill card: the stand card reports emergence and crust (`field-stand-card.tsx:424-619`) but not frost-killed stand or its replant/cut-for-straw fork.

## Proposed UX

- **Entry:** Crops desk -> Winter wheat group -> field card -> the active-field panel, with a "two-year crop" badge beside the name.
- **Two-year ribbon at the top of the field page:** autumn (year 1) -> dormancy -> spring -> harvest (year 2), the current segment highlighted, `Y{n}` stamped on every segment and every ticket line. It wraps at 360 px instead of scrolling.
- **Vernalization meter:** a gauge "420 / 600 chill hours" with the stage chip "flowering gated" and a reason line, plus a hint that names a warm autumn when the pace lags. It reads the published fraction; it never estimates hours itself.
- **Feekes card (spring):** the head-emergence window as a date band, a wet-head warning with the Fusarium note, and a spray button carrying the product and cost preview.
- **Top-dress control:** a bounded number field 0-90 lb/ac, step 1, default the shortfall, unit chip lb/ac, and a live cost estimate; the split-pass note stays with the fertilize work order.
- **Harvest card:** moisture gauge (already), the DON and sprout risk chips with their source, the harvest window with days left, and "settles in Y2" on the ticket.
- **Boundary card:** on Day 365, a snapshot of stand, chill hours, open work orders, inventory and ledger, then a diff after the boundary ("stand persisted 0.83; 4 work orders moved; 2 lots carried"). It is re-openable from the journal and closes on Escape back to the card.
- **Straw panel:** bales, moisture, buyer quote and "settles on its own line", tied to the same harvest id so a bale is counted once.
- **Primary flow:** plant in the autumn window -> watch the meter through winter -> top-dress -> Feekes spray -> boundary diff -> harvest in Y2 -> grain and straw tickets side by side -> sale gate.
- **Empty state:** "No winter wheat yet. Plant in the autumn window; harvest comes after the year boundary."

## Data and server needs

- Read and render `vernalizationFraction` (and the stand's chill hours against 600) from the field projection (`observe-views.ts:3380-3388`); publish hours accrued as well as the fraction if the engine has it.
- Add planting day and the harvest year offset to the field block beside `gddFraction`, so the ribbon can place the stand on a two-year axis (`observation.ts:4892` already carries the crop's harvest window).
- Publish the Feekes stage or a stage alias and the head-emergence window from the engine instead of a tool-only note (`observability.ts:1946-1951`).
- Carry DON (tested value, threshold, discount) and the sprout-damage limiter into the harvest explain block and the sale gate (`observe-views.ts:3277-3289`, `sale-estimate.ts:188-298`).
- Expose `strawFate` and the straw lot tied to a harvest id in the storage and field projections (`observe-views.ts:3458`).
- Publish the boundary diff (stand, chill hours, work orders, inventory, ledger deltas) as a desk projection keyed to Day 365 (`protocol.ts:3207-3215` gives the calendar only).
- Top-dress: expose the 0-90 lb/ac plan bound and the shortfall default in the action input schema.

## Accessibility

- Keyboard path: Crops desk -> wheat field -> year tab -> action -> confirm; the year tab is a real button with `aria-pressed`.
- Chill hours, DON and boundary state are icon plus text, never colour alone; the ribbon segments carry `aria-current` like the season ribbon (`season-journey.tsx:21-23`).
- Numbers in chill hours, bu/ac, bales, % and ¢/bu, tabular; the year index is part of each number's label ("Harvest, year 2").
- Reduced motion freezes the ribbon; sound is opt-in.
- At 360 px the ribbon wraps, the boundary diff stacks, and the spray and year controls keep 44 px targets.
- Axe is serious/critical clean with the boundary card open; Escape closes it and returns focus to the boundary card.
- Plain copy for vernalization, Feekes, head emergence, DON and straw, with first-use glossary links (`glossary.ts:51-56`).

## Player mental model and learnability

- **Prerequisites:** winter wheat needs autumn establishment, winter chill and a summer harvest; the crop spans two calendar years.
- **Likely misconception:** "the harvest belongs to this year." The ribbon and every ticket must carry the year, and the boundary card must show what moved across.
- **First success:** seeing the vernalization meter complete and the head emerge.
- **Teaching order:** autumn plant -> chill -> spring N -> Feekes spray -> cross-boundary harvest -> grain and straw sale -> rotation.
- **Safe practice:** Practice mode with a 730-day horizon so one full cycle can be seen before the real run.

## Usability risks

- **The player expects a harvest in year one** - prevention: the ribbon shows the year offset from planting; recovery: the boundary card explains what happened.
- **Unmet vernalization looks like a stuck crop** - prevention: the meter shows hours and the gated stage with a reason; recovery: a hint names the warm-autumn cause.
- **Straw is counted twice** - prevention: the straw lot is a separate object with one settlement line; recovery: the ledger shows one posting per bale.
- **A DON discount is mistrusted** - prevention: the ticket shows the test, the threshold and the discount; recovery: the history shows the wet window that caused it.
- **The boundary diff traps the player** - prevention: Escape closes it with focus back on the boundary card; recovery: the diff stays re-openable from the journal.
- **An untested DON value reads as zero** - prevention: the sale gate shows "DON not tested" with the test action, never 0; recovery: the ticket prints the result and threshold once tested.

## Emotional experience and pacing

- **Before:** patience - the field is a promise across the winter.
- **During:** quiet monitoring in dormancy, tension at head emergence.
- **After:** relief at a clean cross-year ticket, or resolve after a DON discount.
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

## Core dependencies (out of scope)

- Vernalization, photoperiod and the year-offset scheduler are engine models.
- DON grading, straw byproduct accounting and grade discounts are engine and catalog truth.
- Settlement across the save boundary is engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
