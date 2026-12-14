# Diesel - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-12-diesel.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already sells diesel through a 2,000 L yard tank with bulk tiers, an elevator-pump premium, winter grade and supply shocks, and the dashboard shows per-machine fuel levels plus a fleet reserve estimate, but there is no depot gauge, price ladder, delivery review or diesel-specific shock banner, so the player cannot plan a purchase.

## What the prompt asks for

- A fuel depot with a tank gauge, capacity and a visible reserve.
- Volume-tier pricing and the delivery fee shown as a ladder before any purchase.
- Per-operation burn on machines and work orders, so fuel is a cost the player can reason about.
- Supply shocks made visible with a price or rationing banner and an expiry date.
- Honest delivery: no overfill, no free litres, no stale shock price.
- Guided Farm placement: a `Fuel tank` card under Machines, `Diesel` in the Shop, low-fuel alerts on machine cards, a market ticker during a shock.
- Manual placement: `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank`, a delivery form with litres and the ladder, and a machine fuel panel.
- An AI-cockpit fuel log of deliveries, burns, shock prices and the model's decisions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Tank gauge with capacity and reserve | partial | partial | no | `PowerPanel` gauges a fleet-wide reserve estimate (`power-panel.tsx:183-189`) and lists per-asset fuel/tank (`power-panel.tsx:218-255`); no yard-tank slice in `TurnContext` (`protocol.ts:1191-1219`); engine capacity at `machinery.ts:1455` |
| Volume-tier ladder and delivery fee before purchase | no | no | no | `fuelLadder` exists but is unrendered (`input-plan.ts:610-677`); tiers at `fuel-pricing.ts:16-17`; refuel copy at `machinery-logistics.ts:831-838` |
| Delivery review with tank-after and max | no | no | no | Generic schema form (`action-dialog.tsx:133-211`); no tank-after, tier highlight or max button |
| Per-operation burn | partial | partial | no | Machine fuel gauge (`equipment-desk.tsx:775-787`); nights-left estimate (`equipment-desk.tsx:1526-1566`); automation fuel/burn (`automation-plan.ts:241-262`); no L/hour table or work-order burn |
| Shock banner with expiry | partial | partial | no | `MarketEventBoard` shows severity and days left (`market-depth.tsx:762-813`); supply shocks are not mapped to diesel; generic event suggestion (`suggestions.ts:260-274`) |
| Low-fuel alert on machine cards | partial | partial | no | Gauge tone thresholds (`equipment-desk.tsx:779-785`); outage risk text (`power-panel.tsx:49-73`); no fuel chip on the map or fleet rows |
| Honest refusals | partial | partial | partial | `TANK_CAPACITY` with on-hand/incoming (`machinery-logistics.ts:1392-1410`), `INSUFFICIENT_FUNDS` (`1421-1432`); codes untranslated (`language.ts:3-38`) |
| Shop diesel purchase | partial | partial | no | Product list `Order` sends only `productId` (`shop-dialog.tsx:158-183`) |
| Fuel history with a running balance | no | no | partial | Journal turns (`journal-panel.tsx:150-276`) and Inbox (`281-343`) hold delivery lines; no fuel ledger |
| Winter grade explained | partial | partial | no | Badge only (`power-panel.tsx:100-102`); pump premium constant (`machinery.ts:1458`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No yard depot anywhere: `TurnContext` carries machines but no fuel-tank slice (`protocol.ts:1191-1219`), and `PowerPanel`'s gauge is a fleet-wide machine-tank estimate (`power-panel.tsx:183-189`), not the 2,000 L delivery tank (`machinery.ts:1455`).
- The ladder is dead code: `fuelLadder` (`input-plan.ts:610-677`) is imported only by its test, while the market desk renders a flat input price line (`market-desk.tsx:562-590`).
- No delivery review: `Order` in the Shop sends only `productId` (`shop-dialog.tsx:170-179`), and the generic `ActionDialog` has no tank-after, tier highlight or `Max N L` button (`action-dialog.tsx:133-211`).
- The refuel tool explains tiers only in its description (`machinery-logistics.ts:831-838`); the bulk tiers (`fuel-pricing.ts:16-17`) and the elevator pump premium (`machinery.ts:1458`) never reach the UI.
- The shock is generic: `MarketEventBoard` lists market events (`market-depth.tsx:762-813`), but supply shocks are a separate engine system (`supply-shocks.ts`) and are not attached to the diesel price line; the suggestion only says "A market event is active" (`suggestions.ts:260-274`).
- Burn is aggregate, not per machine: the dossier has a percentage gauge (`equipment-desk.tsx:775-787`) and the summary estimates nights left (`equipment-desk.tsx:1526-1566`), but no L/hour, last operation or work-order burn.
- Low fuel is two layers down: tone changes at 40% and 20% (`equipment-desk.tsx:779-785`) and outage risk is office text (`power-panel.tsx:49-73`); the map and fleet rows carry no fuel chip and no `Refuel from tank` sits beside a paused operation.
- Refusals are engine-specific but UI-generic: `TANK_CAPACITY` returns capacity, on hand and incoming (`machinery-logistics.ts:1392-1410`) and `INSUFFICIENT_FUNDS` returns the gap (`1421-1432`), yet neither has a sentence in `language.ts` (`language.ts:3-38`).
- Units are inconsistent: the dryer reports gallons (`equipment-desk.tsx:1467-1475`) while the power panel reports litres (`power-panel.tsx:90-93`).
- No delivery reminder threshold, no fuel ledger with a running balance, and no machine-level `days of work left`.

## Proposed UX

- **Fuel depot card** (Office > Equipment, above `Power & outage`): a vertical gauge with `640 / 2,000 L`, a reserve line near the bottom, the current tier marker and `Days of work at current pace` labelled an estimate. Beside it: `On hand`, `Incoming` and `Reserve`.
- **Price ladder** in the delivery panel: a real table `Tier | Min litres | $/L | Fee | Total` with base, 500 L (-2%) and 1,000 L (-5%) rows, the entered volume highlighted on its row, and a footnote `Pump at the elevator: +$0.20/L`.
- **Delivery review**: `400 L · $1.42/L · delivery $35 · total $603 · tank after 1,040 / 2,000 L`, with `Fill to max (1,360 L)` when the entry overflows and a shock line `Diesel +18% until Day 190` when one is active.
- **Machine burn table**: `Machine | Fuel | L/h | Last use | Est. days left`, sorted by days left, with a `Refuel` link per row.
- **Guided Farm**: a `Fuel` card under the Machines group with the gauge and one `Buy diesel` button; a low-fuel chip on machine rows in the map selection and fleet list; the shock as a static banner above the market prices.
- **Shock banner**: `Diesel +18% · until Day 190 (12 d) · rationing max 60%`, naming the affected products in text, never colour alone.
- **Delivery reminder**: a threshold field on the depot card that posts an Inbox alert when the tank drops below it.
- **Fuel history**: deliveries and burns by day with `in`, `out` and a running balance, filterable, each delivery linked to its journal line.
- **Manual**: the same form from `More tools` -> `Machinery`, prefilled from the selected machine's tank, with a raw section for litres, source and grade.
- **Primary flow**: a machine card reads `Fuel 28%` -> open the depot -> see `640 / 2,000 L`, reserve and next tier -> enter 400 L -> the ladder highlights tier and fee -> review tank-after and total -> confirm -> the gauge rises once and cash drops once, with a journal line -> the work order shows the burn -> a shock banner appears before the next fill.
- **AI cockpit**: a fuel ledger (`Day | Event | Litres | $/L | Cash | Balance`) with tool-call ids and a decision row such as `Bought 400 L at the 500 L tier to beat the Day 190 shock`; no mascot, no "thinking".

## Data and server needs

- Add a bounded `fuel` slice to `DeskViews` (`protocol.ts:931-962`): yard litres, capacity, reserve, incoming litres, current quote, tier table, active shock (product, multiplier, expires day, rationing cap), per-machine burn and last operation.
- Project `state.supplyShocks` (already read at `observe.ts:251, 3125`) into a player-facing shock row with affected product ids and expiry, and map it onto the diesel price line.
- Project the yard tank from `yardDieselLitres`/`pendingFuelLitres` (`machinery-logistics.ts:1215-1230, 1390`) and the delivery records with unique ids.
- Expose the tier bands and pump premium as data, not prose (`fuel-pricing.ts:16-17`; `machinery.ts:1455-1458`).
- Add plain-language sentences for `TANK_FULL`, `TANK_CAPACITY`, `POWER_UNIT_REQUIRED` and `LIMIT_REACHED` (`language.ts:3-38`).
- Carry per-work-order diesel use into the work-order view so the plan queue can show expected burn.
- Stamp each delivery with the quote it settled at, so history can show `$1.42/L (shock)` and an expired quote is never reused.

## Accessibility

- The gauge states the number, the unit and a word (`Low`, `Reserve`, `Full`); the fill is redundant.
- The ladder is a real table with column and row headers and a keyboard path, not a stack of divs.
- The shock is announced as text with the percentage, expiry day and rationing cap; the ticker never scrolls under reduced motion.
- Litres and gallons follow the unit setting everywhere, including the dryer; every price shows `$ / L` or `$ / gal`.
- The burn table sorts and filters by keyboard; the low-fuel chip's accessible name includes the percentage.
- Count-ups end exactly on the settled litre and cash values and can be skipped.

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn fuel and that a tank can be refilled.
- **Likely misconception:** filling the tank is always best. The ladder must put the cheaper per-litre tier next to the cash tied up and the tank capacity, and the reserve line must show why headroom is kept.
- **First success:** plan a delivery inside the tank limit, see the tier price and fee, and confirm once.
- **Teaching order:** read the gauge and reserve -> read the ladder -> deliver within capacity -> watch a machine burn -> react to a shock.
- **Safe practice:** the delivery form previews litres, tier, fee, total and tank-after before any cash moves; nothing is ordered until confirm.

## Usability risks

- **Overfilling the tank** - prevention: the review shows tank-after and offers `Fill to max`; recovery: the `TANK_CAPACITY` refusal keeps the entry and shows capacity, on hand and incoming (`machinery-logistics.ts:1392-1410`).
- **Buying into an expiring shock price** - prevention: the banner carries the expiry day and the quote's shock state; recovery: the refreshed quote shows old and new price with the day it changed.
- **Running a machine dry mid-operation** - prevention: a low-fuel chip on machine rows and the reserve line on the gauge; recovery: `Refuel from tank` sits beside the paused operation.
- **Trust risk: the reserve percentage is an estimate** - prevention: it is labelled `(est.)` with its basis `fuel on hand / reported tank capacity` (`power-panel.tsx:148-152`); recovery: the asset table shows the exact litres and capacity behind it (`power-panel.tsx:218-255`).

## Emotional experience and pacing

- **Before:** routine maintenance with a budget eye - a chore, not a scare.
- **During:** planning around tiers, fees and a shock; a small market game with a real trade-off.
- **After:** confidence after a clean fill, or a wince when the shock lands and the next litre costs more.
- **Peak and ending:** the shock banner is the peak of urgency; the running tank balance in the history is the quiet ending. Remove the feeling of discovering an empty tank too late.

## Juice and feedback moments

- **Delivery confirmed** (level 2): the gauge rises once to the settled level and the ladder row settles; reduced motion: instant gauge and total; sound: none.
- **Shock banner appears** (level 1): a static text banner with the percentage, expiry and countdown; reduced motion: same; sound: none.
- **Machine low fuel** (level 1): the machine row shows the percentage and a refill link; reduced motion: static chip; sound: none.

## Open questions

- Should the ladder recommend a volume, or only show the tiers and let the player do the maths?
- Is a shock best taught by a banner, a price-history sparkline, or both?
- How many litres of reserve make an operation feel safe without encouraging hoarding?
- Does the depot belong under Machines or under Market in the Guided Farm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why a larger delivery is cheaper per litre and when not to buy one.
- [ ] The price ladder, fee and total are visible before confirming.
- [ ] Overfilling is refused with the maximum shown, never silently clamped.
- [ ] Machine operations draw from the tank and show their burn.
- [ ] A shock changes the quote while active and stops changing it after its end date.
- [ ] Litres and cash move exactly once per delivery.

## Core dependencies (out of scope)

- The bulk-discount rates, delivery cost, base diesel price, shock and rationing rules and per-operation burn rates are engine-owned (`fuel-pricing.ts:16-17`; `supply-shocks.ts`; `machinery-logistics.ts:1311-1363`).
- Tank capacity and the reserve are engine state; the UI must display the same numbers the engine enforces (`machinery.ts:1455`).
- Fuel price shocks belong to the market event system.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - diesel depot
- **Still open** (this report's own Gaps):
  - No yard depot anywhere: `TurnContext` carries machines but no fuel-tank slice (`protocol.ts:1191-1219`), and `PowerPanel`'s gauge is a fleet-wide machine-tank estimate (`power-panel.tsx:183-189`), not the 2,000 L delivery tank (`machinery.ts:1455`). - still open
  - The ladder is dead code: `fuelLadder` (`input-plan.ts:610-677`) is imported only by its test, while the market desk renders a flat input price line (`market-desk.tsx:562-590`). - still open
  - No delivery review: `Order` in the Shop sends only `productId` (`shop-dialog.tsx:170-179`), and the generic `ActionDialog` has no tank-after, tier highlight or `Max N L` button (`action-dialog.tsx:133-211`). - still open
  - The refuel tool explains tiers only in its description (`machinery-logistics.ts:831-838`); the bulk tiers (`fuel-pricing.ts:16-17`) and the elevator pump premium (`machinery.ts:1458`) never reach the UI. - still open
  - The shock is generic: `MarketEventBoard` lists market events (`market-depth.tsx:762-813`), but supply shocks are a separate engine system (`supply-shocks.ts`) and are not attached to the diesel price line; the suggestion only says "A market event is active" (`suggestions.ts:260-274`). - _likely addressed - verify_ (wave: "diesel depot")
  - Burn is aggregate, not per machine: the dossier has a percentage gauge (`equipment-desk.tsx:775-787`) and the summary estimates nights left (`equipment-desk.tsx:1526-1566`), but no L/hour, last operation or work-order burn. - still open
  - Low fuel is two layers down: tone changes at 40% and 20% (`equipment-desk.tsx:779-785`) and outage risk is office text (`power-panel.tsx:49-73`); the map and fleet rows carry no fuel chip and no `Refuel from tank` sits beside a paused operation. - still open
  - Refusals are engine-specific but UI-generic: `TANK_CAPACITY` returns capacity, on hand and incoming (`machinery-logistics.ts:1392-1410`) and `INSUFFICIENT_FUNDS` returns the gap (`1421-1432`), yet neither has a sentence in `language.ts` (`language.ts:3-38`). - still open
  - Units are inconsistent: the dryer reports gallons (`equipment-desk.tsx:1467-1475`) while the power panel reports litres (`power-panel.tsx:90-93`). - still open
  - No delivery reminder threshold, no fuel ledger with a running balance, and no machine-level `days of work left`. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
