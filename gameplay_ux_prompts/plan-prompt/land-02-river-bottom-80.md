# River bottom 80 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-02-river-bottom-80.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is the best dirt on the river - deep, dark A-class soil that can grow anything - when it is not underwater. You weigh the premium price against the spring floods, put in tile, pick crops that can take a wet year, and decide whether you are smart or just lucky.

## Goals

- Make the flood-risk trade-off central: high-value A ground with a real chance of waterlogging and storm damage.
- Show what protects the field: tile drainage, the waterway and the outlet, with honest condition and repair.
- Let the player choose crops and timing around flood risk rather than discovering it after planting.
- Keep tenure and economics honest: the premium price, rent, closing costs and capital gain.
- Make zones and crop history matter on a field with variable wet spots.

## Where it appears

- **Guided Farm:** river-bottom parcel card with a `Flood risk` chip; `Standing water` alert after storms; drainage panel; zone map; auction board; sale quote.
- **Manual:** `More tools` -> `Land` for parcel actions; `Water` for tile, outlet and repair; field drawer tabs.
- **AI cockpit:** a land view with flood alerts, drainage repairs and the model's decisions.

## Core loop

1. **Inspect** - the parcel card shows `80 ac - A soil - Flood risk - $5,200/ac`, and the field drawer shows a wet zone.
2. **Secure** - lease or buy it; the quote shows rent or down payment, closing costs and the mortgage.
3. **Protect** - install tile if absent, inspect the outlet, and repair a blowout when a storm damages it.
4. **Plant** - choose a crop and planting window that tolerate a wet spring; the field card warns when trafficability is poor.
5. **Watch** - a storm alert arrives; the drainage panel shows the water and the damage.
6. **Decide** - repair and replant, or take the loss; at sale the capital gain reflects what the land became.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View parcel | Farm map / Holdings | - | Acres, A soil, flood risk, price, tenure |
| Lease or buy | Parcel card | Offer / down payment | Opens a lease or purchase with costs |
| Install tile | Field -> Water | Acres, confirm | Raises drainage capacity |
| Inspect outlet | Field -> Drainage | - | Mode, blocked state, condition |
| Repair blowout | Drainage alert | Confirm | Restores the tile after a storm |
| Set zones | Field -> Zones | 1-6 zones | Per-zone yield potential and history |
| Bid at auction | Auction board | Bid per acre | Competes against neighbours |
| Sell parcel | Parcel card | Confirm | Net cash, lien release, capital gain |

- **Tile and repair inputs:** acres bounded to the un-drained field acres, defaulted to the wettest zone, and a confirm that previews the capacity change in `mm/day` before the cost commits.
- **Zone count:** a 1-6 stepper with a live acres total; the zone editor is a keyboard table and the map is never the only editor.
- **Pickers over ids:** parcels are chosen by name and acres from the board, and the outlet mode is a select of the modes the engine supports, not free text.

## Screens and panels

- **Parcel card:** acres, soil class (`A`), `Flood risk`, `Acquirable or leased`, market value, mortgage, tenure.
- **Flood brief:** the field's low spots on a small map, the waterway, the drainage capacity, the last flood day and the next storm outlook from the weather panel.
- **Drainage panel:** tile status, spacing and depth summary, outlet mode, condition, blowout history and `Repair`.
- **Zone map:** up to six zones with acres, yield potential and a history note per zone.
- **History tab:** the last four seasons with crop, yield and a wet-year flag.
- **Auction row:** reserve per acre, A-soil rent multiplier, neighbour bids, closes on Day N.
- **Purchase and sale quotes:** price, closing costs, down payment, mortgage; on sale the lien, net cash and capital gain.

## Feedback and consequences

- **Before buying:** total cost, closing costs, down payment, monthly payment and the flood-risk explanation.
- **Before planting:** trafficability, standing water and the window.
- **After a storm:** a damage alert with the affected acres, the cost to repair and the yield risk if ignored.
- **Warnings:** `Field waterlogged - work will compact soil`, `Tile blowout on 12 acres`, `Bid below reserve`, `Flood risk priced into rent`.
- **At sale:** a summary of price paid, improvements, revenue and capital gain.

- **In-dialog receipt:** tile installation and blowout repair end in a receipt with acres, the capacity before -> after in `mm/day` and the cost; lease, purchase and sale end in receipts with cash, lien and capital gain.
- **Deal before commitment:** the purchase quote carries the flood-risk explanation and the wet-year history beside the price; the tile confirm shows the capacity gain and cost before it posts.
- **Flood honesty:** the `Flood risk` chip is a labelled statement of what the engine knows (probability or history), never a vague blue tint, and `Standing water` is stated with the affected acres.

## Progression and unlocks

- Unlocks when the parcel appears on the market or the `Water on the land` tutorial runs.
- Tutorial 1: read the flood-risk brief. Tutorial 2: repair a blowout. Tutorial 3: compare a wet-year crop with a dry-year one.
- Later layers: controlled drainage, crop insurance, zone-specific planting and a flood-season plan.

## Failure and recovery

- `Standing water - the field is not trafficable.` Suggests waiting, improving drainage or choosing another field.
- `The tile is blown out.` Shows the damaged acres and the repair cost.
- `Your bid is below the reserve.` Shows the reserve.
- `The lien must be released before sale.` Links to the mortgage.
- A rejected action changes no water, cash or ownership.

## Workers and automation

- Tile and repair work run as work orders with a crew and machine.
- Automation can alert `Storm damage detected` and `Outlet blocked`; repair stays a decision.
- In AI mode the cockpit shows the model's drainage and crop decisions with the flood risk it read.

## Accessibility and comfort

- Flood risk is text plus an icon, not just a blue tint.
- Water and drainage values carry numbers and units (mm, mm/day, acres).
- The zone map has a table equivalent with acres and yield potential.
- Auction and holdings tables are keyboard-navigable.
- Reduced motion keeps water overlays static.

- Keyboard path: parcel card -> drainage panel -> tile or repair confirm -> receipt -> focus returns to the panel; the zone map is editable from its table without dragging.
- At 360 px the flood brief, drainage panel and auction row stack with no horizontal overflow, the repair and bid controls keep 44 px targets, axe is clean for serious/critical, and the `Flood risk` chip's accessible name is the full text, not the icon alone.

## Player mental model and learnability

- **Prerequisites:** the student knows soil classes exist, that water drains through tile, and that crops need trafficable ground.
- **Likely misconception:** the best soil is the safest buy. The parcel card must put `A soil` and `Flood risk` together, and the flood brief must show the low spots before purchase.
- **First success:** inspect the flood brief, see the wet zone, and repair a tile blowout so the drainage panel shows the water gone.
- **Teaching order:** read the flood brief, lease or buy, protect drainage, choose a wet-tolerant crop and window, handle storm damage, decide at sale.
- **Safe practice:** the drainage panel and the zone map can be inspected before any lease or purchase.

## Usability risks

- **Planting into a waterlogged field** - prevention: trafficability and standing water show before planting and warn about compaction; recovery: the field suggests waiting, improving drainage or another field.
- **Ignoring a blowout until harvest** - prevention: the storm alert names the damaged acres and the repair cost; recovery: the drainage alert offers `Repair` with the yield risk of waiting.
- **Overpaying on a wet-year dream** - prevention: the purchase quote includes the flood-risk explanation and the wet-year history; recovery: the sale summary shows the capital gain against what was actually made.
- **A drainage capacity read as a guarantee** - prevention: the panel shows capacity next to outlet condition and the last flood day, with `Flood risk` still on the card after tiling; recovery: the storm alert names what the tile did not hold.
- **Missing standing water read as dry** - prevention: `no standing water` is stated in words with the last checked day, never a blank overlay; recovery: the trafficability line explains compaction risk before planting.
- **A repair confirm that hides its cost** - prevention: the blowout alert shows damaged acres and repair cost before `Repair`; recovery: a refused repair keeps the alert and links to the crew or cash reason.

## Emotional experience and pacing

- **Before:** attraction to the best dirt on the river, tempered by the flood chip.
- **During:** a gamble managed with drainage, crop choice and timing.
- **After:** either a proud wet-year save or an honest loss, with the storm receipts to show why.
- **Peak and ending:** the storm-and-repair sequence is the peak; the sale's capital-gain summary is the ending.

## Juice and feedback moments

- **Storm damage alert** (level 2): the drainage panel shows standing water and the damaged acres; reduced motion: static overlay; sound: none.
- **Blowout repaired** (level 3): the water overlay recedes on the field and the panel returns to normal; reduced motion: instant state change; sound: none.
- **Zone map update** (level 1): the zone table reflects acres and yield potential; reduced motion: same; sound: none.

## Open questions

- Should flood risk be a probability, a recent-history note, or both?
- How many seasons of wet-year history make the risk fair rather than surprising?
- Does the player learn more from insurance, drainage or crop choice as the first flood lesson?

## Acceptance criteria

- [ ] A student can explain why the river bottom is both the best and the riskiest ground.
- [ ] Flood risk, drainage capacity and outlet condition are visible before planting.
- [ ] Storm damage produces an actionable repair, not a silent yield loss.
- [ ] Tile installation and repair visibly change the field's water state.
- [ ] Zones and crop history are visible and persist across seasons.
- [ ] Auction bids, purchase and sale show all costs and settle once.
- [ ] Rejections are specific and non-destructive.
- [ ] The drainage and parcel dialogs share one shell, and no outlet mode code, parcel id or tool name appears on a player surface.
- [ ] The tile acres are bounded to the field and defaulted to the wettest zone, and the repair confirm shows acres and cost before posting.
- [ ] Each repair, lease, purchase and sale ends in a receipt, and the purchase quote pairs the price with the flood-risk explanation.
- [ ] The zone map has a keyboard table equivalent, 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a blowout repair restores the tile and posts its cost once".

## Core dependencies (out of scope)

- The parcel catalog values, weather and flood events, drainage simulation, soil, zones and NAV are engine-owned.
- Whether tile blowouts occur by probability and how repair cost is set are engine rules.
- Crop insurance and water rights are separate features.
- Neighbour auction bid behaviour is engine-driven.
