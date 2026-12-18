# Oats - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/05-oats.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the crop card still shows the 2.5 bu/ac seed rate in bushels, the companion ribbon names a standing nurse crop, the harvest card labels its moisture estimate, and the sale inspection now draws test weight against the catalog's 32 lb/bu typical instead of a fixed 60. But the 32 lb/bu basis still never appears beside the seed, the nurse-crop termination outcome is not stated, no airflow control or mould-risk-at-airflow readout exists, the feed-versus-milling outlet is not shown for grain, the oats harvest window and shatter risk are unread, and straw remains invisible.

## Since the last report

- **Remains - the 32 lb/bu basis beside the seed**: the basis now reaches the client (`observation.ts:5936-5938` into `cropHandlingProfile`, `crop-plan.ts:729-731,760`), but only the produce card calls that profile (`crop-desk.tsx:298-299`) and the oats crop card still prints just "Seed rate 2.5 bu/ac" (`crop-desk.tsx:398-449`). The data moved one step closer; the screen did not.
- **Remains - seed-bushel preview**: `seed_units` is still a bare whole-number field with `min 0` and no stock bound, no `acres x 2.5 bu/ac` default and no debited-bushel or cost line (`action-fields.ts:540-557`). The only bushel math is "Seed needed for {acres} ac: rate x acres" in the varieties table (`crop-desk.tsx:1106-1114`), outside the plant dialog and without the lb/bu basis.
- **Remains - nurse-crop outcome**: `CompanionRibbon` still shows only the companion id and the N-credit timing (`field-desk.tsx:461-493`); it never says termination yields no grain or straw and shows no light or water cost. Oats itself declares `interseed_allowed: false` (`oats.json:32`) and the ribbon does not surface that availability reason.
- **Remains - high-airflow card**: `manage_storage` no longer offers an airflow setting at all (`action-fields.ts:751-763`); the passport keeps ventilation on/off (`lot-quality.ts:487-489`) and nothing estimates mould risk as a function of airflow over time. A small gain: target moisture is now bounded 8-25 with a default (`action-fields.ts:755-762`), but the default is 15%, above oats' 12-13% safe-storage band (`grain-handling.json:86`).
- **Remains - feed versus milling outlet**: `marketOutlets` is still rendered only inside the produce card, which returns null for a grain handling class (`crop-desk.tsx:299,307-313,350-356`), so an oats grower still cannot see where the lot can go or why an outlet is refused.
- **Remains - harvest window and shatter risk**: the oats window Jul 5-25 (`oats.json:45-58`) is still unread for grain, and the shatter limiter computed into the explain block (`observe-views.ts:3109,3165-3167`) is still read by nothing under `src/_astro/src`; `harvestReadiness` remains moisture/stage/GDD only (`crop-plan.ts:780-936`).
- **Remains - straw chain**: `strawFate` is still published on the field block (`observe-views.ts:3434`) with no dashboard reader, and no history groups a straw lot with its grain lot. Oats carries the `straw_yielding` flag (`oats.json:72`).
- **Partly fixed - test weight before sale**: the sale inspection gauge now uses the catalog typical as its display scale, so oats at 32 lb/bu reads as normal rather than a permanent alarm (`lot-quality.ts:300-315`, `market-depth.tsx:376-409`). But it is still sale-lot-only: `qualitySplit.testWeight` (`observe-views.ts:3318-3322`) is not read by `harvestReadiness` (`crop-plan.ts:809-813`).
- **Remains - grain and straw settle once each**: the prior run's unexpected pass suggests the assertion can pass, but the player-facing surface is unchanged - there is no place where a grain lot and its straw lot are shown settling once each, because straw has no panel.
- **Partly fixed - in-dialog receipt**: every action now ends in a receipt stage with a settlement ticket, a seal and "Do another" (`action-dialog.tsx:1043-1134`, ticket at 1136-1190), instead of dropping to a toast. It is a generic tool receipt: no grain and straw lines, no test weight, no drying charge.
- **Remains - bin dialog at 360 px and axe**: there is no bin dialog on the Crops desk, so its reflow and axe state still cannot be checked.
- **Newly found - two moisture truths for one oats lot**: the passport warns only above a flat 15% (`lot-quality.ts:431-443`), while the crop-aware guidance knows oats is 13% (`lot-quality.ts:784-794,796-841`) and is only rendered on the storage desk (`storage-desk.tsx:268`). The Crops desk bin strip shows no band at all (`crop-plan.ts:985-1010`).
- **Newly found - the 4.4 °C base is projected but unread**: `baseTempC` is on every stand (`observe-views.ts:3352`) and the GDD chip is a percent only (`crop-plan.ts:113-121`), so the oats base temperature (`oats.json:4-6`) never appears in the player's words.
- **Newly found - the yield ceiling is tool-only**: `yieldCeiling` is published by `get_field_status` (`observability.ts:1081`) but is absent from the field observation and from the dashboard, so the 90 bu/ac oats ceiling (`oats.json:59-62`) is never labelled.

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
| Field header: stage, GDD to 1,100 on the 4.4 °C base, stand, moisture, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:73-174`; risk strip `crop-plan.ts:203-433`; GDD only as a percent `crop-plan.ts:113-121`; base temp projected `observe-views.ts:3352` and unread; N planner `crop-desk.tsx:1252-1381` |
| Seed tile: 2.5 bu/ac with the 32 lb/bu basis beside it | partial | partial | no | Crop card `crop-desk.tsx:398-449`; bushel math in the varieties table `crop-desk.tsx:1106-1114`; basis in `grain-handling.json:89` and `crop-plan.ts:729-731`, unrendered |
| Nurse-crop card: companion, its light and water cost, termination outcome | partial | partial | no | Companion ribbon `field-desk.tsx:461-493`; no light/water cost, no "no grain, no straw" copy; `interseed_allowed: false` `oats.json:32` |
| Harvest card: moisture, shatter, Jul 5-25 window, straw estimate | partial | partial | no | `harvestReadiness` moisture/stage/GDD `crop-plan.ts:780-936`; window `oats.json:45-58` unread; shatter limiter `observe-views.ts:3165-3167` unread |
| Bin page: moisture, mould risk, airflow setting, days held | partial | partial | no | Bin strip `crop-plan.ts:985-1010`; passport `lot-quality.ts:378-552`; crop-aware storage guidance only on the storage desk `lot-quality.ts:784-841`, `storage-desk.tsx:268`; no airflow control `action-fields.ts:751-763` |
| Sale gate: 400¢/bu, test weight, mould grade, feed vs milling outlet | partial | yes | yes | Gate `sale-estimate.ts:189-300`; test-weight gauge `lot-quality.ts:300-315`; sample-grade row `sale-estimate.ts:279-287`; outlets not listed for grain `crop-desk.tsx:299` |
| Grain and straw lots settle once each | partial | yes | yes | Generic receipt `action-dialog.tsx:1043-1134`; forage sale `action-fields.ts:937-942`; `strawFate` published `observe-views.ts:3434` and unread |
| Warnings name the cause and the next action | partial | partial | partial | Alert-derived loss lines `crop-plan.ts:950-974`; mould and wet-holding copy `language.ts:308-326`; journal delta is cash only `feedback.ts:13-21` |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:146-194`; receipt basis `game-ui.tsx:352-463`; no crop-specific settled stamp |
| History: every lot including straw on one chain | partial | no | no | Rotation timeline seasons only `crop-desk.tsx:1922-2035`; harvest lots per field `crop-desk.tsx:1383-1547` |

## Gaps

- The 32 lb/bu basis is never shown beside the seed: the crop card prints the catalog unit (`crop-desk.tsx:398-449`) while the handling profile's test weight (`grain-handling.json:89`) reaches the client (`observation.ts:5936-5938`) and is only consumed by the produce card (`crop-desk.tsx:298`), so "2.5 bu of seed" and "32 lb/bu grain" never meet on screen.
- No seed-bushel preview: `seed_units` is `min 0, step 1` with no stock ceiling, default or cost (`action-fields.ts:541`).
- The nurse-crop card states the N-credit timing (`field-desk.tsx:490`) but not that termination yields no grain or straw, shows no light or water cost, and does not explain the catalog's interseeding refusal (`oats.json:32`).
- No high-airflow card: ventilation is on/off in the passport (`lot-quality.ts:487-489`), the storage form has no airflow field (`action-fields.ts:751-763`), and the mould-risk estimate is never a function of airflow.
- The feed-versus-milling outlet split is absent for grain: `marketOutlets` is projected for every crop (`observation.ts:5897`) but rendered only for produce (`crop-desk.tsx:299,307-313`).
- The harvest window and shatter risk are not on the field page: the Jul 5-25 window is catalog truth (`oats.json:45-58`) and the shatter limiter (`observe-views.ts:3109`) is unread.
- No straw chain: `strawFate` (`observe-views.ts:3434`) and the straw-yielding flag (`oats.json:72`) have no panel, and no history groups straw with its grain.
- Test weight stays sale-lot-only: `qualitySplit.testWeight` (`observe-views.ts:3320`) is published per field but `harvestReadiness` reads only `qualitySplit.moisturePct` (`crop-plan.ts:809-813`).
- The bin/passport/safe-band surfaces disagree: flat 15% (`lot-quality.ts:434`), crop-aware 13% for oats (`lot-quality.ts:789`), and a 15% drying default (`action-fields.ts:761`).
- The yield ceiling is published only by a tool (`observability.ts:1081`), so the 90 bu/ac oats ceiling is never a label.

## Proposed UX

- **Entry:** Crops desk -> Oats group -> field card -> active-field panel.
- **Seed tile:** "Seed 2.5 bu/ac · 32 lb/bu basis · 100 ac = 250 bu" with the stock left and the cost, so the bushel math is visible before the plant dialog.
- **Nurse-crop card:** companion name and badge, the light/water cost in one line, and two explicit endings - "terminate: N credit, no grain, no straw" and "harvest companion: grain only if the companion is a grain crop". When the catalog does not allow interseeding, the card says so with the reason instead of hiding the option.
- **Bin page:** per lot - moisture against oats' 12-13% safe band, mould-risk estimate with the moisture it came from, airflow as a stepped control with the risk updating, days held, and an Aerate action. The estimate is labelled; the settled grade stays on the sale ticket.
- **Harvest card:** moisture gauge, Jul 5-25 window with days left, shatter chip, and the straw estimate as a separate line.
- **Sale gate:** a "feed vs milling" row above the price, with the test-weight threshold in words and which outlet is disabled and why.
- **Primary flow:** plant with the bushel preview -> companion card shows both endings -> boot/frost chip -> harvest receipt keeps grain and straw lines -> bin card raises airflow -> sale gate splits feed and milling -> two settlements.
- **Empty state:** "No oats yet. Plant a cool-season small grain from the Crops desk."

## Data and server needs

- Publish the seed basis (`test_weight_lb_per_bu`) beside the seed rate in the crop slice, or render it from the handling profile already projected (`observation.ts:5936-5938`).
- Add a seed-bushels preview (acres x rate, stock after, cost) to the plant action preview.
- Project the companion's light/water cost and the termination outcome, and the interseeding availability reason, into the field or action view (`observe-views.ts:3440` publishes only the companion id).
- Expose the mould-risk estimate as a function of airflow and moisture in the storage projection so the bin dialog can show it before commit.
- List `marketOutlets` for grain crops, not only produce (`observation.ts:5897` vs `crop-desk.tsx:299`).
- Carry the harvest window, shatter limiter and straw estimate into the field harvest projection (`observe-views.ts:3109,3165-3167`).
- Tie the straw lot to its grain harvest id in the storage/records projection (`observe-views.ts:3434`).
- Project `yieldCeiling` and the labelled base temperature onto the field block (`observability.ts:1081`, `observe-views.ts:3352`).

## Accessibility

- Keyboard path: Crops desk -> oats field -> action -> confirm.
- Test weight, mould grade and companion status are icon plus text, never colour alone.
- Numbers in bu/ac, bu of seed, lb/bu, %, ¢/bu and dollars, tabular; seed and yield always name their basis.
- Reduced motion freezes the boot-to-head animation; sound is opt-in.
- The airflow stepper is 44 px and its accessible name is "Airflow setting" with the unit; the 32 lb/bu basis is in the visible label and the accessible name, not only a tooltip.
- At 360 px the nurse-crop card and bin page hold without horizontal scroll; axe is serious/critical clean with the bin dialog open. Not re-tested this pass: no bin dialog exists yet.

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
- **Mouldy grain looks sellable** - prevention: the bin page shows mould risk against the crop band and the feed-grade gate; recovery: dry and re-test, or route to feed.
- **A disabled "Harvest companion" option gives no reason** - prevention: it stays visible with "terminated - nothing left to harvest"; recovery: the card explains the companion outcome in the history.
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
