# Heat milk cold chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Milk room shows tank temperature, a teaching band, dump share, cooler status and paid cooling actions with the engine's dry-run preview, but there is no trend, no hours-in-danger reading, no dump receipt and no quality-discount ticket for milk.

## What the prompt asks for

- A dairy card with tank temperature, an hour-by-hour trend, the safe band marked, ambient heat and cooling capacity together.
- A tank panel with volume, temperature, hours in the danger zone and the next decision point.
- Honest attribution of warming to ambient heat versus cooling, so the player learns what drives the rise.
- A cooling action that previews its temperature effect and power cost and visibly changes the tank state.
- A dump that is deliberate: reason, volume, lost value and a receipt line, never a silent disappearance.
- A milk sale ticket with litres, quality band, base price, discount rows with causes, and net.
- Warnings for tank above the safe band, failing cooling, a collection after the heat peak, and a dump about to be forced.
- A season recap totalling milk lost, discounts paid and cooling spent.
- Work orders for milking, tank checks and collection, plus automatic cooling with its power cost visible.
- Keyboard path, text-plus-icon status, tabular units, reduced-motion fallbacks and one-line glossary explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dairy card: tank temperature, trend, safe band, ambient heat, cooling | partial | partial | no | `dairy-desk.tsx:143-162` renders a gauge with a 0-20 scale and band note; `dairy-plan.ts:22-41` defines the display bands; no trend or ambient heat is shown |
| Tank panel: volume, hours in danger zone, next decision | no | partial | no | `dairy-plan.ts:74-88` carries temperature, dump share and cooler state only; no volume or hours-in-danger field is read |
| Attribution of warming to ambient vs cooling | no | no | no | `dairy-operations.ts:213-246` models passive ambient gain and cooler capacity; `coolerCapacityCPerTick` is projected (`observe-views.ts:3646`) but no component reads it |
| Cooling action with effect and power preview | partial | partial | no | `action-catalog.ts:314-331` exposes emergency cool and cooler service; the generic `action-dialog.tsx:249-270` shows the engine `PreviewResult`, but no tank-effect summary is written for the player |
| Dump with reason, volume and receipt | partial | no | no | `dairy-operations.ts:698-717` builds a dump notice and `observe-alerts.ts:1734-1758` raises it as an alert; `lifecycle-verbs.ts:96-106` states there is no player-initiated dump verb |
| Milk sale ticket with quality discounts | no | no | no | `sale-estimate.ts:13-43` itemises grain lots only; milk is sold through `sell_product` (`action-catalog.ts:445-451`) with no ticket rows |
| Warnings: warm tank, cooler failing, heat peak, forced dump | partial | partial | no | `observe-alerts.ts:1694-1701` alerts above 3 °C; `:1734-1758` raises the dump notice; no heat-peak or collection warning exists |
| Season recap of milk lost, discounts, cooling cost | no | no | no | `season-recap.ts:295-303` composes only summary, money, score and decision counts |
| Work orders and automatic cooling coverage | no | partial | no | `workforce-panel.tsx` lists workers and chores; no tank-check or collection duty is offered for dairy |
| Trustworthy tank figure | partial | partial | no | `dairy-desk.tsx:156-160` explicitly says the display bands are teaching-only and the engine remains the authority |

Legend: yes = the requirement is fully served today; partial = some raw capability exists but not the player-facing experience; no = nothing in the dashboard serves it.

## Gaps

- No trend line and no history: the Milk room shows one gauge reading (`dairy-desk.tsx:143-162`), so the player cannot see the tank climbing hour by hour or distinguish a fast rise from a plateau.
- Hours in the danger zone are never computed for the player even though the engine knows the tank temperature each tick; `dairy-plan.ts:74-88` does not carry it.
- `coolerCapacityCPerTick` is published by the observation (`observe-views.ts:3646`) but is absent from `DairyHerdRow` and the desk, so cooling capacity is invisible.
- Ambient heat is not on the dairy card; the only weather reading is the compact strip in `farm-summary.tsx:83-87` ("Weather high/low · rain"), far from the tank.
- The dump alert says a dump happened or is coming, but there is no receipt: no volume, no value, no cause row, and no link to tank history.
- There is no player-initiated dump at all (`lifecycle-verbs.ts:96-106`); the prompt's dump dialog can only be a preview of an engine-forced dump until a verb exists.
- The milk sale has no ticket. `sell_product` opens a generic form and `sale-estimate.ts` only understands grain lots, so a quality discount can only be discovered after settlement.
- No dairy section in the season recap, so the summer's milk lost, discounts and cooling spend are never totalled.
- The tank alert fires above 3 °C (`observe-alerts.ts:1694`), which is below the engine's safe maximum of 4 °C (`dairy-operations.ts:185-190`); the player sees a warning while the tank is still saleable and has no explanation of the difference.

## Proposed UX

- **Dairy card (Animals desk):** header "Milk room · 2 tanks"; per tank a sparkline of the last 24 h with the safe band (<= 4 °C) shaded, the current reading, the ambient high and a cooling badge ("Cooling 1.5 °C/tick · working" or "Cooler down"). The trend arrow and the band word sit next to the number.
- **Tank panel (Dairy desk):** litres in the tank, temperature, hours above the safe band, and the next decision point ("Collection in 6 h; the tank will pass 9 °C in 3 h at this rate"). Cooling capacity, power draw and the cost per hour are listed with Estimate / Reported badges.
- **Cooling dialog:** setting, expected temperature drop per tick, power cost for the run and the resulting band, then confirm; after settlement the sparkline extends and the band updates.
- **Dump preview and receipt:** before a forced dump, a dialog states the volume, the reason (too warm, cooler failure, forced by the sale gate), the lost value and the receipt line it will create; after settlement the receipt keeps the same rows.
- **Milk ticket:** litres, quality band, base price per unit, discount rows each with a cause ("warm tank", "SCC", "withdrawal") and net, shared with the grain ticket component so receipts look the same everywhere.
- **Season recap addition:** milk sold, milk dumped, discounts paid, cooling spent, one row each.
- **Empty state:** "The tank is empty. Milk appears here after the morning milking."

Primary flow: morning milking -> warm afternoon -> dairy card trend turns up -> tank panel -> cool or move collection -> preview the drop and the power cost -> confirm -> the band settles before collection. Failure flow: cooler down -> alert -> service cooler or second unit -> if the dump is forced, the receipt explains exactly what was lost.

## Data and server needs

- Add `tankVolumeL`, `hoursAboveSafeBand`, `coolerCapacityCPerTick`, `ambientC` and a short temperature history to the dairy herd projection (the observation already publishes cooler capacity at `observe-views.ts:3646` and `tankTempC` at `:3671-3672`).
- Project the tank temperature history or a rolling series through `TurnContext`; today only the latest reading is available.
- Add dump receipt fields to the turn result (volume, value, reason) sourced from `tankDumpNotice` and `dumpedMilkLossCents` (`dairy-operations.ts:698-717`, `:1388-1394`).
- Add milk lots to `SaleableLotView` or a parallel milk-ticket view with quality band and discount causes (`protocol.ts:647-680`).
- Add a dairy block to the season recap input (`season-recap.ts:295-303`).
- Decide whether a player dump verb is in scope; until then the dump dialog is preview-and-receipt only.

## Accessibility

- Keyboard path: dairy card -> tank panel -> cool or dump preview -> confirm; focus returns to the tank card.
- Temperature status uses text plus an icon ("above safe band"), never only red; the sparkline has a `sr-only` table of the last readings.
- °C, L, kWh and currency use tabular figures and explicit units; every projection is labeled "Estimate" as in `animals-desk.tsx:339-341`.
- Reduced motion: the sparkline and values snap to the latest reading; steam and shimmer are decorative and default off.
- Plain words: "safe band", "quality discount" and "dump" get one glossary line each.

## Player mental model and learnability

- **Prerequisites:** milk spoils when warm, cooling costs power, and a colder tank protects value.
- **Likely misconception:** that the tank is either cold or broken. Students will miss that ambient heat steadily warms it and that a fuller tank warms faster; the sparkline and hours-in-danger reading show the slide.
- **First success:** cooling the tank before collection and seeing the quality band hold on the ticket.
- **Teaching order:** tank reading -> ambient heat -> cooling -> collection timing -> dump -> quality discount, learned through one warm afternoon.
- **Safe practice:** practice mode with a small tank; a dump is previewed and can be cancelled before it settles.

## Usability risks

- **A dump happens with no explanation** - prevention: the dump preview names reason, volume and value before it settles, and every forced dump is announced first; recovery: the receipt and tank history show what led to it.
- **The quality discount is discovered after the sale** - prevention: discount rows appear on the preview ticket; recovery: the receipt keeps the same rows.
- **A cooling action looks like it worked when it did not** - prevention: show the trend after the action and state a failure plainly; recovery: offer service or a second unit.
- **The tank figure disagrees between screens** - prevention: one published tank figure with a source label; recovery: the detail explains any difference from a herd-level estimate.

## Emotional experience and pacing

- **Before:** vigilance - a hot day and a full tank.
- **During:** focused pressure as the temperature climbs and the choice narrows.
- **After:** relief when the milk is saved, and a clean, unsentimental accounting when it is dumped.
- **Peak and ending:** the peak is the save - cooling just in time before collection; the ending is the monthly recap. Remove shame from an honest dump: it should read as a cost, not a failure of character.

## Juice and feedback moments

- **Tank temperature falls** (level 2): the gauge descends to the settled value and the safe-band marker holds; reduced motion: final value; sound: a soft cooling hum, opt-in.
- **Collection saves the milk** (level 2): the ticket posts with the quality band intact and the litres leave the tank; reduced motion: static ticket; sound: a light chime, opt-in.
- **Dump settles** (level 2): the volume leaves the tank with a quiet receipt line, no celebration; reduced motion: static receipt; sound: none.
- **Heat wave ends** (level 3): the recap counts the litres saved and lost, once; reduced motion: static recap; sound: a short warm tone, opt-in.

## Open questions

- Should the player see a predicted tank temperature for the next hours, and with what uncertainty?
- Is the dump decision better placed on the tank or on the milk sale screen?
- How much of the quality scoring should be explained before the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dairy card shows tank temperature, its trend and ambient heat before the tank passes the safe band.
- [ ] A cooling action previews its temperature effect and power cost and visibly changes the tank state.
- [ ] Every dump names its reason and volume and leaves a receipt.
- [ ] The quality discount appears on the preview ticket before the sale is confirmed.
- [ ] A cooling failure is stated plainly when no action can end it.

## Core dependencies (out of scope)

- The dairy tank tick, ambient-heat wiring, dump rules, quality scoring and milk settlement are engine behaviour (`dairy-operations.ts`); the UI only displays them.
- The nightly herd pass owns tank temperature and milk movement; the UI previews and reports.
- Weather generation decides the hot days; the UI attributes them.
- A player-initiated dump verb is engine work; the UI cannot offer a dump dialog until one exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No trend line and no history: the Milk room shows one gauge reading (`dairy-desk.tsx:143-162`), so the player cannot see the tank climbing hour by hour or distinguish a fast rise from a plateau.
  - Hours in the danger zone are never computed for the player even though the engine knows the tank temperature each tick; `dairy-plan.ts:74-88` does not carry it.
  - `coolerCapacityCPerTick` is published by the observation (`observe-views.ts:3646`) but is absent from `DairyHerdRow` and the desk, so cooling capacity is invisible.
  - Ambient heat is not on the dairy card; the only weather reading is the compact strip in `farm-summary.tsx:83-87` ("Weather high/low · rain"), far from the tank.
  - The dump alert says a dump happened or is coming, but there is no receipt: no volume, no value, no cause row, and no link to tank history.
  - There is no player-initiated dump at all (`lifecycle-verbs.ts:96-106`); the prompt's dump dialog can only be a preview of an engine-forced dump until a verb exists.
  - The milk sale has no ticket. `sell_product` opens a generic form and `sale-estimate.ts` only understands grain lots, so a quality discount can only be discovered after settlement.
  - No dairy section in the season recap, so the summer's milk lost, discounts and cooling spend are never totalled.
  - The tank alert fires above 3 °C (`observe-alerts.ts:1694`), which is below the engine's safe maximum of 4 °C (`dairy-operations.ts:185-190`); the player sees a warning while the tank is still saleable and has no explanation of the difference.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
