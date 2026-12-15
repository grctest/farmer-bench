# Fish pond aquaculture - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-10-fish-pond.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Turn water and feed into fish: stock a pond, keep it clean and full, wait out the season, and bring in a graded harvest - the calmest, most patient production loop on the farm.

## Goals

- Teach the pond as an enterprise, not an animal: ponds, acres, fingerlings, feed and water.
- Make water the limiting resource: every pond needs its daily acre-foot of flow, and a shortfall is felt in growth and survival.
- Show the season window: stocking, growing and harvest must fit between the pond season's start and end days.
- Make harvest timing a real decision: too early is light fish, too late is mortality and feed cost.
- Show grades matter: harvest health picks A/B/C and the price multiplier.

## Where it appears

- **Guided Farm:** an Aquaculture card on the map with pond count and total fish; a Pond detail screen; a season band widget; harvest-ready suggestions.
- **Manual:** enterprise tools (`buildFishPond`, `stockFishPond`, `careForFishPond`, harvest work order, `harvestFishPond`, `sellFish`) in the More Tools index.
- **AI cockpit:** the model's build/stock/harvest/sell calls, the work order it created, and the pond outcome.

## Core loop

1. **Notice** the pond strip: acres, fish, days grown of 120, water status, season days left, harvest-ready chip.
2. **Choose** - build a pond, stock fingerlings, feed and care, book a harvest work order, harvest, sell.
3. **Confirm** with a preview: pond capital, fingerling and feed cost, expected lb at harvest, grade band, sale value.
4. **See** the harvest into fish inventory and the graded sale settlement.
5. **Plan** the next stocking before the season closes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build pond | Aquaculture > "Build pond" | Acres (max 20 ponds) | Charges pond capital per acre and adds a pond to NAV |
| Stock fingerlings | Pond card | Count (max 500/acre) | Charges per fingerling; over-stocking is refused |
| Feed fish | Pond > Feed tab | Feed | Charges feed per fingerling and drives growth |
| Care for pond | Pond card or chore | - | Charges care cost, checks water and health |
| Book harvest work order | Pond > Harvest tab | Date/window | Queues the harvest with a worker/equipment requirement |
| Harvest | Work order card | - | Moves fish into inventory with a persisted grade |
| Sell fish | Inventory > Fish lot | Lots, buyer | Pays per lb times the grade multiplier |

- **Control notes:** pond size is bounded in acres (default 1) with the per-acre capital updating live; fingerling count is bounded per acre (max 500) and the form shows the pond's limit against its size; the harvest work-order date is a bounded day picker inside the season window; lots and buyers are pickers, never ids.

## Screens and panels

- **Pond header:** acres, fingerlings/fish, day of growth, average lb, water delivered vs required, health, season chip.
- **Season band:** a horizontal year bar with the pond season window shaded and today's marker; out-of-season actions are disabled with a reason.
- **Water:** a daily gauge (L/acre/day delivered vs required) with a drought-severity note and a source link.
- **Feed:** feed purchased / applied, cost, expected final weight.
- **Harvest:** readiness meter, expected lb/fingerling, grade forecast (A/B/C from health), work-order status.
- **Fish market:** lot cards with lb, grade, multiplier and unit price. The price shown is the catalog-authoritative one; a stale lower price must never appear silently.
- **Empty state:** "No ponds yet. A pond costs X¢/acre and needs a reliable water source."

## Feedback and consequences

- **Before commitment:** pond capital, fingerling and feed cost, water requirement, expected harvest value range.
- **After commitment:** growth check-ins, water warnings, harvest result ("1,240 lb, grade B, 1.0x"), sale settlement, journal lines.
- **Warnings:** water shortfall, drought, season ending, overstocking, underfeeding, harvest work order missing, mortality rising, 21st pond.
- **Low-grade fish:** the UI explains the 0.85 multiplier path and any diversion/rejection, and never mints cash for unsellable fish.
- **The deal before the button:** stocking and harvest dialogs show cash before -> after, feed cost to date, the water requirement and the expected lb band labelled an estimate; the sale shows the catalog price the settlement will use.
- **Receipt in the dialog:** harvest ends on a receipt (lb, grade, multiplier) and the sale on a settlement receipt (price, multiplier, net), each with a next action, not a toast.

## Progression and unlocks

- **New player:** "Build your first pond" -> "Stock and feed" -> "Harvest and sell fish".
- **Mid game:** the harvest work order and grade forecast unlock after the first harvest; multiple ponds appear.
- **Later:** water-source upgrades, pond comparison and the AI cockpit aquaculture view unlock with scale.

## Failure and recovery

- "You can have at most 20 ponds." -> "Manage ponds".
- "This pond is stocked above 500 fingerlings per acre." -> "Adjust stock".
- "There is no water available today; fish growth and survival suffer." -> "Check water source".
- "Harvest is out of season." -> "See season window".
- "No harvest work order is active for this pond." -> "Book harvest".
- "Fish died before harvest; the lot is smaller." -> "View loss".

## Workers and automation

- Pond care, feeding and harvest are work orders; the crew panel shows worker and equipment coverage for the harvest.
- Feeding and water checks can be supported by automation where available; the pond screen shows what is covered.
- AI mode: the cockpit shows stock/harvest timing decisions and the mortality they incurred.

## Accessibility and comfort

- Keyboard path map -> aquaculture -> pond -> action; harvest dialog traps focus.
- Water status uses text + gauge, never color alone.
- lb, ¢ and days use tabular figures with units.
- The season band has a text equivalent ("day 184: inside the season, 146 days left").
- Reduced motion disables the water animation.
- At 360 px the season band and water gauge fall back to their text equivalents in one column with no horizontal overflow; harvest and stock controls are 44 px targets.
- Axe is clean for serious/critical issues on the pond screen and the harvest dialog; "out of season" is in the disabled action's accessible name, not just a grey look.

## Player mental model and learnability

- **Prerequisites:** the student knows fish grow in water, need feed and are harvested and sold by weight.
- **Likely misconception:** a pond is just a container. Water flow, season and a harvest work order all gate the enterprise, so the pond header must show water delivered versus required every day.
- **First success:** build one pond, stock fingerlings and watch average lb rise across the 120-day grow-out.
- **Teaching order:** build and stock, daily water and feed, the season window, booking the harvest work order, harvesting and selling.
- **Safe practice:** the "Build -> Stock and feed -> Harvest and sell" guided chain before a second pond or water-source upgrades appear.

## Usability risks

- **Harvesting without a work order** - prevention: the harvest tab shows the work-order status and the harvest action is disabled without one; recovery: "Book harvest" is one click from the error.
- **Stocking past 500 fingerlings per acre** - prevention: the stock form shows the per-acre limit against the pond size; recovery: "Adjust stock" keeps the entered count.
- **Ignoring the season window** - prevention: the season band shades the window and disables out-of-season actions with a reason; recovery: the band shows days left and the next valid date.
- **Trusting a stale fish price** - prevention: the lot card shows only the catalog-authoritative price; recovery: the settlement is the same number the player saw.
- **A missing water reading read as zero delivered** - prevention: "no reading today" is distinct from 0 L and the gauge keeps the last reading with its date; recovery: the water source link explains the gap.
- **Harvesting one click while out of season** - prevention: the harvest action is disabled with the season reason and the next valid date; recovery: "See season window" from the disabled control.

## Emotional experience and pacing

- **Before:** calm project ownership - water waiting for purpose.
- **During:** patient tending with a low hum of water-worry in dry spells.
- **After:** a graded harvest that feels earned by months of small care.
- **Peak and ending:** the harvest haul is the peak; the graded sale is the ending. Remove boredom - the season band and growth check-ins should mark time visibly.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings shimmer into the pond and the count posts; reduced motion: count update; sound: none.
- **Harvest** (level 3): the net fills and the lb counts to the final weight with the grade stamp; reduced motion: final lot values; sound: splash, opt-in.
- **Water shortfall** (level 1): the daily gauge drops below required with a drought note; reduced motion: same; sound: none.
- **Fish sale** (level 2): the lot card applies the grade multiplier and the unit price; reduced motion: final figures; sound: none.

## Open questions

- Is a 120-day grow-out too passive, or do water events keep it interesting?
- Does the grade-from-health rule read as fair when the player only sees the multiplier at harvest?
- Should early harvest ever be right, or is it always a mistake to teach patience?

## Acceptance criteria

- [ ] A student can build, stock, feed, harvest and sell without reading JSON or a tool name.
- [ ] Building, stocking, harvesting and selling show a preview and confirmation.
- [ ] Harvests and sales appear in the journal/inbox and are inspectable.
- [ ] The season window gates stocking, harvest and sale with a plain reason.
- [ ] The water requirement is visible daily and a shortfall affects the pond.
- [ ] Harvest requires an active work order and the UI explains how to book one.
- [ ] Grade and multiplier are shown from pond health at harvest, not chosen by the player.
- [ ] Low-grade or unsellable fish have an explained path and no cash mint.
- [ ] Early and late harvest consequences are explained before the player commits.
- [ ] Mortality is visible before harvest.
- [ ] A second pond cycle is possible.
- [ ] Every number (acres, fingerlings, lb, days) is bounded, unit-labelled and defaulted; harvest weight and grade are labelled estimates until the harvest posts.
- [ ] Stock, harvest and sale dialogs show current state (water, season, work order) next to the choice and cash before -> after before commitment.
- [ ] Harvest and sale end on an in-dialog receipt and also post to the journal/inbox.
- [ ] The fish price on the lot card is the same authoritative number the settlement uses; a stale price is never shown silently.
- [ ] A test would fail if harvest became possible without an active work order or if the season window stopped gating the actions.

## Core dependencies (out of scope)

- Growth, mortality, grade thresholds, water demand and drought severity are engine calibration.
- Fish prices and grade multipliers are catalog/engine truth.
- Water rights, well capacity and drought come from the water and weather systems.
- Harvest work-order resource binding is a scheduler/worker system detail.
