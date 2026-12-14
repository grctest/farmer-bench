# River bottom 80 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-02-river-bottom-80.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the parcel catalog already carries `A` soil and a `flood_risk` feature, and the water desk shows drainage records, zone factors and winterisation while field hints expose trafficability and ponding, but no flood brief, flood-risk chip, wet-year history, per-zone map or blowout repair flow reaches the player.

## What the prompt asks for

- Make the flood-risk trade-off central: high-value A ground with a real chance of waterlogging and storm damage.
- Show what protects the field: tile drainage, the waterway and the outlet, with honest condition and repair.
- Let the player choose crops and timing around flood risk rather than discovering it after planting.
- Keep tenure and economics honest: the premium price, rent, closing costs and capital gain.
- Make zones and crop history matter on a field with variable wet spots.
- Guided Farm: a river-bottom parcel card with a `Flood risk` chip, a `Standing water` alert, a drainage panel, a zone map, the auction board and a sale quote.
- Manual: `More tools` -> `Land` for parcel actions, `Water` for tile, outlet and repair, plus field drawer tabs.
- AI cockpit: a land view with flood alerts, drainage repairs and the model's decisions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flood-risk chip on the parcel card | no | no | no | Catalog has `features: ["flood_risk"]` (`catalog/data/parcels.json:20-27`), but the parcel projection drops soil class and features (`land-plan.ts:139-164`) and the table shows only acres, tenure, rent, owner and expiry (`land-desk.tsx:373-437`) |
| Flood brief with low spots, waterway, capacity, last flood, storm outlook | no | no | no | Seven-day outlook exists only in Manual (`weather-card.tsx:71-140`); Guided shows today only (`farm-summary.tsx:83-87`); ponding hints are per selected field (`field-desk.tsx:184-195`) |
| Drainage panel with tile, outlet, condition, blowout history, repair | partial | partial | no | `WaterDesk` drainage card shows records, `outlet blocked`, condition and due day (`water-desk.tsx:1143-1214`); `repair_tile` tool exists (`infrastructure.ts:1002-1046`); blowout alert is engine text (`observe-alerts.ts:1157-1160`); no history or repair CTA with acres and cost |
| Zone map with per-zone potential | partial | partial | no | Zone factors render as a table (`water-desk.tsx:1014-1084`); no map and no per-zone history |
| History with a wet-year flag | partial | partial | no | `FieldHistoryView` has crop, year and yield (`protocol.ts:1060-1071`), rendered in the crop desk (`crop-desk.tsx:987-1041`); no wet-year marker |
| Trafficability before planting | partial | partial | no | Field hints show trafficability and ponding (`field-desk.tsx:172-195`); the planting target select shows only label and detail (`action-dialog.tsx:152-185`) |
| Standing-water alert | partial | partial | no | Ponded mm reaches the field hints (`field-desk.tsx:192-195`); the Alerts tab is a generic text list (`journal-panel.tsx:346-362`) |
| Auction row with A-soil multiplier in words | no | no | no | Auction table has lot, parcel, status, opening bid, reserve (`land-desk.tsx:563-624`) |
| Purchase quote with flood-risk explanation | no | no | no | `buy_land` is not in the curated catalog (`action-catalog.ts:829-841`) |
| Sale quote with capital gain | partial | partial | no | `Sell land` is curated (`action-catalog.ts:829-834`); the result is the generic dry-run envelope (`action-dialog.tsx:241-330`) |
| Crop choice around flood risk | partial | partial | no | Crop desk shows stress chips and rotation hints (`crop-desk.tsx:962-1041`); the engine has a flood kill gate (`crop-kill-gates.ts:224`) but no flood-aware recommendation |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The flood-risk fact is thrown away in the frontend: the catalog declares `flood_risk` (`parcels.json:20-27`), but `ParcelRow` has no soil class or features (`land-plan.ts:8-15, 139-164`), so the desk cannot show the chip even though the data exists.
- No flood brief: the player never sees the low spots, the waterway, drainage capacity, the last flood day or the next storm outlook before buying or planting.
- The storm outlook is stranded in Manual: `WeatherView.days` is projected (`protocol.ts:1152-1166`) and rendered by `WeatherCard` (`weather-card.tsx:71-140`), but Guided Farm prints one line of today's weather (`farm-summary.tsx:83-87`).
- Drainage is record-shaped, not field-shaped: the water desk lists records and assets (`water-desk.tsx:1152-1210`) but does not summarise tile acres, spacing or depth, outlet mode and condition, blowout history, or the yield risk of waiting.
- A blowout is a generic alert line: the engine posts `drainage:blowout:<field>` with a message (`observe-alerts.ts:1157-1160`), and the Alerts tab renders it as plain text (`journal-panel.tsx:346-362`) with no `Repair 12 ac - $X` action.
- Zones are a table without a map or history (`water-desk.tsx:1017-1084`), so variable wet spots cannot be read spatially.
- History has no wet-year flag (`protocol.ts:1060-1071`), so the flood risk cannot be checked against the field's own past.
- The planting form does not surface trafficability or ponding for the chosen field (`action-dialog.tsx:152-185`), so the compaction warning arrives after the choice, not before it.
- The auction gives no A-soil rent multiplier in words and no flood-risk premium explanation (`land-desk.tsx:563-624`).
- Purchase and sale quotes omit the flood-risk explanation and the capital-gain line (`action-catalog.ts:829-841`; `action-dialog.tsx:241-330`).
- `floodProtected` is projected in the machines slice (`protocol.ts:833`) but nothing links it to the field's flood story.

## Proposed UX

- **River-bottom parcel card**: `River bottom 80 · 80 ac · A soil (best) · Flood risk · Acquirable · $5,200/ac`, with a `Flood risk` chip that is text plus an icon, and a `Why A ground costs more` expander naming the soil and the water.
- **Flood brief** on the parcel and field: a small map of the field with low spots shaded and the waterway drawn, then `Drainage capacity 9 mm/day · Last flood Day 112 · Next storm outlook: 3 days of rain` and one plain sentence `Wet springs are possible; tile and crop choice are how you manage it`.
- **Drainage panel**: `Tile 64 ac · 12 m spacing · 0.9 m depth · Outlet open · Condition 78%`, a blowout history list, and `Repair 12 ac - $8,400` with `Ignoring it risks waterlogging and yield loss`.
- **Zone map**: six zones drawn over the field outline, each with acres, yield potential and a history note, plus the table equivalent for keyboard and screen reader.
- **History tab**: last four seasons with crop, yield and a `wet year` flag when the field was waterlogged.
- **Planting guard**: the target row for each field carries `trafficable` or `standing water 18 mm - work compacts soil`, and a non-trafficable field is disabled with the reason and an alternative (`wait`, `improve drainage`, `another field`).
- **Auction row**: `River bottom 80 · 80 ac · A soil · reserve $5,200/ac · A-soil rent multiplier high (better ground rents for more) · closes Day 64 · Bid`.
- **Purchase quote**: price, closing costs, down payment, mortgage, monthly payment and a `Flood risk is priced in` explanation plus the wet-year history.
- **Sale quote**: market value, lien payoff, net cash, capital gain and the improvements made, so the ending judges what the land became.
- **Primary flow**: inspect the flood brief before buying -> lease or buy -> protect drainage -> choose a wet-tolerant crop and window -> a storm alert arrives -> repair and replant or take the loss -> the sale summary shows the capital gain.
- **AI cockpit**: land rows (`Day | Field | Water | Tile | Decision | Reason`) with flood alerts and repair tool-call ids, no drama.

## Data and server needs

- Project parcel `soil_class` and `features` (`catalog/data/parcels.json:20-27`) into the land desk; `ParcelRow` currently drops both (`land-plan.ts:8-15`).
- Surface `WeatherView.days` and the flood outlook in Guided Farm, not only Manual (`protocol.ts:1152-1166`; `weather-card.tsx:71-140`).
- Expose drainage state per field: tile acres, spacing, depth, outlet mode and condition, blowout flag, repair cost and expected yield risk; the engine already tracks `tileBlowout` and stamps (`agronomy-field-weather.ts:167-203`; `infrastructure-assets.ts:223-235`).
- Add a per-zone projection with acres, yield potential and a history note (`water-desk.tsx:1017-1084` reads generic fields today).
- Add a wet-year flag to `FieldHistoryView` (`protocol.ts:1060-1071`).
- Show trafficability and ponding in the planting target metadata (`action-dialog.tsx:152-185`; values already in field records, `field-desk.tsx:172-195`).
- Carry the A-soil rent multiplier and flood-risk note into the auction row, and the capital-gain line into the sale result.
- Turn `drainage:blowout` alerts into structured repair objects with field, acres, cost and enabling tool (`observe-alerts.ts:1157-1160`; `infrastructure.ts:1002-1046`).

## Accessibility

- Flood risk is text plus an icon, never just a blue tint.
- Water and drainage values carry numbers and units (`mm`, `mm/day`, `ac`, `m`), and a gauge always repeats the value as text.
- The zone map has a table equivalent with acres and yield potential, and the map cells are not the only way to read it.
- Auction and holdings tables keep captions, headers and a keyboard path.
- Reduced motion keeps water overlays static; the storm alert is text, not a shake.
- A wet-year flag is a word in the history row, not a coloured dot.

## Player mental model and learnability

- **Prerequisites:** the student knows soil classes exist, that water drains through tile, and that crops need trafficable ground.
- **Likely misconception:** the best soil is the safest buy. The parcel card must put `A soil` and `Flood risk` together, and the flood brief must show the low spots before purchase.
- **First success:** inspect the flood brief, see the wet zone, and repair a tile blowout so the drainage panel shows the water gone.
- **Teaching order:** read the flood brief -> lease or buy -> protect drainage -> choose a wet-tolerant crop and window -> handle storm damage -> decide at sale.
- **Safe practice:** the drainage panel and zone map can be inspected before any lease or purchase.

## Usability risks

- **Planting into a waterlogged field** - prevention: trafficability and standing water show in the planting target row and warn about compaction; recovery: the field offers waiting, improving drainage or another field.
- **Ignoring a blowout until harvest** - prevention: the storm alert names the damaged acres and the repair cost; recovery: the drainage alert offers `Repair` with the yield risk of waiting.
- **Overpaying on a wet-year dream** - prevention: the purchase quote includes the flood-risk explanation and the wet-year history; recovery: the sale summary shows the capital gain against what was actually made.
- **Trust risk: flood risk is read as a guarantee** - prevention: the brief labels it history plus outlook, not a probability promise, and shows the seasons behind it; recovery: the history tab lists the wet years with their yields.

## Emotional experience and pacing

- **Before:** attraction to the best dirt on the river, tempered by the flood chip.
- **During:** a gamble managed with drainage, crop choice and timing.
- **After:** either a proud wet-year save or an honest loss, with the storm receipts to show why.
- **Peak and ending:** the storm-and-repair sequence is the peak; the sale's capital-gain summary is the ending. Remove the feeling of a surprise loss with no explanation.

## Juice and feedback moments

- **Storm damage alert** (level 2): the drainage panel shows standing water and the damaged acres with a repair action; reduced motion: static overlay and text; sound: none.
- **Blowout repaired** (level 3, milestone): the water overlay recedes on the field and the panel returns to normal; reduced motion: instant state change; sound: none.
- **Zone map update** (level 1): the zone table reflects acres and yield potential; reduced motion: same; sound: none.

## Open questions

- Should flood risk be a probability, a recent-history note, or both?
- How many seasons of wet-year history make the risk fair rather than surprising?
- Does the player learn more from insurance, drainage or crop choice as the first flood lesson?
- Is the flood brief a parcel card, a field drawer tab, or a map overlay?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why the river bottom is both the best and the riskiest ground.
- [ ] Flood risk, drainage capacity and outlet condition are visible before planting.
- [ ] Storm damage produces an actionable repair, not a silent yield loss.
- [ ] Tile installation and repair visibly change the field's water state.
- [ ] Zones and crop history are visible and persist across seasons.
- [ ] Auction bids, purchase and sale show all costs and settle once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- The parcel catalog values, weather and flood events, drainage simulation, soil, zones and NAV are engine-owned (`catalog/data/parcels.json`; `calibrated-weather.ts:333-340`; `agronomy-field-weather.ts`).
- Whether tile blowouts occur by probability and how repair cost is set are engine rules (`agronomy-field-weather.ts:70-97`; `tile-drainage.ts`).
- Crop insurance and water rights are separate features.
- Neighbour auction bid behaviour is engine-driven (`lease-engine.ts:900-967`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The flood-risk fact is thrown away in the frontend: the catalog declares `flood_risk` (`parcels.json:20-27`), but `ParcelRow` has no soil class or features (`land-plan.ts:8-15, 139-164`), so the desk cannot show the chip even though the data exists. - still open
  - No flood brief: the player never sees the low spots, the waterway, drainage capacity, the last flood day or the next storm outlook before buying or planting. - still open
  - The storm outlook is stranded in Manual: `WeatherView.days` is projected (`protocol.ts:1152-1166`) and rendered by `WeatherCard` (`weather-card.tsx:71-140`), but Guided Farm prints one line of today's weather (`farm-summary.tsx:83-87`). - still open
  - Drainage is record-shaped, not field-shaped: the water desk lists records and assets (`water-desk.tsx:1152-1210`) but does not summarise tile acres, spacing or depth, outlet mode and condition, blowout history, or the yield risk of waiting. - still open
  - A blowout is a generic alert line: the engine posts `drainage:blowout:<field>` with a message (`observe-alerts.ts:1157-1160`), and the Alerts tab renders it as plain text (`journal-panel.tsx:346-362`) with no `Repair 12 ac - $X` action. - still open
  - Zones are a table without a map or history (`water-desk.tsx:1017-1084`), so variable wet spots cannot be read spatially. - still open
  - History has no wet-year flag (`protocol.ts:1060-1071`), so the flood risk cannot be checked against the field's own past. - still open
  - The planting form does not surface trafficability or ponding for the chosen field (`action-dialog.tsx:152-185`), so the compaction warning arrives after the choice, not before it. - still open
  - The auction gives no A-soil rent multiplier in words and no flood-risk premium explanation (`land-desk.tsx:563-624`). - still open
  - Purchase and sale quotes omit the flood-risk explanation and the capital-gain line (`action-catalog.ts:829-841`; `action-dialog.tsx:241-330`). - still open
  - `floodProtected` is projected in the machines slice (`protocol.ts:833`) but nothing links it to the field's flood story. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
