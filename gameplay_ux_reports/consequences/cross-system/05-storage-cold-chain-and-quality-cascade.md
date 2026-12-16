# Storage, cold chain and quality cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk already gives each lot a passport, structure capacity gauges and heating/wet/hold flags, and the market path quotes the lot with an itemized estimate and a shared sale gate; but the clock is a number without a horizon, and there is no dryer queue, cooler-room panel, shelf-life meter, outlet matrix, drying receipt or year memory for a lot.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 243 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every lot shows grade, moisture or temperature, hold, source and age | gap holds | gap: the passport rows carry no hold, source herd or stored day together with grade and moisture - StorageLotView has no holdReason, sourceHerdId or storedDay [assertion: Error: expect(locator).toBeVisible() failed] |
| The wet clock never resets without a real drying action | gap holds | gap: the wet clock is only a per-lot cell with wet hours/limit in the at-risk table; no card shows it persisting across a day without drying, and no second-run statement exists - clearWetClockIfDry only clears once the lot is actually dry [assertion: Error: expect(locator).toBeVisible() failed] |
| Every outlet applies the same grade, hold and unit truth | gap holds | gap: the Storage desk has no outlet matrix, so no outlet is compared against the same grade, hold and unit [assertion: Error: expect(locator).toBeVisible() failed] |
| A non-bushel lot cannot be sold through a bushel outlet | gap holds | gap: no outlet picker is filtered by the lot unit; a bunch lot is never stopped before a bushel outlet with the valid outlet named - the engine does refuse NON_BUSHEL_LOT at spot, elevator, futures and insurance [assertion: Error: expect(locator).toBeVisible() failed] |
| Drying and settlement are once-only under retry | gap holds | gap: no drying receipt shows that a second run will not restore the lost grade - there is no dryer queue and no duplicate-drying message, although the engine stamps heatDamageApplied so a retry cannot double-haircut [assertion: Error: expect(locator).toBeVisible() failed] |
| Grade, hold and residue follow lot splits across the year boundary | gap holds | gap: no lot split or year-boundary carryover of grade, hold or residue is shown - desks.carryover is unknown and flattened generically, while gate 5 confirms a split copies quality/heat/hold fields [assertion: Error: expect(locator).toBeVisible() failed] |
| Storage, room and outlet fields are pickers over the farm's own entities; no raw bin,… | gap holds | gap: the storage quick actions use generic property inputs and no room or outlet picker is offered [assertion: Error: expect(locator).toBeVisible() failed] |
| Target moisture is bounded to the product's safe band and defaults to it, with current… | gap holds | gap: no lot card pairs the current moisture with a bounded target moisture; the moisture judgement is a UI-side flat 15% band, not the engine safe band (safeStorageMoisture) [assertion: Error: expect(locator).toBeVisible() failed] |
| The dry or cool dialog shows cost, time, expected grade and residual loss before… | gap holds | gap: no dry or cool dialog previews cost, time, expected grade and residual loss - dry-grain opens a generic form with a dry-run digest only [assertion: Error: expect(locator).toBeVisible() failed] |
| The lot drawer and outlet matrix fit 360 px without horizontal overflow, and dry, cool… | gap holds | the outlet matrix does not exist, so its 360 px layout and 44 px targets cannot be verified [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the lot drawer open | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 4 (artifact: ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--9144f-s-with-the-lot-drawer-open-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-009/consequences-cross-system--9144f-s-with-the-lot-drawer-open-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Axe reports no serious or critical violations with the lot drawer open` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 4.



### Notes

- Axe with the lot drawer open reports `color-contrast` and `label-content-name-mismatch`.
<!-- test-run-evidence:end -->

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
| One lot truth (product, qty, grade, moisture, temp, hold, source, age) | partial | partial | no | `LotPassportPanel` renders `storageLotPassport` rows (`storage-desk.tsx:200-213`, `lot-quality.ts:375-530`); `StorageLotView` has `fieldId`/`zoneId`/`cutNumber` but no herd source, stored day or hold reason (`protocol.ts:1441-1487`) |
| Wet clock and shelf life as they grow | partial | partial | no | wet hours/limit flag (`storage-desk.tsx:306-309`), risk table (`storage-desk.tsx:814-885`), wet chip (`market-depth.tsx:129-133`); vase life only for flowers (`lot-quality.ts:496-513`), no discount ladder, no temperature drift |
| Grade honest against the buyer | partial | partial | no | grade and haircut column (`market-depth.tsx:107-152`), inspection discount (`market-depth.tsx:245-250`), buyer net estimate (`market-depth.tsx:269-381`); no elevator-side ladder to compare |
| Capacity blocks intake | partial | no | no | used/capacity/free plus gauge (`storage-desk.tsx:389-396`, `:404-412`, `:658-707`); intake is never refused or mapped lot-to-bin |
| Every outlet agrees | partial | partial | no | one sale family at a time with a shared `SaleGateBanner` (`grain-sale-wizard.tsx:17`, `:156-163`, `sale-gate-banner.tsx:35-99`); no outlet matrix |
| Recovery priced (dry, aerate, cool) | no | partial | no | `dry-grain` exists (`action-catalog.ts:830`) but opens a generic form; the action dialog previews a dry run (`action-dialog.tsx:457-539`) with no cost/time/expected-grade block |
| Once-only drying | partial | partial | no | the action dialog has a receipt stage (`action-dialog.tsx:443-456`); no duplicate-drying message anywhere |
| Year memory for a lot | no | no | no | `desks.carryover` is `unknown` and flattened generically (`protocol.ts:2430`, `finance-desk.tsx:1332-1437`) |
| Cooler / milk cold chain | partial | no | no | bulk-tank gauge with teaching bands (`dairy-desk.tsx:148-170`, `dairy-plan.ts:23-91`); no cooler rooms or capacity |
| Honey and fish cards | no | no | no | `desks.apiary` is `unknown` (`protocol.ts:2360`); no fish lot card |
| Drying receipt / regrade journal | no | partial | no | generic action receipt only (`action-dialog.tsx:883-982`); journal groups by day (`journal-panel.tsx:187`) with no moisture before -> after |
| Teaching empty state | partial | no | no | "No grain lots are in storage." (`storage-desk.tsx:175`) while the panel lists milk, honey, forage and roots too |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- The lot passport's empty state says "No grain lots are in storage." (`storage-desk.tsx:175`) although `storage.lots` carries seven product classes (`storage-desk.tsx:229-237`) including milk, honey, forage and roots; it teaches grain-only.
- `StorageLotView` publishes `mycotoxinRiskIndex` and `storageLossPct` (`protocol.ts:1457-1461`) but the risk table only lists a lot when it also has wet hours, a heating risk, a sample grade or an exceeded window (`storage-desk.tsx:814-819`, `:840-848`); a high-mycotoxin lot with no wet clock is invisible at the desk level.
- "Hold" is not a projection field: the desk prints it only when a record's ad-hoc `fields` carry `hold`/`onHold`/`held`/`holdReason` (`storage-desk.tsx:264`, `:314-317`), and a hold is otherwise guessed by a regex on the grade string (`:315`).
- The moisture judgement is UI-side: a flat 15% grain band in `lotQuality` (`lot-quality.ts:426-433`) and hardcoded produce bands (`lot-quality.ts:586-591`), never the engine's per-lot safe band; the same lot can be amber on the card and fine in `storageGuidance` (`storage-desk.tsx:267-276`, `lot-quality.ts:1035`).
- Capacity is structure-level only. `StorageStructureView` has no lot ids (`protocol.ts:1422-1439`), so a full bin cannot show which lots are inside, cannot block intake and cannot offer another bin.
- No dryer queue and no drying receipt: dryer records are just storage records (`storage-desk.tsx:20`) and the `equipment.dryer` slice has only asset fields (`protocol.ts:2841-2852`, `equipment-desk.tsx:2500`).
- No cooler-room panel and no lot-to-room picker; the cooler is a single dairy tank gauge (`dairy-desk.tsx:161-170`).
- No outlet matrix: `BuyerBoard` compares counterparties for one lot (`market-depth.tsx:255-449`), but spot/elevator/specialty/processing/feed/donation are never shown together for the same lot.
- `SaleableLots` has no hold column and no shelf-life column (`market-depth.tsx:84-101`); only grade, haircut, moisture and a wet chip.
- The risk table caps at 20 rows and the passport list at `max-h-64` with no filter (`storage-desk.tsx:179`, `:848`); a multi-product farm loses lots below the fold.
- The structure drawer's only verbs are prep, protect and repair (`storage-desk.tsx:611-625`, `:447-451`); there is no "move lot", "dry lot" or "sell lot" on the same card as the capacity.
- The sale wizard's estimate and the elevator ticket are different line sets (`sale-estimate.ts:35-145` vs `settlement-preview.ts:53-60`), so the player cannot compare line for line.

## Proposed UX

- **Storage desk header:** replace the four count badges (`storage-desk.tsx:640-645`) with three live chips - Capacity (structures at or over 90%, with unit), Clock (lots inside their last safe band), Value at risk (labelled estimate) - and one "All lots" count.
- **Lot list:** grouped by product class with a class filter and a risk filter; default sort is Clock (wet hours / days held over window / vase life left), so the lot that needs a decision is first. Each row keeps product, qty+unit, grade chip and one clock word.
- **Lot drawer:** header chips (lot id, product, unit, grade, structure, source field or herd, age). Body in two labelled columns - Condition (moisture against the engine band, temperature against the class band, RH, storability, storage loss, mycotoxin risk as a labelled estimate) and Clock (wet h `x / limit`, held `d / window`, shelf life days left). The footer is the outlet row: every outlet with its unit gate and net, refused ones dimmed with the reason on their face.
- **Bin gauge:** one horizontal band with safe, caution and over zones from the engine limit; the reading is printed as a number with its unit; spoilage is a separate labelled estimate, never an unlabelled second bar. When the engine publishes no band, the gauge says "display scale" instead of implying one.
- **Dryer queue:** a table of waiting lots with energy price, estimated hours, moisture before -> after, expected grade after and "still reach premium? yes/no". A running dryer shows its queue position and finish day. The dry dialog freezes the target moisture to the product's safe band by default and shows the cost, hours, expected grade and the discount if sold now instead.
- **Dryer receipt:** stays in the action dialog after settlement: energy, labour, moisture before -> after, grade that actually settled, residual loss and "The remaining loss is heat damage, not moisture." Buttons "Do another lot" and "Done".
- **Cooler panel:** one row per room with capacity used, temperature and the lots at risk sorted by hours over band; a full room shows the blocking number and a "move or process" action.
- **Shelf-life meter:** for flowers and graded produce, days left with the discount at each step ("sell by day 214: -4%; day 220: -11%"), labelled as the engine's ladder when one is published and as an estimate otherwise.
- **Outlet matrix:** one lot, rows for spot, elevator, direct, specialty, processing, feed and donation, columns for unit gate, grade, hold, net. A refused row is dimmed with the code in plain words and the enabling action; no row ever looks better because it checked less.
- **Milk, honey and fish:** the dairy card keeps its tank gauge and adds "cooler room, capacity, dump threshold"; honey shows grade, moisture, hold-until and bottling state; fish shows pond, size class, mortality and cold-chain state.
- **Primary flow:** open Storage -> the Clock chip ranks a wet bin first -> open the lot -> read Condition and Clock together -> press Dry (or Cool/Sell) -> the dialog shows target moisture pre-filled to the safe band, cost, hours, expected grade and the sell-now discount -> confirm -> the receipt settles before/after -> the journal line carries the lot id -> the lot returns to the list with its new rank.
- **Empty states:** "No stored lots yet. Harvest, milk or bottle something and it appears here with its condition." and, when filtered, "No lots match this filter; clear it to see all N."

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:1441-1487`) with `holdReason`, `holdUntilDay`, `sourceHerdId`, `storedDay`, `safeMoistureBand`, `safeTempBand`, `shelfLifeDaysRemaining` (generalise the flower vase life), `discountLadder`, and a per-lot `enablingTool`.
- Add `lotIds` (or a lot index) to `StorageStructureView` (`protocol.ts:1422-1439`) so capacity, intake blocks and structure actions can name lots.
- Type `desks.postharvest` as a bounded dryer view: queue rows, running job, energy price, expected grade, receipts; today it is an engine-shaped slice (`market-desk.tsx:1049-1053` shows only the generic `EngineSlice`).
- Add typed cooler rooms (id, temperature, capacity, used) to the storage or dairy slice, and type `desks.apiary` (`protocol.ts:2360`) enough to show honey grade, moisture, hold and bottling state.
- Add a per-outlet gate block (outlet, code, plain reason, enabling tool) to the sales projection so the matrix is engine truth, not UI inference.
- Project a lot's year-boundary memory (grade, hold, residue, source year) into the typed carryover view rather than the `unknown` record (`protocol.ts:2430`).
- Keep `redactSeeds` in force (`observation.ts`): holds, grades and gate codes must survive redaction.

## Accessibility

- Keyboard path: Office -> Storage -> lot list (order is stable) -> Enter opens the drawer -> action buttons -> confirm; Escape returns focus to the lot row (`storage-desk.tsx:184-199` is already a button per lot).
- Wet, held, over-window and blocked states are icon plus text plus number, never colour alone; the gauge bands are also words ("safe", "caution", "over").
- Units are always shown (bu, kg, L, %, °C, h, days) with tabular figures; every gauge prints its number beside the bar (`MetricGauge` in `common/game-ui.tsx:136-186`).
- Reduced motion: gauges render as numbers, a temperature change does not flicker, and the dryer countdown appears at its final value (the existing `prefers-reduced-motion` block in `global.css:216-221` covers the seeded animations).
- Plain words for dockage, mycotoxin, shelf life and hold with first-use tooltips from the glossary (`glossary.ts:131-166`, `:573-586`, `:855-878`).
- At 360 px the lot card stacks its gauges as labelled rows and the outlet matrix becomes one outlet per row with no horizontal scroll; dry, cool and sell are at least 44 px targets.

## Player mental model and learnability

- **Prerequisites:** harvested products keep changing after harvest, and buyers pay by condition, not by quantity.
- **Likely misconception:** "I can dry it later and get the same price." The card must show wet hours and heat damage together so drying is visibly partial.
- **First success:** saving one bin from a regrade by drying at the right moment and seeing the receipt grade hold.
- **Teaching order:** one bin -> wet clock -> drying -> milk tank -> cooler -> shelf life -> holds -> unit-aware outlets -> year carryover.
- **Safe practice:** practice mode with a small wet lot, a visible grade ladder and a capped drying cost.

## Usability risks

- **A wet lot is believed dry** - prevention: measured moisture, wet hours and the safe band sit together on the card; recovery: the dryer receipt shows before -> after and the remaining heat-damage line.
- **Drying cost surprises, or a second run double-heals** - prevention: the queue previews energy, hours and expected grade, and the dialog states what a second run cannot restore; recovery: the receipt reconciles the estimate line by line against the frozen preview.
- **A cooler or bin is filled past capacity** - prevention: intake blocks with the capacity number and the unit; recovery: the overflow lots stay selected with "move or process" and another room or bin is offered.
- **Trust risk: the lot card grade differs from the elevator ticket** - prevention: both read the same grade ladder and the card names its quote source; recovery: the ticket links to the lot record and any difference is shown as a delta with its record id.
- **The shelf-life meter is read as a guarantee** - prevention: days left are a band with the discount at each step, labelled estimate; recovery: the buyer ticket shows the settled grade and the discount actually applied.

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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every lot card shows grade, moisture or temperature, hold or "none published", source and age.
- [ ] The wet clock never resets without a real drying action, and a second run states what it cannot restore.
- [ ] Every outlet row applies the same grade, hold and unit truth.
- [ ] A non-bushel lot cannot be sold through a bushel outlet, and the refusal names the valid outlet.
- [ ] Drying and settlement are once-only under retry.
- [ ] Grade, hold and residue follow lot splits across the year boundary.
- [ ] A full bin, cooler room or tank blocks intake with a stated capacity and an offered alternative.
- [ ] The moisture target defaults to the product's safe band and the current moisture sits beside it.
- [ ] The lot drawer and outlet matrix fit 360 px without horizontal overflow, and dry, cool and sell are 44 px targets.
- [ ] Axe reports no serious or critical violations with the lot drawer and outlet matrix open.

## Core dependencies (out of scope)

- Spoilage, shrink, shelf life and mycotoxin models are engine calibration; the UI shows them with their bounds.
- Grade discounts, dockage and elevator tickets are engine and catalog truth.
- Cooler, bin and tank capacity are engine storage limits; the UI displays the capacity and the block.
- Holds, residue results and food-safety grades come from the engine; the market gate consumes them.
- Dryer energy pricing and throughput are engine rules; the queue only displays them.
