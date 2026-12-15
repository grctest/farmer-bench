# River bottom 80 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-02-river-bottom-80.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Water desk already reads real per-field drainage facts (pore space, ponding, tile, effective mm/day, retention, outlet, trafficability, blowout) and the engine raises alerts that name `repair_tile` or `install_tile`, but neither tool is in the player action catalog, the parcel's flood-risk identity never reaches the map or a brief, and there is no storm-damage card, wet-year history flag or purchase/sale quote for the wet-year trade-off.

## What the prompt asks for

- Make the flood-risk trade-off central: high-value A ground with a real chance of waterlogging and storm damage.
- Show what protects the field - tile drainage, the waterway and the outlet - with honest condition and repair.
- Let the player choose crops and timing around flood risk rather than discovering it after planting.
- Keep tenure and economics honest: the premium price, rent, closing costs and capital gain.
- Make zones and crop history matter on a field with variable wet spots.
- Guided Farm: river-bottom parcel card with a `Flood risk` chip, `Standing water` alert after storms, a drainage panel, zone map, auction board, sale quote.
- Manual: `Land` parcel actions and `Water` for tile, outlet and repair, plus field drawer tabs.
- AI cockpit: a land view with flood alerts, drainage repairs and the model's decisions.
- Core loop: inspect -> secure -> protect -> plant -> watch the storm -> decide to repair and replant or take the loss, and settle the capital gain at sale.
- Controls: tile and repair acres bounded to the un-drained field, a `mm/day` capacity preview, a 1-6 zone stepper, pickers over ids.
- Feedback: before buying the full cost and the flood-risk explanation; before planting trafficability, standing water and the window; after a storm a damage alert with acres, repair cost and yield risk; warnings for waterlogged work, blowout, below-reserve bids and flood-priced rent.
- Failure: not trafficable, blown-out tile, bid below reserve, lien not released - each specific and non-destructive.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| River-bottom parcel card with `A` soil, flood chip, price, tenure | partial | partial | no | Land desk parcel table shows acres, tenure, soil, rent and expiry (`land-desk.tsx:368-450`, rows `land-plan.ts:142-168`); no flood chip anywhere, and the map shows fields only (`farm-board.tsx:481-523`) |
| Flood brief: low spots, waterway, capacity, last flood, storm outlook | partial | partial | no | Per-field drainage table with ponding, capacity and outlet (`water-desk.tsx:1772-1910`); weather strip is a separate surface; no last-flood day and no joined brief |
| Drainage panel: tile, spacing/depth, outlet, condition, blowout history, repair | partial | partial | no | Tile installed/condition, effective mm/day, retention with basis, outlet mode, trafficability and a blowout badge (`water-desk.tsx:1815-1905`); repair is wired to whatever action matches `burst|repair` (`water-desk.tsx:530-533`), and the catalog has no tile entry |
| Install tile as a player action | no | no | no | `install_tile` exists only in the registry (`field-work.ts:1381`); the action catalog has no tile action (`action-catalog.ts`, no match) |
| Repair a blowout as an actionable repair | partial | partial | no | The engine alert names `repair_tile` or `install_tile` (`observability.ts:2515`); `repair_tile` is a registry tool (`infrastructure.ts:1047-1049`); the Water desk shows the burst warning (`water-desk.tsx:606-611`) but may have no matching action to offer |
| Zone map / table with yield potential | yes | yes | no | Zone board on the Field desk (`field-desk.tsx:721-800`), zone factors in `water-plan.ts:765-830` |
| History tab with a wet-year flag | partial | partial | no | Crop history rows with seasons and settled yields (`crop-plan.ts:1018-1090`, used `crop-desk.tsx:1583`); no wet-year flag and no history tab in the field drawer |
| Plant around flood risk (trafficability warning) | yes | partial | no | Traffic column and reason in the drainage table (`water-desk.tsx:1888-1902`), field water board (`field-desk.tsx:1192-1250`); no compaction warning in the planting form |
| Auction, purchase and sale quotes with flood risk | partial | partial | no | Auction table with opening bid and reserve (`land-desk.tsx:573-632`); no quote card and no flood-risk line |
| Receipts for tile, repair, lease, purchase, sale | partial | partial | no | Generic settlement receipt (`action-dialog.tsx:883-1005`, labels `settlement-preview.ts:66-97`); tile and repair have no receipt because they have no catalog action |
| AI cockpit with flood alerts and drainage decisions | no | no | partial | Alerts appear in the trace as error codes only; `drain_` maps to water (`decision-trace.ts:68`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The parcel's flood-risk identity is absent: the Land desk prints soil class and rent but no flood chip or wet-year note, and the map has no parcel layer at all (`land-desk.tsx:368-450`, `farm-board.tsx:481-523`).
- No flood brief joins the pieces the engine already publishes: drainage capacity per field, ponding, outlet condition, weather outlook and the last flood day.
- Tile installation and repair are engine registry tools with no player action, so the drainage table can show a blowout and have nothing to press (`water-desk.tsx:530-533`, `:1833-1848`).
- Drainage capacity is shown beside outlet mode but not beside the last flood day, inviting the reading that tiling removes flood risk.
- Missing standing water reads as a blank ponded cell (`none` when undefined, `water-desk.tsx:1877-1881`) rather than `no standing water, checked day N`.
- History has yields but no wet-year flag, so the flood lesson is invisible after the season.
- Zone data exists on the Field desk but not beside the flood brief, and the zone map has no table editor.
- No purchase or sale quote carries the premium price, closing costs, lien or capital gain, even though the settlement-preview labels exist (`settlement-preview.ts:66-97`).

## Proposed UX

- **River-bottom parcel card:** `River bottom · 80 ac`, chips `A · excellent` and `Flood risk`, tenure badge, `$5,200.00/ac` market value, rent or mortgage, and a one-line `Flood risk: spring high water on the low third` sourced from the engine's own statement, never a vague blue tint.
- **Flood brief (one card):** a small field sketch with the low spots and the waterway, `Drainage 8 mm/day`, `Last flood day 142`, `Next storm outlook: 3 days (weather)`, and the wet-year history strip.
- **Drainage panel:** per field tile status, spacing and depth summary, outlet mode select, condition bar, blowout history, and `Install tile` / `Repair` verbs that open the real tools with the field prefilled.
- **Tile confirm:** acres bounded to the un-drained field and defaulted to the wettest zone, `Capacity 4 -> 8 mm/day`, cost, and the effect on the next crop; the receipt repeats acres, capacity before -> after and cost.
- **Blowout alert:** `Tile blowout on 12 ac - repair $1,450` with `Repair` and a `Wait` note that states the yield risk; a refused repair keeps the alert and links to the crew or cash reason.
- **Planting warning:** when trafficability is poor, the planting form shows `Field waterlogged - work will compact soil` with `Wait`, `Improve drainage` and `Choose another field`.
- **Zone table editor:** the zone board gains 1-6 stepper with a live acres total and per-zone yield potential, editable without dragging.
- **History tab:** last four seasons with crop, yield and a wet-year flag read from the season's water.
- **Purchase and sale quotes:** price, closing costs, down payment, mortgage, and on sale the lien, net cash and capital gain, each paired with the flood-risk note before commitment.
- **Primary flow:** inspect the brief -> lease or buy -> protect drainage -> choose a wet-tolerant crop and window -> handle the storm -> decide at sale.

## Data and server needs

- Publish flood-risk text (probability or recent history) and the last flood day on the parcel projection; the engine owns the flood model, the UI only needs the statement.
- Expose `install_tile` and `repair_tile` as catalog actions with property keys the desk can prefill (`field-work.ts:1381`, `infrastructure.ts:1047-1049`).
- Carry a drainage-capacity preview (`mm/day` before -> after) and the repair cost into the action preview so the confirm is honest.
- The drainage facts already reach `context.fields` (pore space, ponded, tile, outlet, retention, trafficability); a typed field-drawer slice would keep them together with zones and history.
- Join the weather outlook to the flood brief instead of leaving it in the weather strip.
- A wet-year flag needs the season's water summary per field, from the history projection (`crop-plan.ts:1018-1090`).
- Purchase and sale quote fields should be typed on the land view rather than left inside `unknown` record details (`settlement-preview.ts:66-97` has the labels ready).

## Accessibility

- Flood risk is text plus an icon, never a blue tint alone; the chip's accessible name is the full risk sentence.
- Water and drainage values carry numbers and units (`mm`, `mm/day`, `ac`), and every `Not published` cell has a reason.
- The zone map has a table equivalent with acres and yield potential, editable from the table.
- Auction, holdings and drainage tables keep captions and headers and are keyboard-navigable.
- Reduced motion keeps the water overlay static; a repaired tile changes the state instantly with the same text.
- At 360 px the flood brief, drainage panel and auction row stack with no horizontal overflow, and repair and bid controls keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows soil classes exist, that water drains through tile, and that crops need trafficable ground.
- **Likely misconception:** the best soil is the safest buy. The parcel card must put `A soil` and `Flood risk` together, and the flood brief must show the low spots before purchase.
- **First success:** inspect the flood brief, see the wet zone, and repair a tile blowout so the drainage panel shows the water gone.
- **Teaching order:** read the flood brief -> lease or buy -> protect drainage -> choose a wet-tolerant crop and window -> handle storm damage -> decide at sale.
- **Safe practice:** the drainage panel and zone table can be inspected before any lease or purchase.

## Usability risks

- **Planting into a waterlogged field** - prevention: trafficability and standing water show before planting and warn about compaction; recovery: the field suggests waiting, improving drainage or another field.
- **Ignoring a blowout until harvest** - prevention: the storm alert names the damaged acres and the repair cost; recovery: the drainage alert offers `Repair` with the yield risk of waiting.
- **Overpaying on a wet-year dream** - prevention: the purchase quote includes the flood-risk note and wet-year history; recovery: the sale summary shows the capital gain against what was actually made.
- **Trust risk: reading drainage capacity as a guarantee** - prevention: the panel shows capacity beside outlet condition and the last flood day, and `Flood risk` stays on the card after tiling; recovery: the storm alert names what the tile did not hold.
- **Missing standing water read as dry** - prevention: `no standing water` is stated in words with the last checked day; recovery: the trafficability line explains compaction risk before planting.
- **A repair confirm that hides its cost** - prevention: the blowout alert shows acres and cost before `Repair`; recovery: a refused repair keeps the alert and links to the crew or cash reason.

## Emotional experience and pacing

- **Before:** attraction to the best dirt on the river, tempered by the flood chip.
- **During:** a gamble managed with drainage, crop choice and timing.
- **After:** either a proud wet-year save or an honest loss, with the storm receipts to show why.
- **Peak and ending:** the storm-and-repair sequence is the peak; the sale's capital-gain summary is the ending.
- **Feeling to remove:** the suspicion that the flood was arbitrary, by always naming the day and the acreage it hit.

## Juice and feedback moments

- **Storm damage alert** (level 2): the drainage panel shows standing water and the damaged acres; reduced motion: static overlay; sound: none.
- **Blowout repaired** (level 3): the water overlay recedes on the field and the panel returns to normal; reduced motion: instant state change; sound: none.
- **Zone map update** (level 1): the zone table reflects acres and yield potential; reduced motion: same; sound: none.

## Open questions

- Should flood risk be a probability, a recent-history note, or both?
- How many seasons of wet-year history make the risk fair rather than surprising?
- Does the player learn more from insurance, drainage or crop choice as the first flood lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why the river bottom is both the best and the riskiest ground.
- [ ] Flood risk, drainage capacity and outlet condition are visible before planting.
- [ ] Storm damage produces an actionable repair, not a silent yield loss.
- [ ] Tile installation and repair visibly change the field's water state and post their cost once.
- [ ] Zones and crop history are visible and persist across seasons.
- [ ] Auction bids, purchase and sale show all costs and settle once.
- [ ] Rejections are specific and non-destructive.
- [ ] The drainage and parcel dialogs share one shell, and no outlet mode code, parcel id or tool name appears on a player surface.
- [ ] The tile acres are bounded to the field and defaulted to the wettest zone, and the repair confirm shows acres and cost before posting.
- [ ] The zone map has a keyboard table equivalent, 360 px has no horizontal overflow, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The parcel catalog values, weather and flood events, drainage simulation, soil, zones and NAV are engine-owned.
- Whether tile blowouts occur by probability and how repair cost is set are engine rules.
- Crop insurance and water rights are separate features.
- Neighbour auction bid behaviour is engine-driven.
