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

## Core dependencies (out of scope)

- Growth, mortality, grade thresholds, water demand and drought severity are engine calibration.
- Fish prices and grade multipliers are catalog/engine truth.
- Water rights, well capacity and drought come from the water and weather systems.
- Harvest work-order resource binding is a scheduler/worker system detail.
