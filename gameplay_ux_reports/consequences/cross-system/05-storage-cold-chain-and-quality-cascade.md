# Storage, cold chain and quality cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk gives each lot a passport, structure capacity gauges and heating/wet/hold flags, the Processing desk now renders a real Packhouse card with graded lots, dated shelf life and grade ladders, and the market path quotes the lot with an itemized estimate and a shared sale gate. But the clock is a number without a horizon, and there is no dryer queue, cooler-room panel, shelf-life meter with a discount ladder, outlet matrix, drying receipt or year memory for a lot.

## Since the last report

- **Remains** - `StorageLotView` still has no `holdReason`, `holdUntilDay`, `sourceHerdId`, `storedDay`, safe moisture/temperature band, general shelf-life days, discount ladder or per-lot enabling tool (`src/_elysia/app/src/protocol.ts:1550-1592`). "Hold" is still read from ad-hoc record fields or guessed from the grade string (`src/_astro/src/components/game/storage-desk.tsx:264-265,315-318`).
- **Remains** - the wet clock is still a per-lot cell in the risk table (`src/_astro/src/components/game/storage-desk.tsx:811-882`) with no card showing it persisting across a day, and no statement that a second drying run cannot restore lost grade.
- **Remains** - no outlet matrix and no unit-filtered outlet picker: the grain wizard shows one family's gate (`src/_astro/src/components/game/grain-sale-wizard.tsx:165-169`) and `BuyerBoard` compares counterparties for one lot (`src/_astro/src/components/game/market-depth.tsx:523+`).
- **Remains** - no duplicate-drying message and no drying receipt: the action dialog has a generic receipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`) but no moisture before -> after or residual-loss line.
- **Remains** - no lot-level year-boundary memory: `desks.carryover` is still `unknown` (`src/_elysia/app/src/protocol.ts:2813`) and is flattened generically (`src/_astro/src/game/carryover-plan.ts:168-187`).
- **Remains** - storage, room and outlet fields are not pickers over the farm's own entities; quick actions prefill only when a property key matches the record kind (`src/_astro/src/components/game/storage-desk.tsx:54-63,601-610`).
- **Remains** - no lot card pairs current moisture with a bounded target: `dry-grain` still opens a generic form (`src/_astro/src/game/action-catalog.ts:833-840`) and the moisture judgement is still a UI-side flat 15% grain band (`src/_astro/src/game/lot-quality.ts:431-440,786-793`).
- **Remains** - no dry or cool dialog previews cost, time, expected grade and residual loss; the action dialog shows a dry-run digest only (`src/_astro/src/components/game/action-dialog.tsx:506-544`).
- **Partly fixed** - capacity is still structure-level in the projection (`StorageStructureView` has no lot ids, `src/_elysia/app/src/protocol.ts:1531-1548`), but the structure detail now lists the lots inside it by matching `lot.storageStructureId` (`src/_astro/src/components/game/storage-desk.tsx:517-545,626-634`). Intake still cannot be blocked or re-routed.
- **Partly fixed** - `desks.postharvest` is now typed (`PostharvestDeskView`, `src/_elysia/app/src/protocol.ts:3108-3114`) and the Processing desk renders a Packhouse card with line capacity, graded lots, shelf life and grade ladders (`src/_astro/src/components/game/processing-desk.tsx:470-689`). There is still no dryer queue or drying receipt.
- **Remains** - no cooler-room panel and no lot-to-room picker; the cooler is still a single dairy tank gauge (`src/_astro/src/components/game/dairy-desk.tsx:155-171`).
- **Remains** - `SaleableLots` still has no hold or shelf-life column (`src/_astro/src/components/game/market-depth.tsx:212-238`); only grade, quote, haircut, moisture and a wet chip.
- **Remains** - the risk table still caps at 20 rows and the passport list at `max-h-64` with no filter (`src/_astro/src/components/game/storage-desk.tsx:178,845`).
- **Remains** - the structure drawer's only verbs are still prep, protect and repair (`src/_astro/src/components/game/storage-desk.tsx:445-449,497-515`).
- **Remains** - the sale wizard's estimate and the elevator ticket are still different line sets (`src/_astro/src/game/sale-estimate.ts:45-120` vs `src/_astro/src/game/settlement-preview.ts:37-49,88-118`).
- **Newly found** - raw enabling tool ids still reach the player in the Storage desk: the alert row prints `Next step: {alert.enablingTool}` and the raw `alert.code` (`src/_astro/src/components/game/storage-desk.tsx:788-794`), and the structure detail has an "Enabling tool" row (`:443`).
- **Newly found** - the structure button's accessible name is `Inspect structure {id}` while its visible text is the id, name, status badge and free capacity (`src/_astro/src/components/game/storage-desk.tsx:673-698`) - the label-content-name-mismatch pattern the last axe run reported.
- **Newly found** - risky lot rows in the risk table are plain table rows with no action (`src/_astro/src/components/game/storage-desk.tsx:846-878`), and lot rows inside a structure are plain list items (`:526-541`), so neither can open the lot they warn about.

## What the prompt asks for

- One lot truth: product, unit, quantity, grade, moisture, temperature, hold, source and age on one card.
- The clock visible as it grows: wet holding hours, shelf life and temperature drift shown before the loss, not after.
- Honest grade: the card's grade and expected discount match what the buyer will apply.
- Real capacity: a full bin, cooler or tank blocks intake with a reason and a number instead of spoiling the overflow.
- Every outlet agrees: spot, elevator, direct, specialty, processing, feed and donation consume the same grade, hold and unit.
- Priced recovery: drying, aeration, cooling, cleaning and processing show cost, time and expected gain.
- Once-only: a repeated drying or settlement neither double-charges nor double-heals.
- Year memory: grade, hold and residue follow a lot split across the boundary.
- Screens: lot card, bin gauge with safe band, dryer queue, cooler panel, shelf-life meter, outlet matrix, drying receipt, honey and fish cards, a teaching empty state.
- Feedback: pre-commit cost, time and expected grade; post-commit settled grade and journal line; never hide a regrade, mycotoxin risk, hold, capacity block or applied discount; unit-aware warnings; duplicate and unavailable-number honesty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One lot truth (product, qty, grade, moisture, temp, hold, source, age) | partial | partial | no | `LotPassportPanel` renders `storageLotPassport` rows (`src/_astro/src/components/game/storage-desk.tsx:167-226,200-213`; `src/_astro/src/game/lot-quality.ts:378-530`); `StorageLotView` has `fieldId`/`zoneId`/`cutNumber` but no herd source, stored day or hold reason (`src/_elysia/app/src/protocol.ts:1550-1592`) |
| Wet clock and shelf life as they grow | partial | partial | no | Wet hours/limit flag (`src/_astro/src/components/game/storage-desk.tsx:307-311`), risk table (`:811-882`), wet chip (`src/_astro/src/components/game/market-depth.tsx:175-177`); vase life only for flowers (`src/_astro/src/game/lot-quality.ts:511-523`); graded-lot shelf life in the Packhouse (`src/_astro/src/components/game/processing-desk.tsx:547-683`); no discount ladder, no temperature drift |
| Grade honest against the buyer | partial | partial | no | Grade and haircut column (`src/_astro/src/components/game/market-depth.tsx:167-190`), inspection panel with the grade discount (`:376-409`), itemized sale estimate (`src/_astro/src/game/sale-estimate.ts:36-120`); no elevator-side ladder to compare |
| Capacity blocks intake | partial | no | no | Used/capacity/free plus gauge (`src/_astro/src/components/game/storage-desk.tsx:402-416,489-493,700-704`); intake is never refused or mapped lot-to-bin |
| Every outlet agrees | partial | partial | no | One sale family at a time with a shared `SaleGateBanner` (`src/_astro/src/components/game/grain-sale-wizard.tsx:165-169`; `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`); no outlet matrix |
| Recovery priced (dry, aerate, cool) | partial | partial | no | `dry-grain` exists (`src/_astro/src/game/action-catalog.ts:833-840`) and opens a generic form; the action dialog previews a dry run (`src/_astro/src/components/game/action-dialog.tsx:506-544`) with no cost/time/expected-grade block |
| Once-only drying | partial | partial | no | Generic receipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`); no duplicate-drying message anywhere |
| Year memory for a lot | no | no | no | `desks.carryover` is `unknown` (`src/_elysia/app/src/protocol.ts:2813`), flattened generically (`src/_astro/src/components/game/finance-desk.tsx:1467-1572`) |
| Cooler / milk cold chain | partial | no | no | Bulk-tank gauge with teaching bands (`src/_astro/src/components/game/dairy-desk.tsx:155-171`; `src/_astro/src/game/dairy-plan.ts:23-91`); no cooler rooms or capacity |
| Honey and fish cards | partial | partial | no | Hive facts include stored grade, storage loss, temp and humidity (`src/_astro/src/components/game/apiary-desk.tsx:98-197`); no hold/bottling row; fish ponds have a real card (`src/_astro/src/components/game/animals-desk.tsx:1488-1640`, mounted `:3342-3343`); no fish lot in Storage |
| Drying receipt / regrade journal | no | partial | no | Generic action receipt only (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`); journal groups by day (`src/_astro/src/components/game/journal-panel.tsx:187`) with no moisture before -> after |
| Teaching empty state | partial | no | no | "No grain lots are in storage." (`src/_astro/src/components/game/storage-desk.tsx:174`) while the panel lists seven product classes (`:228-236`, `src/_astro/src/game/lot-quality.ts:554-561`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The lot passport's empty state says "No grain lots are in storage." (`src/_astro/src/components/game/storage-desk.tsx:174`) although `StorageClass` covers grain, forage, root, flower, produce, livestock product and other (`src/_astro/src/game/lot-quality.ts:554-561`); it teaches grain-only.
- `StorageLotView` publishes `mycotoxinRiskIndex` and `storageLossPct` (`src/_elysia/app/src/protocol.ts:1562,1571`) but the risk table only lists a lot when it also has wet hours, a heating risk, a sample grade or an exceeded window (`src/_astro/src/components/game/storage-desk.tsx:811-816,837-844`); a high-mycotoxin lot with no wet clock is invisible at the desk level.
- "Hold" is not a projection field: the desk prints it only when a record's ad-hoc `fields` carry `hold`/`onHold`/`held`/`holdReason` (`src/_astro/src/components/game/storage-desk.tsx:264-265`), those fields are capped at 14 per record (`src/_elysia/app/src/sessions/records.ts:167,216-232`), and a hold is otherwise guessed by a regex on the grade string (`storage-desk.tsx:315-318`).
- The moisture judgement is UI-side: a flat 15% grain band (`src/_astro/src/game/lot-quality.ts:431-440`, per-crop helper at `:786-793` still returns 15 for corn and beans) and hardcoded produce bands (`:582-598`), never the engine's per-lot safe band; the same lot can be amber on the card and fine in `storageGuidance` (`src/_astro/src/components/game/storage-desk.tsx:268-277`; `lot-quality.ts:1046`).
- Capacity is structure-level only. `StorageStructureView` has no lot ids (`src/_elysia/app/src/protocol.ts:1531-1548`); the desk can now list lots inside a structure but cannot block intake or offer another bin (`src/_astro/src/components/game/storage-desk.tsx:517-545`).
- No dryer queue and no drying receipt: dryer records are just storage records (`src/_astro/src/components/game/storage-desk.tsx:20-23`) and the typed postharvest slice is packhouse lines plus graded lots (`src/_elysia/app/src/protocol.ts:3108-3114`), not dryer jobs.
- No cooler-room panel and no lot-to-room picker; the cooler is a single dairy tank gauge (`src/_astro/src/components/game/dairy-desk.tsx:155-171`).
- No outlet matrix: `BuyerBoard` compares counterparties for one lot (`src/_astro/src/components/game/market-depth.tsx:523+`), but spot/elevator/specialty/processing/feed/donation are never shown together for the same lot.
- `SaleableLots` has no hold column and no shelf-life column (`src/_astro/src/components/game/market-depth.tsx:244-380`); only grade, haircut, moisture and a wet chip.
- The risk table caps at 20 rows and the passport list at `max-h-64` with no filter (`src/_astro/src/components/game/storage-desk.tsx:178,845`); a multi-product farm loses lots below the fold.
- The structure drawer's only verbs are prep, protect and repair (`src/_astro/src/components/game/storage-desk.tsx:445-449`); there is no "move lot", "dry lot" or "sell lot" on the same card as the capacity.
- The sale wizard's estimate and the elevator ticket are different line sets (`src/_astro/src/game/sale-estimate.ts:45-120` vs `src/_astro/src/game/settlement-preview.ts:37-49`), so the player cannot compare line for line.

## Proposed UX

- **Storage desk header:** replace the four count badges (`src/_astro/src/components/game/storage-desk.tsx:637-642`) with three live chips - Capacity (structures at or over 90%, with unit), Clock (lots inside their last safe band), Value at risk (labelled estimate) - and one "All lots" count.
- **Lot list:** grouped by product class with a class filter and a risk filter; default sort is Clock (wet hours / days held over window / vase life left), so the lot that needs a decision is first. Each row keeps product, qty+unit, grade chip and one clock word.
- **Lot drawer:** header chips (lot id, product, unit, grade, structure, source field or herd, age). Body in two labelled columns - Condition (moisture against the engine band, temperature against the class band, RH, storability, storage loss, mycotoxin risk as a labelled estimate) and Clock (wet h `x / limit`, held `d / window`, shelf life days left). The footer is the outlet row: every outlet with its unit gate and net, refused ones dimmed with the reason on their face.
- **Bin gauge:** one horizontal band with safe, caution and over zones from the engine limit; the reading is printed as a number with its unit; spoilage is a separate labelled estimate, never an unlabelled second bar. When the engine publishes no band, the gauge says "display scale" instead of implying one.
- **Dryer queue:** a table of waiting lots with energy price, estimated hours, moisture before -> after, expected grade after and "still reach premium? yes/no". A running dryer shows its queue position and finish day. The dry dialog freezes the target moisture to the product's safe band by default and shows the cost, hours, expected grade and the discount if sold now instead.
- **Dryer receipt:** stays in the action dialog after settlement: energy, labour, moisture before -> after, grade that actually settled, residual loss and "The remaining loss is heat damage, not moisture." Buttons "Do another lot" and "Done".
- **Cooler panel:** one row per room with capacity used, temperature and the lots at risk sorted by hours over band; a full room shows the blocking number and a "move or process" action.
- **Shelf-life meter:** for flowers and graded produce, days left with the discount at each step ("sell by day 214: -4%; day 220: -11%"), labelled as the engine's ladder when one is published and as an estimate otherwise. The Packhouse ladder (`src/_astro/src/components/game/processing-desk.tsx:588-620`) is the first real instance.
- **Outlet matrix:** one lot, rows for spot, elevator, direct, specialty, processing, feed and donation, columns for unit gate, grade, hold, net. A refused row is dimmed with the code in plain words and the enabling action; no row ever looks better because it checked less.
- **Milk, honey and fish:** the dairy card keeps its tank gauge and adds "cooler room, capacity, dump threshold"; honey shows grade, moisture, hold-until and bottling state; fish shows pond, size class, mortality and cold-chain state from the pond card.
- **Primary flow:** open Storage -> the Clock chip ranks a wet bin first -> open the lot -> read Condition and Clock together -> press Dry (or Cool/Sell) -> the dialog shows target moisture pre-filled to the safe band, cost, hours, expected grade and the sell-now discount -> confirm -> the receipt settles before/after -> the journal line carries the lot id -> the lot returns to the list with its new rank.
- **Empty states:** "No stored lots yet. Harvest, milk or bottle something and it appears here with its condition." and, when filtered, "No lots match this filter; clear it to see all N."

## Data and server needs

- Extend `StorageLotView` (`src/_elysia/app/src/protocol.ts:1550-1592`) with `holdReason`, `holdUntilDay`, `sourceHerdId`, `storedDay`, `safeMoistureBand`, `safeTempBand`, `shelfLifeDaysRemaining` (generalise the flower vase life), `discountLadder`, and a per-lot `enablingTool`.
- Add `lotIds` (or a lot index) to `StorageStructureView` (`src/_elysia/app/src/protocol.ts:1531-1548`) so capacity, intake blocks and structure actions can name lots.
- Type the dryer side of postharvest: queue rows, running job, energy price, expected grade, receipts; today `PostharvestDeskView` is lines plus graded lots (`src/_elysia/app/src/protocol.ts:3108-3114`).
- Add typed cooler rooms (id, temperature, capacity, used) to the storage or dairy slice, and type `desks.apiary` (`src/_elysia/app/src/protocol.ts:2742`) enough to show honey grade, moisture, hold and bottling state.
- Add a per-outlet gate block (outlet, code, plain reason, enabling tool) to the sales projection so the matrix is engine truth, not UI inference.
- Project a lot's year-boundary memory (grade, hold, residue, source year) into the typed carryover view rather than the `unknown` record (`src/_elysia/app/src/protocol.ts:2813`).
- Keep `redactSeeds` in force (`observation.ts`): holds, grades and gate codes must survive redaction.

## Accessibility

- Keyboard path: Office -> Storage -> lot list (order is stable) -> Enter opens the drawer -> action buttons -> confirm; Escape returns focus to the lot row (`src/_astro/src/components/game/storage-desk.tsx:184-198` is already a button per lot).
- Wet, held, over-window and blocked states are icon plus text plus number, never colour alone; the gauge bands are also words ("safe", "caution", "over").
- Units are always shown (bu, kg, L, %, °C, h, days) with tabular figures; every gauge prints its number beside the bar (`MetricGauge` in `src/_astro/src/components/common/game-ui.tsx:136-186`).
- Reduced motion: gauges render as numbers, a temperature change does not flicker, and the dryer countdown appears at its final value (`src/_astro/src/styles/global.css:216-221` covers the seeded animations).
- Plain words for dockage, mycotoxin, shelf life and hold with first-use tooltips from the glossary (`src/_astro/src/game/glossary.ts:132-166,575-582`): present for dockage/mycotoxin/wet holding; no hold entry is verified this pass.
- At 360 px the lot card stacks its gauges as labelled rows and the outlet matrix becomes one outlet per row with no horizontal scroll; dry, cool and sell should be at least 44 px targets, but shared buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-30`).
- Axe was not re-run this pass (static reading only). The last Playwright pass reported `color-contrast` and `label-content-name-mismatch` with the lot drawer open; the name mismatch is visible in code at `src/_astro/src/components/game/storage-desk.tsx:673-698`, contrast is unchecked.

## Player mental model and learnability

- **Prerequisites:** harvested products keep changing after harvest, and buyers pay by condition, not by quantity.
- **Likely misconception:** "I can dry it later and get the same price." The card must show wet hours and heat damage together so drying is visibly partial (`src/_astro/src/components/game/storage-desk.tsx:297-321` shows heating and wet separately, but never the irreversible part).
- **First success:** saving one bin from a regrade by drying at the right moment and seeing the receipt grade hold.
- **Teaching order:** one bin -> wet clock -> drying -> milk tank -> cooler -> shelf life -> holds -> unit-aware outlets -> year carryover.
- **Safe practice:** practice mode with a small wet lot, a visible grade ladder and a capped drying cost.

## Usability risks

- **A wet lot is believed dry** - prevention: measured moisture, wet hours and the safe band sit together on the card; recovery: the dryer receipt shows before -> after and the remaining heat-damage line. Only the first half exists.
- **Drying cost surprises, or a second run double-heals** - prevention: the queue previews energy, hours and expected grade, and the dialog states what a second run cannot restore; recovery: the receipt reconciles the estimate line by line against the frozen preview. Neither exists.
- **A cooler or bin is filled past capacity** - prevention: intake blocks with the capacity number and the unit; recovery: the overflow lots stay selected with "move or process" and another room or bin is offered. The capacity number exists (`src/_astro/src/components/game/storage-desk.tsx:402-416`), the block does not.
- **Trust risk: the lot card grade differs from the elevator ticket** - prevention: both read the same grade ladder and the card names its quote source; recovery: the ticket links to the lot record and any difference is shown as a delta with its record id. The two line sets still differ (`src/_astro/src/game/sale-estimate.ts:45-120` vs `src/_astro/src/game/settlement-preview.ts:37-49`).
- **The shelf-life meter is read as a guarantee** - prevention: days left are a band with the discount at each step, labelled estimate; recovery: the buyer ticket shows the settled grade and the discount actually applied. The Packhouse shows days left but no discount ladder (`src/_astro/src/components/game/processing-desk.tsx:575-618`).

## Emotional experience and pacing

- **Before:** quiet custodial attention - the farm is safe, but the Clock chip says something is moving.
- **During:** tension while a gauge climbs and the decision narrows to dry, cool or sell.
- **After:** relief when a load is saved; sober acceptance when the honest grade is lower and the receipt explains why.
- **Peak and ending:** the peak is the dryer finishing with the grade holding; the ending is the elevator ticket that matches the card. Remove the feeling of being cheated by hidden spoilage.

## Juice and feedback moments

- **Wet clock turns amber** (level 1): the clock number changes tone and the expected discount line appears; reduced motion: static number and text; sound: none.
- **Dryer runs** (level 2): the moisture number counts down to the settled value and the queue row advances; reduced motion: final numbers; sound: a low mechanical hum, opt-in.
- **Grade settles** (level 2): the grade chip locks with its discount; reduced motion: static chip; sound: one soft stamp, opt-in.
- **Cold chain saves a load** (level 3, milestone): the cooler row returns to the safe band and shelf life extends; reduced motion: final gauge; sound: a cool, quiet chime, opt-in.

## Open questions

- Should spoilage be an exact estimate or a risk band, and does that answer differ between grain (heat/moisture) and produce (chill/rot)?
- How many product classes can the Storage desk show before it must be filter-first rather than scroll-first?
- Is the grade ladder better taught on the lot card or at the elevator ticket, and which one should own the first regrade?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - Raw enabling tool ids render in the Storage desk (`src/_astro/src/components/game/storage-desk.tsx:443,788-794`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - The action dialog previews a dry run (`src/_astro/src/components/game/action-dialog.tsx:506-544`) but shows no cost, time or expected grade.
- [ ] The result is visible in the journal/inbox and inspectable. - Generic receipt and journal exist (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`; `src/_astro/src/components/game/journal-panel.tsx:187`).
- [ ] Every lot card shows grade, moisture or temperature, hold or "none published", source and age. - Passport has grade/moisture/temperature; hold, herd source and stored day are absent (`src/_elysia/app/src/protocol.ts:1550-1592`).
- [ ] The wet clock never resets without a real drying action, and a second run states what it cannot restore. - No second-run statement exists.
- [ ] Every outlet row applies the same grade, hold and unit truth. - No outlet matrix.
- [ ] A non-bushel lot cannot be sold through a bushel outlet, and the refusal names the valid outlet. - No unit-filtered outlet picker.
- [ ] Drying and settlement are once-only under retry. - Engine-side once-only, but no UI message (`src/_astro/src/components/game/action-dialog.tsx:1043-1132`).
- [ ] Grade, hold and residue follow lot splits across the year boundary. - Carryover is an untyped, flattened record (`src/_elysia/app/src/protocol.ts:2813`).
- [ ] A full bin, cooler room or tank blocks intake with a stated capacity and an offered alternative. - Capacity is shown, never enforced (`src/_astro/src/components/game/storage-desk.tsx:402-416`).
- [ ] The moisture target defaults to the product's safe band and the current moisture sits beside it. - No target field; flat 15% UI band (`src/_astro/src/game/lot-quality.ts:431-440`).
- [ ] The lot drawer and outlet matrix fit 360 px without horizontal overflow, and dry, cool and sell are 44 px targets. - Matrix absent; shared buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-30`).
- [ ] Axe reports no serious or critical violations with the lot drawer and outlet matrix open. - Not verified this pass; prior run reported colour-contrast and label-content-name-mismatch.

## Core dependencies (out of scope)

- Spoilage, shrink, shelf life and mycotoxin models are engine calibration; the UI shows them with their bounds.
- Grade discounts, dockage and elevator tickets are engine and catalog truth.
- Cooler, bin and tank capacity are engine storage limits; the UI displays the capacity and the block.
- Holds, residue results and food-safety grades come from the engine; the market gate consumes them.
- Dryer energy pricing and throughput are engine rules; the queue only displays them.
