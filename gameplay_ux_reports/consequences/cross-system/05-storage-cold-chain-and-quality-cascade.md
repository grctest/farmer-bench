# Storage, cold chain and quality cascade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk already shows a lot passport, bin capacity and quality gauges, but there is no dryer queue, cooler room panel, shelf-life meter, outlet matrix, drying receipt or honey/fish card, and the storage alert line prints raw codes with no enabling action.

## What the prompt asks for

- One lot truth: product, unit, quantity, grade, moisture, temperature, hold, source and age on one card.
- The clock visible as it grows: wet holding hours, shelf life and temperature drift shown before the loss, not after.
- An honest grade: the displayed grade and expected discount match what the buyer will use.
- Real capacity: a full bin, cooler or tank blocks intake with a reason instead of silently spoiling the overflow.
- Every outlet (spot, elevator, direct, specialty, processing, feed, donation) consumes the same grade, hold and unit.
- Priced recovery: drying, aeration, cooling, cleaning and processing show cost, time and expected gain.
- Once-only drying and settlement: a repeated run neither double-charges nor double-heals.
- Year memory: grade, hold and residue follow a lot split across the boundary.
- Screens: lot card, bin gauge with a safe band, dryer queue, cooler panel, shelf-life meter, outlet matrix, drying receipt, honey and fish cards, a teaching empty state.
- Feedback: pre-commit cost/time/expected grade, post-commit settled grade and journal line, never hiding regrade, mycotoxin risk, hold, capacity block or applied discount; unit-aware warnings; duplicate and unavailable-number honesty.
- Progression from one bin and one drying decision to routing by expected grade; recovery copy that keeps the lot selected.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot card with quality fields | partial | partial | no | `LotPassportPanel` renders `storageLotPassport` rows (`storage-desk.tsx:82`, `lot-quality.ts:354`); no source, age or hold-until day |
| Wet clock / shelf life visible | partial | partial | no | `wetHoldingHours` chip (`market-depth.tsx:126`) and passport row (`lot-quality.ts:435`); no countdown, no shelf life |
| Grade and expected discount agree | partial | partial | no | Grade discount line in `lotQuality` (`lot-quality.ts:55`); no elevator-side ladder to compare against |
| Capacity blocks intake with a reason | partial | no | no | Structure card shows free units and a used gauge (`storage-desk.tsx:320`); nothing blocks or explains overflow |
| Every outlet agrees | no | no | no | Only one sale path is shown at a time; no outlet matrix anywhere |
| Recovery priced (dry, aerate, cool) | no | partial | no | `manage_storage` exposes `target_moisture` as a generic form (`action-catalog.ts:582`); no cost/time/gain preview |
| Once-only drying | no | no | no | No duplicate warning in the UI; the journal only repeats the tool result |
| Year memory for a lot | no | no | no | `desks.carryover` is untyped (`protocol.ts:954`) and carries only paused work orders |
| Bin gauge with safe band | partial | no | no | Passport moisture/temp rows; the safe band is a hardcoded 15.5% in `storage-desk.tsx:23` |
| Cooler / tank / dairy cold chain | partial | no | no | Bulk-tank gauge and teaching bands (`dairy-desk.tsx:143`); no cooler rooms or capacity |
| Honey and fish cards | no | no | no | Apiary slice is `unknown` (`protocol.ts:936`); honey grade sits inside the untyped `credentials` slice |
| Drying receipt / regrade journal | no | no | no | Only the generic turn receipt (`journal-panel.tsx:159`) |

Legend: **yes** = a player-facing surface exists with the requirement's content; **partial** = some fields appear but not the decision or the honest framing; **no** = nothing reaches the player.

## Gaps

- `src/_astro/src/components/game/storage-desk.tsx:369` prints each storage alert as `{alert.code}: {alert.message}`, even though `StorageAlertView` carries `enablingTool` (`protocol.ts:860`). The player sees a raw code and no way to act.
- `storage-desk.tsx:89` says "No grain lots are in storage" while `storage.lots` may hold milk, honey, forage or roots; the empty state teaches the wrong mental model.
- `STORAGE_LOT_KEYS` (`src/_elysia/app/src/sessions/observation.ts:292`) drops `curingDays` and `enablingTool` that `StorageObservation` already publishes (`observe.ts:1604`, `observe.ts:1616`).
- Capacity is a structure-level gauge with no lot-to-structure mapping: `StorageStructureView` (`protocol.ts:819`) has no lot ids, so the player cannot see which bin holds which lot or what blocks intake.
- `storage-desk.tsx:23` uses one 15.5% moisture threshold while `lot-quality.ts:648` has per-crop safe bands; the same lot can read "wet" in hints and "within band" in guidance.
- There is no dryer queue, no drying receipt and no cooldown panel. `desks.postharvest` is an `unknown` slice (`protocol.ts:950`) and `context.desks.storage` exposes no dryer.
- `market-depth.tsx:252` `BuyerBoard` can show a per-buyer net comparison, but `market-desk.tsx:700` calls it without a `lot`, so the estimate table never renders.
- The risk table (`storage-desk.tsx:383`) is capped at 20 rows and the passport list at `max-h-64` (`storage-desk.tsx:93`) with no filter, so a multi-product farm loses lots below the fold.
- No cool-chain card exists for milk beyond the bulk tank gauge, and no shelf-life meter exists for graded produce or flowers; `processing-desk.tsx:95` lists shelf life only as a hint line.

## Proposed UX

- **Storage desk layout:** top row is three compact cards - Capacity (structures with free units, condition and a heating/wet badge), Clock (lots ranked by wet hours or days held against their window), and Value at risk (labelled estimate, sum of the lots inside their last safe band). One list below, one detail drawer.
- **Lot card (drawer):** header chips for product, unit, quantity, grade, structure and source herd/field. A two-column body: "Condition" (moisture with the crop's safe band, temperature with the class band, storability, storage loss) and "Clock" (wet holding `h / limit`, held `d / window`, shelf life days left). A footer lists the outlets this lot can reach and the one action that helps now.
- **Bin gauge:** horizontal band with three zones - safe, caution, over - drawn from the engine limit when one exists and labelled "display scale" when not. The current reading is a printed number with unit, and the spoilage or mycotoxin risk is a labelled estimate, never a second unlabelled bar.
- **Dryer queue:** rows of lots waiting, each with energy price, estimated hours, expected moisture after, expected grade after and a "still reach premium?" yes/no. A running dryer shows its position and finish time. The queue is a table, not a form.
- **Cooler panel:** one row per room with capacity used, temperature, and the lots at risk sorted by hours over band. A full cooler shows the blocking number and a "move or process" action, not a silent overflow.
- **Shelf-life meter:** for graded produce and flowers, days left with the discount expected at each step ("sell by day 214: -4%; day 220: -11%") read from the engine's discount ladder.
- **Outlet matrix:** the same lot as rows (spot, elevator, specialty, processing, feed, donation) and columns (unit gate, grade, hold, net). Refused outlets are dimmed with the reason and the enabling action; no outlet ever shows a better number because it checked less.
- **Drying receipt:** energy, labour, moisture before/after, grade that actually settled, and one line: "The remaining loss is heat damage, not moisture."
- **Honey and fish cards:** honey shows grade, moisture, hold until day, bottling state and the sale block; fish shows pond, size class, mortality and the cold-chain state.
- **Primary flow:** open Storage -> the Clock card ranks the wet bin first -> open the lot -> read condition and clock together -> choose Dry (or Cool/Sell) -> the preview shows cost, hours and expected grade -> confirm -> the receipt settles the numbers and the journal line carries the lot id -> the lot returns to the list with its new rank.
- **Empty states:** "No stored lots yet. Harvest, milk or bottle something and it appears here with its condition." and for a filtered list "No lots match this filter; clear it to see all N."

## Data and server needs

- Extend `StorageLotView` (`protocol.ts:838`) with `curingDays`, `enablingTool`, `shelfLifeDaysRemaining`, `holdUntilDay`, `holdReason`, `sourceId`, `storedDay`, and the engine's safe moisture band so the UI never invents 15.5%.
- Add `structure.lotIds` or a lot-to-structure index so capacity can be read per bin, per cooler room and per tank.
- Type `desks.postharvest` (`protocol.ts:950`) with the dryer queue, running job, energy price, expected grade and the drying receipt fields; keep it bounded.
- Project `desks.sales.disposal` (`protocol.ts:810`) into a typed deadstock/waste view with `herdId`, `deathDay`, `deadlineHours`, `daysSinceDeath` and `enablingTool` instead of the generic `EngineSlice` (`market-desk.tsx:726`).
- Add a per-outlet `saleGate` block (outlet, code, plain reason, enabling tool) reading the engine gate, so the matrix is truth rather than UI guesses.
- Project the apiary honey lot (grade, moisture, hold, withdrawal, bottling) and the pond fish lot into their own views instead of `unknown` (`protocol.ts:936`, `protocol.ts:952`).
- Add a year-boundary note per lot (grade, hold, residue carried, source year) to the storage projection.
- Keep `redactSeeds` (`observation.ts:69`); holds, grades and gate codes must survive redaction.

## Accessibility

- Keyboard path: Office -> Storage -> lot list (arrow keys keep order) -> Enter opens the drawer -> action buttons -> confirm; Escape returns focus to the lot row.
- Wet, held, over-window and blocked states are icon plus text plus number, never colour alone; the gauge bands are also expressed as words.
- Units always shown (bu, kg, L, %, °C, h, days) with tabular figures; gauge readings are printed next to the bar.
- Reduced motion: gauges render as numbers; no flicker when a temperature changes; the dryer countdown appears at its final value.
- Plain words for dockage, mycotoxin, shelf life and hold with first-use tooltips from the glossary (`glossary.ts:106`, `glossary.ts:134`, `glossary.ts:394`).

## Player mental model and learnability

- **Prerequisites:** harvested products keep changing after harvest, and buyers pay by condition, not by quantity.
- **Likely misconception:** "I can dry it later and get the same price." The lot card must show wet hours and heat damage together so drying is visibly partial.
- **First success:** saving one bin from a regrade by drying at the right moment and seeing the receipt grade hold.
- **Teaching order:** one bin -> wet clock -> drying -> milk tank -> cooler -> shelf life -> holds -> unit-aware outlets -> year carryover.
- **Safe practice:** practice mode with a small wet lot, a visible grade ladder and a capped drying cost.

## Usability risks

- **A wet lot is believed dry** - prevention: moisture and wet clock side by side on the card, with the safe band named; recovery: the drying receipt shows before and after and the remaining heat-damage line.
- **Drying cost surprises** - prevention: the queue previews energy, hours and the expected grade; recovery: the receipt reconciles the estimate line by line.
- **A cooler is filled past capacity** - prevention: intake blocks with the capacity number and the units; recovery: the overflow lots stay selected with "move or process".
- **Trust risk: the lot card grade differs from the elevator ticket** - prevention: both use the same grade ladder and basis, and the card names the source (`priceSourceId`); recovery: the ticket links back to the lot record and any delta is shown as a delta, not silently replaced.

## Emotional experience and pacing

- **Before:** quiet custodial attention - the farm is safe, but the Clock card says something is moving.
- **During:** tension while a gauge climbs and the decision narrows to dry, cool or sell.
- **After:** relief when a load is saved; sober acceptance when the honest grade is lower and the receipt explains why.
- **Peak and ending:** the peak is the dryer finishing with the grade holding; the ending is the elevator ticket that matches the card. Remove the feeling of being cheated by hidden spoilage.

## Juice and feedback moments

- **Wet clock turns amber** (level 1): the clock number changes tone and the expected discount line appears; reduced motion: static number and text; sound: none.
- **Dryer runs** (level 2): the moisture number counts down to the settled value and the queue row advances; reduced motion: final numbers only; sound: a low mechanical hum, opt-in.
- **Grade settles** (level 2): the grade chip locks with its discount; reduced motion: static chip; sound: one soft stamp, opt-in.
- **Cold chain saves a load** (level 3, milestone): the cooler row returns to the safe band and the shelf life extends; reduced motion: final gauge; sound: a cool, quiet chime, opt-in.

## Open questions

- Should a lot show spoilage as an exact estimate or as a risk band, and does that answer change when the engine's model is uncertain?
- How many product types can the Storage desk list before it must be filter-first rather than scroll-first?
- Is the grade ladder better taught on the lot card or at the elevator ticket, and which one should own the first regrade?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every lot shows grade, moisture or temperature, hold, source and age on one card.
- [ ] The wet clock never resets without a real drying action, and a second drying run says what it cannot restore.
- [ ] Every outlet row applies the same grade, hold and unit truth.
- [ ] A non-bushel lot cannot be sold through a bushel outlet, and the refusal names the valid outlet.
- [ ] Drying and settlement are once-only under retry.
- [ ] Grade, hold and residue follow lot splits across the year boundary.
- [ ] A full bin, cooler or tank blocks intake with a stated capacity and an action.

## Core dependencies (out of scope)

- Spoilage, shrink, shelf life and mycotoxin models are engine calibration; the UI shows them with their bounds.
- Grade discounts, dockage and elevator tickets are engine and catalog truth.
- Cooler, bin and tank capacity are engine storage limits; the UI displays the capacity and the block.
- Holds, residue results and food-safety grades come from the engine; the market gate consumes them.
- Drying energy pricing and the dryer's throughput are engine rules; the queue only displays them.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - `src/_astro/src/components/game/storage-desk.tsx:369` prints each storage alert as `{alert.code}: {alert.message}`, even though `StorageAlertView` carries `enablingTool` (`protocol.ts:860`). The player sees a raw code and no way to act.
  - `storage-desk.tsx:89` says "No grain lots are in storage" while `storage.lots` may hold milk, honey, forage or roots; the empty state teaches the wrong mental model.
  - `STORAGE_LOT_KEYS` (`src/_elysia/app/src/sessions/observation.ts:292`) drops `curingDays` and `enablingTool` that `StorageObservation` already publishes (`observe.ts:1604`, `observe.ts:1616`).
  - Capacity is a structure-level gauge with no lot-to-structure mapping: `StorageStructureView` (`protocol.ts:819`) has no lot ids, so the player cannot see which bin holds which lot or what blocks intake.
  - `storage-desk.tsx:23` uses one 15.5% moisture threshold while `lot-quality.ts:648` has per-crop safe bands; the same lot can read "wet" in hints and "within band" in guidance.
  - There is no dryer queue, no drying receipt and no cooldown panel. `desks.postharvest` is an `unknown` slice (`protocol.ts:950`) and `context.desks.storage` exposes no dryer.
  - `market-depth.tsx:252` `BuyerBoard` can show a per-buyer net comparison, but `market-desk.tsx:700` calls it without a `lot`, so the estimate table never renders.
  - The risk table (`storage-desk.tsx:383`) is capped at 20 rows and the passport list at `max-h-64` (`storage-desk.tsx:93`) with no filter, so a multi-product farm loses lots below the fold.
  - No cool-chain card exists for milk beyond the bulk tank gauge, and no shelf-life meter exists for graded produce or flowers; `processing-desk.tsx:95` lists shelf life only as a hint line.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
