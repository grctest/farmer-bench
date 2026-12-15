# Diesel - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-12-diesel.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Equipment desk's Fuel card already shows the yard tank with capacity and gauge, the quoted price with the day's market move, the bulk-tier ladder, delivery-fee lines, a headroom-bounded review with an estimated total, per-machine tanks at reserve and paused work orders with a `Refuel` button; but the ladder is static, there is no litres entry, no days-of-work estimate, no reminder, no history, and the active supply shock with its expiry is never carried onto the tank or the delivery review.

## What the prompt asks for

- A fuel depot with a tank gauge, capacity and a visible small reserve the player can see.
- Volume-tier pricing and the delivery fee as a ladder before any purchase.
- Per-operation burn on machines and work orders, so fuel is a cost the player can reason about.
- Supply shocks visible with a price or rationing banner and an expiry date.
- Honest delivery: no overfill, no free litres, no stale shock price.
- Guided Farm: `Fuel tank` card under `Machines`, `Diesel` in the Shop, a low-fuel alert on machine cards, a market ticker banner during a shock.
- Manual: `More tools` -> `Machinery` -> `Buy fuel` / `Inspect tank`, a delivery form with litres and the price ladder, a machine fuel panel.
- AI cockpit: a fuel log with deliveries, burns, shock prices and the model's decisions.
- Core loop: notice `Fuel 28%`, open the depot, plan a delivery, confirm `400 L at $1.42/L + $35 = $603`, see tank and cash move once, work, react to a shock.
- Screens: vertical gauge with reserve line and days of work, price ladder table, delivery review with `Max N L`, machine burn table, shock banner with `Until Day 190`, fuel history with a running balance.
- Feedback: before delivery price per litre, fee, total, tank after and shock state; on delivery one journal line, one gauge rise and a history row; on operations litres used and the remaining tank; on shock the banner and the new quote together, never the stale price after expiry.
- Warnings: tank near reserve, delivery would overfill, shock price ends soon.
- Progression: unlocks with the first fuel-burning machine; three tutorials; later tank expansion, a delivery calendar and a badge.
- Failure: overfill (offer the maximum and keep the form), no cash, an expired shock quote refreshed with old and new price, a dry machine with `Refuel from tank`; a rejected delivery adds no litres and posts no cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Depot card with tank gauge and capacity | yes | partial | no | Yard tank litres / capacity, low-reserve badge and `MetricGauge` (`equipment-desk.tsx:867-871`, `:886-905`); typed slice `FuelDeskView` (`protocol.ts:2917-2934`, built at `observation.ts:3360-3405` from `observe.ts:256-291`) |
| Reserve as a visible line | partial | partial | no | Per-machine `reserveL`, `usableFuelL`, `lowReserve` badges (`equipment-desk.tsx:986-1014`); the yard gauge has no reserve mark and the tank's own floor is never drawn |
| Price ladder before purchase | partial | partial | no | `Delivery ladder` lists min litres and % off with the active tier in bold (`equipment-desk.tsx:922-950`); rows carry no price per litre and no fee; tiers are engine constants (`fuel-pricing.ts:15-23`) |
| Ladder responds to entered litres | no | no | no | The active tier is computed from full headroom, not from a volume the player types (`equipment-desk.tsx:463-476`) |
| Delivery fee and total preview | yes | partial | no | Fee per litre, elevator premium and discounted estimate in the review (`equipment-desk.tsx:951-981`, math at `:477-487`); the engine settles the price (`machinery-logistics.ts:1305-1311`) |
| Overfill prevention with maximum | yes | yes | no | `Max N L · tank after N L` (`equipment-desk.tsx:963-965`); engine refusal `TANK_CAPACITY` with capacity, on hand, incoming and requested (`machinery-logistics.ts:1367-1436`, copy at `language.ts:189`) |
| Buy diesel / refuel from the card | partial | yes | no | `refuel` action with machine, litres and yard/pump source (`action-catalog.ts:1537-1542`, `action-fields.ts:1042-1053`, source options `:296-299`); the guided form asks for a machine, so a yard-only restock goes through the generic shop (`shop-dialog.tsx:81-91`) even though the handler supports it (`machinery-logistics.ts:1367-1436`) |
| Low-fuel alert on machine cards | yes | partial | no | Paused orders list machine, operation and `Refuel` (`equipment-desk.tsx:1016-1070`); machine target detail carries `fuelPct` (`action-catalog.ts:1757`) |
| Per-machine burn | partial | partial | no | Rated `L/h` from the dealer catalog joined onto machine tanks (`equipment-desk.tsx:488-499`, `:986-1014`); no last-operation use and no burn on work orders |
| Shock banner with expiry | partial | partial | partial | Input-market shocks with multiplier, rationing, categories and end day in the Market desk (`market-desk.tsx:872-907`; view `protocol.ts:2808-2821`); purchase-summary shock lines (`action-summary.ts:171-196`); the Fuel card only shows the ±¢/L move and says the split is not published (`equipment-desk.tsx:907-921`) |
| Days of work at current pace | no | no | no | The burn map exists but is never divided by tank litres into a days-of-work estimate |
| Delivery reminder threshold | no | no | no | No reminder input on the card or in `action-fields.ts` |
| Fuel history with running balance | no | no | no | No delivery/burn history; the journal has entries but no fuel view |
| Dry-machine recovery | yes | yes | no | `Refuel` beside the paused order (`equipment-desk.tsx:1016-1070`); paused reason mapped in `machine-dossier.ts:565-566` |
| AI fuel log and decisions | no | no | partial | `refuel` has no domain mapping in `decision-trace.ts:60-110`, so it falls to `other`; the trace shows tool names and error codes only |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The ladder is a static legend: no litres field exists on the Fuel card, so tier, fee and total never update from a volume the player is actually considering (`equipment-desk.tsx:463-476`, `:922-950`).
- No days-of-work estimate even though rated burn is already joined per machine (`equipment-desk.tsx:488-499`).
- The yard gauge has no reserve line; reserve is only a per-machine badge count (`equipment-desk.tsx:880-884`).
- The active shock is not on the Fuel card: the card shows the day's ±¢/L move and an explicit "the supply-shock and macro split behind the move is not published" (`equipment-desk.tsx:907-921`), while the shock row itself lives one tab away (`market-desk.tsx:872-907`).
- The delivery review does not apply a rationing cap and does not say whether a shock is active or when it expires (`equipment-desk.tsx:951-981`).
- A yard-only top-up is unreachable from the guided fuel card because the refuel form requires a machine (`action-fields.ts:1042-1053`).
- No reminder threshold, so the first warning is a machine already at reserve.
- No fuel history: deliveries, burns and shock prices cannot be reconciled with the running balance.
- Machine burn is a catalog rating only; the last operation's actual litres are not shown.
- The AI trace does not group `refuel` under machinery, let alone record the tier or shock considered (`decision-trace.ts:60-110`).

## Proposed UX

- **Fuel card, one depot:** header `Yard tank 640 / 1000 L`, quote `$1.42/L` with the move, a small shock chip when one is active; below it a vertical gauge with litre ticks, the reserve line near the floor, the current tier bracket, and `Days of work at current pace: 9 (est.)` derived from rated burn.
- **Plan a delivery (inline, no separate dialog):** a litres field with stepper and chips `100 / 400 / Fill`, bounded to the headroom; the ladder becomes a live table - tier, minimum litres, price per litre, delivery fee, total - with the entered volume's row highlighted and the discount named in words.
- **Review strip before Confirm:** `400 L · 2% tier · $1.36/L + $0.15/L delivery · $604.00 (est.) · tank 640 -> 1000 L · cash after $12,340`. The total stays labelled estimate; the receipt shows the settled charge.
- **Confirm** opens the existing `refuel` action prefilled with litres and source, so there is still one commit path and one settlement; the engine refusal keeps the form filled and offers the maximum.
- **Shock banner on the card:** `Diesel +18% - until day 190 (12 days)` or `Rationing: max 60% of a usual delivery`, with the quote beside it; the review's maximum becomes the rationed maximum while it lasts.
- **Machine burn table:** machine, tank, usable, reserve, rated `L/h`, last operation litres, and a `Refuel` verb per row.
- **Fuel history:** day, kind (delivery / burn / shock), machine or delivery id, litres, price, running balance; the delivery id opens the journal entry.
- **Reminder:** `Remind me below N L` writes an Inbox alert through the existing automation reminder path.
- **AI cockpit:** a `Fuel` group in the decision trace listing each `refuel` call with litres, source, tier and the active shock, plus deliveries and burns as rows with their settled amounts.

## Data and server needs

- `FuelDeskView` already carries yard diesel, capacity, quote, delivery fee, elevator premium, bulk tiers, low-reserve count and per-machine tanks (`protocol.ts:2917-2934`); the live ladder needs only the entered volume computed client-side with the published tier table (`fuel-pricing.ts:15-23`).
- Days of work needs machine hours or observed burn; the catalog `fuelLPerHour` is a rating, so the estimate must be labelled until a per-machine last-use figure is projected.
- The active shock is already projected as `SupplyShockView` (`protocol.ts:2808-2821`); the Fuel card only needs to read it and the review to apply `rationingPct`.
- A fuel history slice should come from journal postings plus scheduled fuel deliveries (`scheduled` rows in `observe.ts:329`), keyed by the delivery id the handler already mints (`machinery-logistics.ts:1291-1360`).
- A reminder threshold needs one persisted preference or a rule in the automation engine.
- The guided refuel form needs the machine target optional so the yard branch (`machinery-logistics.ts:1367-1436`) is reachable.
- `decision-trace.ts` needs a `refuel` mapping to equipment and a fuel group that reads the shock projection.

## Accessibility

- The gauge keeps a numeric value, the unit `L`, and a text status (`Reserve`, `Low`, `Full`), never colour alone.
- The ladder is a real table with headers, a caption and keyboard navigation; the active row is marked `this fill` in text, not only weight or colour.
- The litres control pairs a numeric input with the stepper and chips; every target is 44 px at 360 px.
- The shock banner is a static text banner with percent, expiry day and countdown; it is announced through `role="status"` (the move already uses `role="alert"` above 10¢, `equipment-desk.tsx:907-921`).
- Money shows `$` with cents and volumes `L` (or `gal` per setting) everywhere, including history and receipts.
- Reduced motion makes the gauge jump to its final value and stops any ticker scroll; the numbers are identical.
- Escape closes the delivery form with a discard guard when litres are entered, and focus returns to the Fuel card.

## Player mental model and learnability

- **Prerequisites:** the student knows machines burn fuel and that a tank can be refilled.
- **Likely misconception:** filling the tank is always best. The ladder must show the cheaper per-litre tier beside the cash tied up and the tank capacity, so the trade-off is visible in one glance.
- **First success:** plan a delivery inside the tank limit, see the tier price, fee and total, and confirm once.
- **Teaching order:** read the gauge and reserve -> read the ladder -> deliver within capacity -> watch a machine burn -> react to a shock.
- **Safe practice:** the delivery form previews litres, tier, fee, total and tank after before any cash moves, and a refused delivery keeps every entry.

## Usability risks

- **Overfilling the tank** - prevention: the review shows tank after and a `Max N L` button; recovery: the refusal offers the maximum and keeps the entry (`machinery-logistics.ts:1367-1436`).
- **Buying into an expiring shock price** - prevention: every quote during a shock carries `until Day 190`; recovery: the refreshed quote shows the old and the new price together.
- **Running a machine dry mid-operation** - prevention: a low-fuel chip on the machine row, the reserve line on the gauge and the `Days of work: 0` in words; recovery: `Refuel` sits beside the paused order (`equipment-desk.tsx:1016-1070`).
- **Trust risk: the estimated total versus the settled charge** - prevention: the review total is labelled `(est.)` with the tier it assumes; recovery: the receipt reconciles litres and dollars once.

## Emotional experience and pacing

- **Before:** routine maintenance with a budget eye.
- **During:** planning around tiers, fees and a shock - a small market game.
- **After:** confidence, or a wince when the shock ends and the price moves.
- **Peak and ending:** the shock banner is the peak of urgency; the running balance in history is the quiet ending.
- **Feeling to remove:** the nagging doubt about whether the tank will last the next operation.

## Juice and feedback moments

- **Delivery confirmed** (level 2): the gauge rises once to the settled value and the ladder row settles; reduced motion: instant gauge; sound: none.
- **Shock banner** (level 1): a static text banner with the percent, expiry and countdown; reduced motion: same; sound: none.
- **Machine low fuel** (level 1): the machine row shows the percentage and a refill link; reduced motion: same; sound: none.

## Open questions

- Should the ladder recommend a volume, or only show the tiers and let the player choose?
- Is a shock best taught by a banner, a price-history sparkline, or both?
- How many litres of reserve make an operation feel safe without encouraging hoarding?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why a larger delivery is cheaper per litre and when not to buy one.
- [ ] The price ladder, fee and total are visible and update from the entered litres before confirming.
- [ ] Overfilling is refused with the maximum shown, never silently clamped.
- [ ] Machine operations draw from the tank and show their burn.
- [ ] A shock changes the quote while active and stops changing it after its end date, with the old and new price shown together.
- [ ] Litres and cash move exactly once per delivery.
- [ ] A delivery ends in a receipt with the settled total, tank before -> after and cash before -> after.

## Core dependencies (out of scope)

- The bulk-discount rates, delivery cost, base diesel price, shock and rationing rules and per-operation burn rates are engine-owned (`fuel-pricing.ts:15-55`, `supply-shocks.ts`).
- Tank capacity and the reserve are engine state; the UI must display the same numbers the engine enforces (`observe.ts:256-291`).
- Fuel price shocks belong to the market event system; the UI can only label what it publishes.
- Observed machine burn and a fuel-history projection need engine or server support beyond the catalog rating.
