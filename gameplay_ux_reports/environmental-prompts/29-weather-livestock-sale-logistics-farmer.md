# Weather livestock sale logistics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the level of raw ingredients, not the experience. The Weather strip gives a labelled 7-day forecast with an "estimate · seeded" heading and per-day uncertainty bands (`src/_astro/src/components/game/weather-strip.tsx:172-184`), and the Market desk has a Saleable-lots table and a Settlement-receipt board with a "Copy receipt" action (`src/_astro/src/components/game/market-depth.tsx:244-323`, `:856-925`). However, those sale surfaces are grain-oriented (crop, grade, moisture, haircut) — there is no livestock pickup card, no pickup-risk strip mapping weather to a truck day, no ship-early or reschedule dialog, and no cause-labelled discount rows on a livestock ticket. The herd's Sell tab shows only a sale gate and a generic cull-quote record list (`src/_astro/src/components/game/animals-desk.tsx:2116-2129`).

## What the prompt asks for

- A market card showing next pickup day, weather band, sale-ready animals by species/weight and channel terms.
- A 7-day pickup risk strip with a forecast label and risk words (clear / at risk / likely miss).
- A sale wizard with species, lot, channel and quantity pickers and a net preview showing every discount before confirm.
- Cause-labelled discount rows (heat shrink, rain delay, quality) on both preview and settled ticket.
- Ship-early and reschedule dialogs with early fee, holding cost and both dates' risk side by side.
- A missed-pickup explanation in plain words with a one-click reschedule.
- Real inventory/cash mutation with a receipt that matches the preview row for row.
- Work-order view of hauling/loading with crew, vehicle and scheduled/in-transit/settled state.
- Season recap separating weather-timed sales from missed pickups.
- Reusable pickers (no lot/channel ids), 360 px layout, 44 px targets, named risk status and axe-clean behaviour.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weather forecast with uncertainty | yes | partial | partial | 7-day outlook with tMax/tMin/precip, band and "est." label (`src/_astro/src/components/game/weather-strip.tsx:43-68`, `:172-184`) |
| Sale-ready animals by species/weight | partial | partial | no | Herd board shows species/head, batch panel shows avg weight and market readiness (`src/_astro/src/components/game/animals-desk.tsx:3031-3080`, `:1341-1385`) |
| Pickup card with pickup day + weather band | no | no | no | No pickup concept in the weather strip; only spray/harvest/outdoor work windows (`weather-strip.tsx:154-170`) |
| 7-day pickup risk strip with forecast label | no | no | no | Outlook days carry temperature/precip, not pickup risk (`weather-strip.tsx:176-180`) |
| Sale wizard with net + discount preview | partial | partial | no | Grain sale wizard exists; saleable lots show grade/moisture/haircut, not weather discounts (`src/_astro/src/components/game/market-desk.tsx:38`, `src/_astro/src/components/game/market-depth.tsx:292-323`) |
| Cause-labelled discount rows | no | partial | no | Haircut is a single rate; settlement receipt shows net and lot id, no causes (`market-depth.tsx:405`, `:877-909`) |
| Ship early / reschedule with costs | no | no | no | No reschedule verb; market actions are sell/settle/ticket (`market-desk.tsx:54-57`) |
| Missed pickup cause + reschedule | no | no | no | No pickup outcome copy; sale blocks use withdrawal/quarantine reasons (`src/_astro/src/game/herd-plan.ts:732-749`) |
| Sale gate / blocked sale reason | partial | partial | no | SaleGateBanner and minerals sale gate show allowed/blocked with a code (`animals-desk.tsx:1998-2002`, `:930-947`) |
| Settled receipt inspirable in journal | yes | partial | partial | Settlement receipts board with Copy receipt, though grain-oriented (`market-depth.tsx:856-925`) |
| Hauling/loading work-order state | partial | partial | partial | Herd work card lists sessions/day/cost; work orders desk holds phases (`animals-desk.tsx:101-189`) |
| Season recap of timed vs missed sales | no | no | no | Recap has no pickup or livestock-sale block (`src/_astro/src/game/season-recap.ts:965-999`, `:393-453`) |
| Pickers, no raw ids | partial | partial | no | Desk lists print `lotId`/`herdId` in monospace (`market-depth.tsx:322-323`; `animals-desk.tsx:3049-3051`) |
| Empty states | yes | partial | no | "No saleable lots in storage" and "No animals sale-ready" patterns exist (`market-depth.tsx:265-266`; `animals-desk.tsx:2866-2901`) |

## Gaps

- **No pickup surface.** The weather strip's work-window row covers only spray, harvest and outdoor, and explicitly says "the engine publishes no future-day verdict" (`weather-strip.tsx:154-169`). No truck day or pickup risk exists.
- **Saleable lots are crop lots.** The table headings are Lot / Crop / Qty / Grade / Net/unit / Haircut / Moisture (`market-depth.tsx:292-323`); a livestock lot cannot be read as weight-and-quality here.
- **Discount causes are absent.** A single `gradeDiscountRate` haircut is shown (`market-depth.tsx:405`); there is no heat-shrink, rain-delay or quality line.
- **Receipts do not reconcile row by row.** The receipt board shows ticket id, net, lot and day with a copy button, not the preview's line items (`market-depth.tsx:877-909`).
- **Herd Sell tab is thin.** It contains a sale gate, a minerals panel and a cull-quote list of linked records (`animals-desk.tsx:2116-2129`; `src/_astro/src/game/herd-plan.ts:695-700`).
- **No reschedule/ship-early controls.** Market verb regex has no reschedule term (`market-desk.tsx:54-57`); sale verbs are generic (`src/_astro/src/game/action-catalog.ts`).
- **AI trace has no apiary/animals sale grouping.** `domainOfTool` maps `sell_` to market but no livestock-sale or apiary tool sits in a dedicated domain (`src/_astro/src/game/decision-trace.ts:5-103`).
- **No season timing comparison.** Enterprise recap counts head and product units only (`src/_astro/src/game/season-recap.ts:965-999`).

## Proposed UX

- **Market desk > Pickup card.** A `StatusCard` per upcoming pickup: day, weather band, sale-ready lots by species and kg, channel terms in short form, and a risk word labelled "forecast". Reuse the existing `WeatherStrip` day cells for the band so there is one weather source.
- **Pickup risk strip.** Seven buttons (one per day) with clear / at risk / likely miss, uncertainty hatch for forecast days and solid fill for settled days. Hover is never the only detail path — each cell opens the same detail drawer.
- **Sale wizard.** Reuse the **action dialog** with species, lot, channel and quantity pickers; Review opens with every discount row expanded ("heat shrink", "rain delay", "quality"), net figure, pickup-day weather band and a confirm button naming the net it will post. The player cannot confirm while a row is collapsed.
- **Reschedule and ship-early dialogs.** Old date vs new date with both risk labels, holding cost, early fee and expected discount change; confirm stays disabled until a new date is chosen. Receipts keep both dates and the cost.
- **Missed-pickup state.** "The pickup was missed: the road was impassable after 40 mm of rain. The next slot is in 3 days." with an inline **Reschedule** button and the holding cost shown.
- **Ticket.** Gross weight, price per kg/head, each discount with cause and amount, net — identical rows in preview and receipt. Reuse **SettlementReceiptBoard** styling but with livestock rows.
- **Primary flow.** Notice pickup risk → compare net → confirm/ship early/reschedule → see settled ticket → plan next sale from the recap and terms board.
- **Empty state.** "No animals are sale-ready. The pickup card appears when a lot is ready."

## Data and server needs

- A typed pickup projection: lot/species, sale-ready weight and quality, channel, scheduled day, weather band per day, outcome (clear/at risk/missed) and reason.
- Itemized discount rows with cause, amount and whether the value is a forecast estimate or a settled figure.
- Reschedule metadata: holding cost per day, early fee, next available slot, and risk on both dates.
- Work-order state: scheduled / in transit / settled with crew and vehicle names.
- Server types: desk slices are largely `unknown` at the wire (`src/_elysia/app/src/protocol.ts:2742`), so a typed `sales.pickups` view is needed before the UI can rely on field names.
- Redaction: neighbour/buyer contacts and contract ids stay behind the desk; show channel names and terms, not raw ids.

## Accessibility

- Keyboard path: market card → wizard → ticket → confirm, focus returned to card; the existing market list already scrolls focused rows into view (`src/_astro/src/components/game/market-depth.tsx:261-287`).
- Risk and discount words with icons, never red alone; "est." and uncertainty hatch carry the word "forecast" (`weather-strip.tsx:59-65`).
- Weight kg, price/kg and net currency with tabular figures; estimates visibly labelled.
- Reduced motion: risk strips and counts snap to final values; decorative dust/rain off by default.
- 360 px: pickup strip and ticket rows wrap or scroll vertically, no horizontal overflow; Confirm/Reschedule/Ship early 44 px; axe-clean with wizard open.

## Player mental model and learnability

- **Prerequisites:** animals are sold by weight and quality, a truck must come, weather can stop it.
- **Likely misconception:** the posted price is what gets paid. The cause-labelled ticket is the correction.
- **First success:** timing a sale before a rain day and seeing the net hold with no delay discount.
- **Teaching order:** pickup schedule → weather risk → net preview → discounts → reschedule, by doing through one sale.
- **Safe practice:** Practice mode; sale previewed and cancellable, reschedule reversible until the new date.

## Usability risks

- **Sale confirmed without discount visible** - prevention: net and every row appear before confirm; recovery: receipt keeps the rows.
- **Reschedule lands on a worse day** - prevention: both days' risks side by side; recovery: second reschedule one click.
- **Pickup risk read as certainty** - prevention: risk word carries "forecast" plus a band; recovery: 7-day strip shows alternatives.
- **Trust risk: preview net read as settled price** - prevention: values labeled estimates until the ticket; recovery: ticket reconciles row by row.
- **Channel disabled with no reason** - prevention: "does not accept this species" or "no pickup this week" on the row; recovery: filtered list with reason visible.
- **Herd projection disagrees with observation** - prevention: one source per number with a label; recovery: discrepancy explained in detail.

## Emotional experience and pacing

- **Before:** anticipation — a lot is ready and the market is open.
- **During:** focused judgement comparing net, weather and date.
- **After:** satisfaction when the ticket matches; sober acceptance when weather took a bite.
- **Peak and ending:** the first fully understood sale; the ending is the season total. Remove suspicion — no unexplained deduction.

## Juice and feedback moments

- **Pickup risk updates** (level 1): risk word changes with forecast label; reduced motion: text changes in place; sound: none.
- **Ticket settles** (level 2): net counts to final, discount rows settle in order; reduced motion: final numbers; sound: soft coin, opt-in.
- **Truck arrives** (level 2): card flips scheduled → in transit with crew named; reduced motion: static badge; sound: distant engine, opt-in.
- **Season settles** (level 3, milestone): timed vs missed totals, once; reduced motion: static recap; sound: warm chime, opt-in.

## Open questions

- Should each pickup day show a price range, or only risk words?
- How many discount rows can a beginner read before the ticket becomes noise?
- Is a missed pickup an event with a story or a pure outcome?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pickup card shows each pickup day's weather risk as a labeled forecast.
- [ ] Sale preview shows net and every discount with cause before confirm.
- [ ] Missed pickup explains its cause and offers reschedule with cost.
- [ ] Receipt matches preview row for row.
- [ ] Species, lot, channel, quantity and date are pickers; no ids as labels.
- [ ] Market desk and wizard have no horizontal overflow at 360 px, 44 px targets, axe-clean.

## Core dependencies (out of scope)

- Pickup outcome rules, weather sensitivity, weight/quality discounts and sale settlement are engine-owned; the UI displays them.
- Inventory mutation and revenue settlement are engine authority.
- Weather generation decides rain and heat; the UI attributes pickup risk to it.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
