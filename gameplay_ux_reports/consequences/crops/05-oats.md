# Oats - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/05-oats.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the crop card already shows the 2.5 bu/ac seed rate in bushels, the companion ribbon names a standing nurse crop, the harvest card labels its moisture estimate, and the lot passport shows test weight, ventilation and mycotoxin risk; but the 32 lb/bu basis never appears beside the seed, the nurse-crop termination outcome is not stated, high-airflow storage is a bare field, the feed-versus-milling outlet is not shown for grain, and the oats harvest window is unread.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/05-oats.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 199 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Seed is shown and charged in bushels at the 32 lb/bu basis on plant and replant | gap holds | gap: the engine uses the 32 lb/bu basis consistently for seed conversion, handling and grade, but the basis never appears beside the seed, and the plant dialog shows a generic seed-units field rather than a bushel preview with stock after and cost [assertion: Error: expect(locator).toBeVisible() failed] |
| A terminated nurse crop mints no grain or straw | gap holds | gap: the engine keeps the nurse companion as a separate intercrop record that cannot mint a grain lot, but the ribbon only names it and the N-credit timing - it never states that termination yields no grain or straw, and shows no light or water cost [assertion: Error: expect(locator).toBeVisible() failed] |
| Test weight and mould grade are visible before the sale | gap holds | gap: OO-M2/OO-L2 - test weight is a sale-lot gauge only and the bin strip carries no mould grade, so neither is visible before the sale; field Fusarium/DON truth never reaches an oats lot and the spot base 350 c/bu disagrees with the catalog 400 c/bu [assertion: Error: expect(locator).toBeVisible() failed] |
| High-airflow storage shows its effect on grade over time | gap holds | gap: Gate 6 (Partial) - airflow is on/off in the lot passport and a dropdown inside the storage form; no card shows the mould-risk estimate at a chosen airflow over time [assertion: Error: expect(locator).toBeVisible() failed] |
| Grain and straw settle once each | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| Seed is bounded to available bushels, defaults to acres x 2.5 bu/ac and shows the 32… | gap holds | gap: the seed field is a generic whole-number input, not bounded to available bushels, with no acres x 2.5 bu/ac default and no 32 lb/bu basis beside the field [assertion: Error: expect(locator).toBeVisible() failed] |
| Companion choices are a picker; an ineligible companion is disabled with its reason in… | gap holds | gap: no companion picker exists on the Crops desk, and the catalog declares oats interseed_allowed: false with no reason shown [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest dialog ends in a receipt with grain and straw lines and does not vanish… | gap holds | gap: OO-M3 - the harvest dialog is a generic tool form: no grain or straw receipt lines exist on it, and the zoned harvest omits the generic shatter curve [assertion: Error: expect(locator).toBeVisible() failed] |
| The bin dialog shows airflow's effect on the mould-risk estimate before drying is… | gap holds | gap: there is no bin dialog on the Crops desk and no mould-risk estimate as a function of airflow and moisture in the storage projection [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the nurse-crop card and bin page do not overflow horizontally and axe is… | gap holds | gap: neither a nurse-crop card nor a bin dialog exists, so their 360 px reflow and axe state cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Grain and straw settle once each` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- `Grain and straw settle once each` is an unexpected pass: the `test.fail()` marker at `05-oats.e2e.ts:125` no longer reproduces - both `/straw/i` and `/settle/i` assertions passed, so the result status is `passed` while the test status is `unexpected`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: field id, stand stage and GDD on the 4.4 °C base, seed debited in bushels, soil moisture and compaction, weed seedbank, N sufficiency, nurse-crop choice and opening NAV.
- Trigger in the player's words: a frozen or late seedbed, early frost at boot, drought at boot, a wet July harvest, a nurse crop left with no harvest, or a damp bin with poor airflow.
- Immediate damage: stand loss or frost kill, infection pressure, compaction, or grain and straw lots on the 32 lb/bu basis.
- Delayed degradation under visible bounds: stand and Ky yield loss, shatter and sprout, mould and mycotoxin grade loss, shrink and night spoilage.
- Spread: pressure on neighbouring fields, the companion nurse crop, the following rotation crop, shared machines, bins and feed buyers.
- Persistence across the year boundary: a failed stand, seedbank, pathogen pressure, lot condition and debts.
- Observation: a frozen seedbed, frost or boot risk, drought, a wet-harvest forecast or a mouldy bin, each with the resolving action.
- Recovery priced once: replant, spray, drying and aeration, with residual damage kept and correct bushel accounting.
- Refusal and valuation: spot, feed, contract, donation and straw - a low-test-weight lot must not earn milling price.
- Settlement: seed bushels, N, fuel, drying, grain and straw inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,100 on the 4.4 °C base, stand, moisture, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:71-174`; base temp is not labelled; GDD only as a percent `crop-plan.ts:111-119`; N planner `crop-desk.tsx:1245-1374` |
| Seed tile: 2.5 bu/ac with the 32 lb/bu basis beside it | partial | partial | no | Crop card shows "Seed rate 2.5 bu/ac" `crop-desk.tsx:427-435`; the 32 lb/bu profile is in `grain-handling.json:72-92` and `crop-plan.ts:639-741`, never rendered beside the seed |
| Nurse-crop card: companion, its light and water cost, termination outcome | partial | partial | no | Companion ribbon `field-desk.tsx:460-508` names the companion and the N-credit timing; no light/water cost, no "no grain, no straw" copy |
| Harvest card: moisture, shatter, Jul 5-25 window, straw estimate | partial | partial | no | `harvestReadiness` moisture-only `crop-plan.ts:743-914`; window projected `observation.ts:4892` and unread for grain |
| Bin page: moisture, mould risk, airflow setting, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988`; passport has ventilation on/off `lot-quality.ts:484-486`; airflow is a form field only `action-fields.ts:181-192` |
| Sale gate: 400¢/bu, test weight, mould grade, feed vs milling outlet | partial | yes | yes | Gate `sale-estimate.ts:188-298`; test-weight gauge `lot-quality.ts:297-312`; sample-grade row `sale-estimate.ts:278-286`; outlets are not listed for grain `crop-desk.tsx:296-353` |
| Grain and straw lots settle once each | partial | yes | yes | Ticket `grain-sale-wizard.tsx:124-128`; straw is a forage lot `action-catalog.ts:1317-1319`; `strawFate` is published `observe-views.ts:3458` and unread |
| Warnings name the cause and the next action | partial | partial | partial | Alert-derived loss lines `crop-plan.ts:928-952`; mould and wet-holding copy `language.ts:308-313`; journal delta is cash only `feedback.ts:13-21` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; no settled stamp |
| History: every lot including straw on one chain | partial | no | no | Rotation timeline seasons only `crop-desk.tsx:1917-2031`; harvest attribution per field `crop-desk.tsx:1376-1540` |

## Gaps

- The 32 lb/bu basis is never shown beside the seed: the crop card prints the unit from the catalog (`crop-desk.tsx:427-435`) while the handling profile's test weight (`grain-handling.json:72-92`) is only used on sale lots (`lot-quality.ts:297-312`), so "2.5 bu of seed" and "32 lb/bu grain" never meet on screen.
- No seed-bushel preview: the plant dialog shows a generic bounded seed field, not `acres x 2.5 bu/ac` with the bushels debited and the cost.
- The nurse-crop card states the N-credit timing (`field-desk.tsx:488-490`) but not that termination yields no grain or straw, and it shows no light or water cost; the catalog also declares oats `interseed_allowed: false` (`oats.json`), so the companion option needs an honest availability reason.
- No high-airflow card: ventilation is an on/off row in the lot passport (`lot-quality.ts:484-486`), while the airflow setting is a dropdown inside `manage_storage` (`action-fields.ts:181-192`); nothing shows the mould-risk estimate at the chosen airflow before drying is confirmed.
- The feed-versus-milling outlet split is absent: `marketOutlets` is projected for every crop (`observation.ts:4893`) but rendered only for produce (`crop-desk.tsx:296-353`), so an oats grower cannot see where the lot can go.
- The harvest window and frost/shatter risk are not on the field page; the window is catalog truth (`oats.json`) and the shatter limiter is computed in the explain block (`observe-views.ts:3188-3192`) but unread.
- No straw chain: `strawFate` (`observe-views.ts:3458`) and the straw-yielding flag have no panel, and the straw lot is not grouped with its grain lot in any history.
- Test weight is a sale-lot gauge only; a field-side projection (`harvestExplainView` publishes `qualitySplit.testWeight`, `observe-views.ts:3342-3349`) is not read by `harvestReadiness` (`crop-plan.ts:787-791`).

## Proposed UX

- **Entry:** Crops desk -> Oats group -> field card -> active-field panel.
- **Seed tile:** "Seed 2.5 bu/ac · 32 lb/bu basis · 100 ac = 250 bu" with the stock left and the cost, so the bushel math is visible before the plant dialog.
- **Nurse-crop card:** companion name and badge, the light/water cost in one line, and two explicit endings - "terminate: N credit, no grain, no straw" and "harvest companion: grain only if the companion is a grain crop". When the catalog does not allow interseeding, the card says so with the reason instead of hiding the option.
- **Bin page:** per lot - moisture, mould-risk estimate with the moisture it came from, airflow as a stepped control with the risk updating, days held, and an Aerate action. The estimate is labelled; the settled grade stays on the sale ticket.
- **Harvest card:** moisture gauge, Jul 5-25 window with days left, shatter chip, and the straw estimate as a separate line.
- **Sale gate:** a "feed vs milling" row above the price, with the test-weight threshold in words and which outlet is disabled and why.
- **Primary flow:** plant with the bushel preview -> companion card shows both endings -> boot/frost chip -> harvest receipt keeps grain and straw lines -> bin card raises airflow -> sale gate splits feed and milling -> two settlements.
- **Empty state:** "No oats yet. Plant a cool-season small grain from the Crops desk."

## Data and server needs

- Publish the seed basis (`test_weight_lb_per_bu`) beside the seed rate in the crop slice, or read it from the handling profile already projected (`observation.ts:4901-4941`).
- Add a seed-bushels preview (acres x rate, stock after, cost) to the plant action preview.
- Project the companion's light/water cost and the termination outcome, and the interseeding availability reason, into the field or action view (`observe-views.ts:3462-3464` publishes only the companion id).
- Expose the mould-risk estimate as a function of airflow and moisture in the storage projection so the bin dialog can show it before commit.
- List `marketOutlets` for grain crops, not only produce (`observation.ts:4893` vs `crop-desk.tsx:296-353`).
- Carry the harvest window, shatter limiter and straw estimate into the field harvest projection (`observe-views.ts:3060-3120`).
- Tie the straw lot to its grain harvest id in the storage/records projection (`observe-views.ts:3458`).

## Accessibility

- Keyboard path: Crops desk -> oats field -> action -> confirm.
- Test weight, mould grade and companion status are icon plus text, never colour alone.
- Numbers in bu/ac, bu of seed, lb/bu, %, ¢/bu and dollars, tabular; seed and yield always name their basis.
- Reduced motion freezes the boot-to-head animation; sound is opt-in.
- The airflow stepper is 44 px and its accessible name is "Airflow setting" with the unit; the 32 lb/bu basis is in the visible label and the accessible name, not only a tooltip.
- At 360 px the nurse-crop card and bin page hold without horizontal scroll; axe is serious/critical clean with the bin dialog open.

## Player mental model and learnability

- **Prerequisites:** oats are a cool-season crop; test weight affects price; seed is bought in bushels.
- **Likely misconception:** "a nurse crop will also give me a grain harvest." The card must say plainly that termination yields no grain or straw.
- **First success:** harvesting a clean grain lot and a dry straw lot in the same pass.
- **Teaching order:** seed bushels -> companion choice -> boot and frost -> harvest moisture -> high-airflow storage -> feed versus milling price.
- **Safe practice:** Practice mode where the nurse crop can be terminated or harvested and both outcomes are shown.

## Usability risks

- **Seed is shown per acre but charged in bushels** - prevention: the seed tile shows both, with the 32 lb/bu basis; recovery: the ledger line itemises the bushels.
- **Low test weight is mistaken for low yield** - prevention: the ticket separates bushels from test weight; recovery: the grade explanation shows the price effect.
- **A nurse crop is expected to produce grain** - prevention: the termination preview says "no grain, no straw"; recovery: the history explains the companion outcome.
- **Mouldy grain looks sellable** - prevention: the bin page shows mould risk and the feed-grade gate; recovery: dry and re-test, or route to feed.
- **A disabled "Harvest companion" option gives no reason** - prevention: it stays visible with "terminated - nothing left to harvest"; recovery: the card explains the outcome in the history.
- **The mould-risk estimate is read as a settled grade** - prevention: the bin card labels it an estimate and shows the moisture it was derived from; recovery: the sale ticket shows the actual grade and discount.

## Emotional experience and pacing

- **Before:** low stakes - a small grain, a short season.
- **During:** a quiet rhythm of boot watch, harvest and straw.
- **After:** either a pleasant feed-grade surprise or the mild regret of a mouldy bin.
- **Peak and ending:** the peak is the first straw bale landing; the ending is the August bin check. Remove contempt for the "humble" crop.

## Juice and feedback moments

- **Seed bushels debit** (level 1): the seed tile drops by 2.5 bu/ac with a small counter; reduced motion: final number; sound: none.
- **Straw bale drops** (level 2): each bale lands with a soft thud and the straw lot grows; reduced motion: static count; sound: a dry thump, opt-in.
- **Mould warning** (level 2): an amber bin card with the airflow action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the nurse crop be its own field entity or a modifier on the oats field?
- How much test-weight detail does a student need to trust the price?
- Is the straw channel best taught alongside oats or in a separate byproduct lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Seed is shown and charged in bushels at the 32 lb/bu basis on plant and replant.
- [ ] A terminated nurse crop mints no grain or straw.
- [ ] Test weight and mould grade are visible before the sale.
- [ ] High-airflow storage shows its effect on grade over time.
- [ ] Grain and straw settle once each.
- [ ] Seed is bounded to available bushels, defaults to acres x 2.5 bu/ac and shows the 32 lb/bu basis beside the field.
- [ ] Companion choices are a picker; an ineligible companion is disabled with its reason in text.
- [ ] The harvest dialog ends in a receipt with grain and straw lines and does not vanish into a toast.
- [ ] The bin dialog shows airflow's effect on the mould-risk estimate before drying is confirmed.
- [ ] At 360 px the nurse-crop card and bin page do not overflow horizontally and axe is serious/critical clean.

## Core dependencies (out of scope)

- The 32 lb/bu basis, seed-bushel population and grain-handling profile are catalog truth.
- Stand, stress, shatter and mycotoxin models are engine calibration.
- Settlement and straw byproduct accounting are engine settlement; the UI reconciles the tickets.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
