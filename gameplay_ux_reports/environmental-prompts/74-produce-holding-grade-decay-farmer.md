# Produce holding and grade decay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk's lot passport already shows grade, storability, storage loss, holding temperature/RH and held days, and clamp protection is real engine state reached through `store_root_crop`/`configure_root_store`/`manage_storage`, but there is no clamp card, projected grade, decay strip, sell-or-hold comparison or season counterfactual.

## What the prompt asks for

- Read a lot: holding hours, clamp condition, current grade and projected grade before a sale.
- Trust the profile: the decay curve comes from the crop's catalog profile, never a caller label.
- Watch decay persist: holding loss writes to the lot on the Night cadence, so the morning number is the number acted on.
- Use the clamp: a cool, humid clamp reduces the loss multiplier, with condition and effect visible.
- Settle the lower grade: a decayed grade sells at the lower price through every outlet, with no escape channel.
- Compare sell-now versus hold-to-target with expected price and loss.
- Score the season: a fixed-seed clamp counterfactual shows whether holding paid.
- Accessibility: grade as word plus chip, units and tabular figures, a table equivalent for the decay line, reduced motion, plain-language "clamp", "holding loss" and "grade".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card: holding hours, clamp condition, current and projected grade | partial | partial | no | `storageLotPassport` shows grade, storability, loss, holding temp/RH, held days (`lot-quality.ts:354-452`); `StorageLotView` has no clamp condition or projection (`protocol.ts:838-858`, `STORAGE_LOT_KEYS` `observation.ts:292-312`) |
| Decay profile from the crop catalog | no | partial | no | `produceHoldingProfileForCrop` reads the catalog (`crop-quality.ts:714-722`); `manage_storage` can report a crop profile (`storage.ts:2340`), but no card shows the curve |
| Night holding loss persists to the lot | partial | partial | no | `advancePostharvestNight` runs at Night (`postharvest.ts:676`); produce loss is priced and written (`crop-quality.ts:1367-1412`); the passport shows `storageLossPct` with no overnight attribution |
| Clamp card: temperature, humidity, condition word, loss multiplier | no | partial | no | Multipliers are engine constants (`crop-quality.ts:266-273`, applied `1443-1446`); `store_root_crop` accepts `clampCondition`/`clampHoldDays` (`storage.ts:2793-2830`), `configure_root_store` corrects cellar conditions (`storage.ts:3195-3260`), `protect_clamp` charges 1200c (`storage.ts:273-334`) - none appears as a card or catalog action |
| Decay strip with sell-now and target points | no | no | no | No projection component exists in `components/game/` |
| Sell-now versus hold-to-target comparison | partial | partial | no | `StoreOrSellCard` compares futures carry, not grade decay (`market-desk.tsx:337-433`); no lot-level hold estimate |
| Lower grade settles at the lower price through every outlet | partial | partial | partial | Grade and discount are in the quote (`protocol.ts:647-677`); the sale wizard offers only `sell_spot|direct|product` channels (`grain-sale-wizard.tsx:11,35-39`); counterparty multiplier is a badge (`:151-167`) |
| Sale ticket repeats grade and the holding-loss line | partial | partial | partial | `SettlementTicket` marks "estimate - not a promise" (`game-flows.tsx:102-136`); `estimateSale` folds grade and standing into one "Grade / standing haircut" row (`sale-estimate.ts:19-37`) |
| Warnings: grade about to drop, clamp too warm, buyer rejects grade | partial | partial | no | `StorageHints` flags wet/hot/heating (`storage-desk.tsx:187-204`); risk table lists exceeded windows and sample grade (`:376-447`); no projected drop or clamp warning |
| Season recap clamp counterfactual | no | no | no | `SeasonRecap` has summary, money, score, decisions only (`season-recap.ts:17-39`); `DayRecapDialog` shows cash/messages, no lot lines (`feedback.ts:76-120`) |
| Accessibility: grade word + chip, units, decay table, reduced motion | partial | partial | no | Grade is text plus badge (`market-depth.tsx:118-131`); units appear in the passport; no decay line or table equivalent exists |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `clampCondition` never reaches the client: the engine persists it (`crop-quality.ts:2513-2526`) but `StorageLotView` (`protocol.ts:838-858`) and `STORAGE_LOT_KEYS` (`observation.ts:292-312`) omit it.
- No projected grade: `produceHoldingProfileForCrop` and `produceHoldingLoss` (`crop-quality.ts:714-799`) are engine-side with no projection surfaced.
- The clamp verbs are not in the Guided catalog (`action-catalog.ts` has no `store_root_crop`, `configure_root_store`, `hold_produce` or `protect_clamp`); they are reachable only through "All farm tools" (`tool-index-dialog.tsx:17-100`).
- The sale ticket cannot explain which part of the haircut is grade and which is buyer standing (`sale-estimate.ts:22-30`).
- A grade drop is unexplained in the morning: no journal or recap line ties held days and holding temperature to the new grade.
- Outlet comparison for one lot is absent: the wizard lists channels but not their differing net quotes together.
- No lot history series and no table equivalent for a decay line.

## Proposed UX

- **Lot card (Storage tab):** crop, quantity, grade chip, held hours, clamp condition word, projected grade with an "estimate" label and a confidence note; one primary verb (Sell) plus secondary Hold and Clamp.
- **Decay strip:** grade over the next days as a simple downward line with the sell-now point and the target point marked; a "Show table" toggle gives the same values row by row.
- **Clamp card:** temperature, humidity, condition word and the loss multiplier relative to a standard store ("1.8x loss" for warm). Adjusting or protecting shows cost and the multiplier before and after.
- **Holding weather line:** today's temperature and the week band with uncertainty, and how it feeds the clamp.
- **Sale ticket:** grade, quantity, price per unit, grade discount, standing multiplier and the holding-loss line, each on its own row.
- **Comparison panel:** sell now versus hold N days, with estimated price, grade-drop risk and the break-even days.
- **Empty state:** "No produce in store. Harvest fills the lots; the holding card opens with the first lot."
- Primary flow: Storage tab -> pick a produce lot -> read grade, held days and projection -> adjust/protect the clamp with a preview -> compare sell-now with hold -> sell -> read the ticket and the journal line.

## Data and server needs

- Add `clampCondition`, `holdingHours`, `projectedGrade`, `lossMultiplier` and `chillingPct` to `StorageLotView` (`protocol.ts:838-858`) and `STORAGE_LOT_KEYS` (`observation.ts:292-312`), sourced from persisted storage quality and `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`crop-quality.ts:266-273`).
- Publish the catalog decay profile and projected loss from `produceHoldingProfileForCrop`/`produceHoldingLoss` (`crop-quality.ts:714-799`) so the strip is engine-derived, not a UI guess.
- Promote `store_root_crop`, `configure_root_store`, `hold_produce` and `protect_clamp` into the Guided catalog with cost and multiplier preview (`storage.ts:273-334`, `storage.ts:2793-2830`, `storage.ts:3099-3140`, `storage.ts:3195-3260`).
- Add a lot history series (grade, held days, holding temperature, clamp condition) for the strip, the journal line and the counterfactual.
- Extend the sale preview details with separate grade-discount and standing rows; `SaleableLotView.gradeDiscountRate` and `buyerStandingMultiplier` already exist (`protocol.ts:657-658`).
- Pass the selected lot into the wizard so all channels show the same decayed grade; keep `redactSeeds` unchanged (`observation.ts:69-91`).

## Accessibility

- Grade is always a word plus a chip (`market-depth.tsx:118-131`), never colour alone.
- Hours, temperature, humidity, quantity and money carry units and tabular figures.
- The decay strip has a table equivalent with identical values and a caption.
- Reduced motion: the projection updates in place without redrawing the line.
- Tooltips define "clamp", "holding loss" and "grade"; glossary entries for holding window already exist (`glossary.ts:394-405`).

## Player mental model and learnability

- **Prerequisites:** produce spoils; cold and humid slows it; a lower grade sells for less.
- **Likely misconception:** "Holding always earns a better price" - time can cost more grade than the price gain, so the comparison must show both columns.
- **First success:** protecting a premium grade with a good clamp and seeing the projected grade hold.
- **Teaching order:** grade -> held hours -> projection -> clamp -> sale -> counterfactual, each introduced on the lot card.
- **Safe practice:** practice mode with a forgiving crop and a short hold; clamp changes are reversible before the next Night.

## Usability risks

- **The projection is read as certain** - prevention: an "estimate" label, a confidence note and the inputs; recovery: the ticket reconciles the settled grade.
- **A grade drop looks like a bug** - prevention: the decay strip and a journal line naming held days and clamp temperature; recovery: the lot history.
- **The clamp is set and forgotten** - prevention: a condition word and a warning when it drifts out of band; recovery: the adjust action stays on the card.
- **Trust risk: the sale price does not match the grade shown** - prevention: the ticket repeats the grade and itemizes the discount; recovery: the outlet comparison shows the same grade everywhere.

## Emotional experience and pacing

- **Before:** the satisfaction of a full store and a visible harvest.
- **During:** gentle tension as the holding clock runs and the grade slips; the clamp is the player's hand on the dial.
- **After:** either a proud premium sale or a resigned one, both legible.
- **Peak and ending:** the peak is the sell-or-hold decision; the ending is the season's storage recap. Remove the feeling that holding is free.

## Juice and feedback moments

- **Grade holds overnight** (level 2): the lot chip stays bright with a "held" mark; reduced motion: a static mark; sound: none.
- **Clamp set cooler** (level 2): the condition word settles and the multiplier drops; reduced motion: final value; sound: a soft cooler hum, opt-in.
- **Premium lot sells** (level 3): the ticket posts with the premium line and the cash lands; reduced motion: the final ticket; sound: a warm register tone, opt-in.

## Open questions

- Should the player see the exact decay curve or only the next few days?
- Is the clamp one store or per lot - and does the player ever own more than one?
- How much price uncertainty should the comparison show before it stops being trustworthy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot card shows holding hours, clamp condition, current grade and projected grade.
- [ ] The decay profile comes from the crop catalog, not a caller label.
- [ ] Holding loss persists to the lot on the Night cadence.
- [ ] A cool, humid clamp visibly reduces the loss multiplier.
- [ ] The decayed grade settles at the lower price through every outlet.
- [ ] The recap shows a clamp counterfactual.
- [ ] The comparison labels the hold projection as an estimate and shows grade-drop risk.
- [ ] A clamp drifting above its band warns before the next Night tick.
- [ ] The decay strip has a table equivalent with the same values.

## Core dependencies (out of scope)

- Decay profiles, holding loss and clamp multipliers are engine quality models (`crop-quality.ts`); the UI displays them.
- Night cadence and settlement are engine scheduling and market rules.
- Weather-driven holding temperature is engine weather; the UI displays it.
- The fixed-seed clamp counterfactual needs a runner lens; the UI can only report one that ran.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `clampCondition` never reaches the client: the engine persists it (`crop-quality.ts:2513-2526`) but `StorageLotView` (`protocol.ts:838-858`) and `STORAGE_LOT_KEYS` (`observation.ts:292-312`) omit it.
  - No projected grade: `produceHoldingProfileForCrop` and `produceHoldingLoss` (`crop-quality.ts:714-799`) are engine-side with no projection surfaced.
  - The clamp verbs are not in the Guided catalog (`action-catalog.ts` has no `store_root_crop`, `configure_root_store`, `hold_produce` or `protect_clamp`); they are reachable only through "All farm tools" (`tool-index-dialog.tsx:17-100`).
  - The sale ticket cannot explain which part of the haircut is grade and which is buyer standing (`sale-estimate.ts:22-30`).
  - A grade drop is unexplained in the morning: no journal or recap line ties held days and holding temperature to the new grade.
  - Outlet comparison for one lot is absent: the wizard lists channels but not their differing net quotes together.
  - No lot history series and no table equivalent for a decay line.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
