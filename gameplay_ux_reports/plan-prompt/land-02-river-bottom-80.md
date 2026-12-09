# River bottom 80 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-02-river-bottom-80.md` against the current FarmBench dashboard.

## Verdict

Partially supported - tile, outlet, drainage-status, zone and auction tools exist and flood-related field data reaches the session, but there is no flood-risk chip, flood brief, drainage panel, zone map or storm-damage repair flow.

## What the prompt asks for

- Make the flood-risk trade-off central: high-value A ground with a real chance of waterlogging and storm damage.
- Show what protects the field: tile drainage, the waterway and the outlet, with honest condition and repair.
- Let the player choose crops and timing around flood risk rather than discovering it after planting.
- Keep tenure and economics honest: the premium price, rent, closing costs and capital gain.
- Make zones and crop history matter on a field with variable wet spots.
- Guided Farm: river-bottom parcel card with a `Flood risk` chip, `Standing water` alert after storms, drainage panel, zone map, auction board, sale quote.
- Manual: `More tools` -> `Land` for parcel actions, `Water` for tile, outlet and repair, field drawer tabs.
- AI cockpit: a land view with flood alerts, drainage repairs and the model's decisions.
- Flood brief, drainage panel, zone map, history tab, auction row, purchase and sale quotes, warnings and specific failures.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| View parcel with A soil and flood risk | partial | partial | partial | Parcel data exists in the observation, but no parcel card is rendered; `farm-map.tsx` shows fields only |
| Install tile | partial | partial | partial | `install_tile` (`field-work.ts`) is a specialist work-order form; no field water map or acres picker |
| Inspect outlet mode and condition | partial | partial | partial | `get_drainage_status` (`infrastructure.ts`) reports tile, blowout, condition, outlet and retention as inbox text |
| Repair a blowout | partial | partial | partial | `repair_tile` exists; no storm alert links to it and no cost preview is shown before the form |
| See standing water and trafficability before planting | partial | partial | no | `FieldObservation` carries `pondedMm`, `soilWaterMm`, `trafficable` and `trafficabilityReason`, but `view-model.ts` drops them; `harvest_field` refuses untrafficable fields unless overridden |
| Zone map and per-zone history | no | partial | no | `get_management_zones`, `get_zone_detail` and `get_zone_alerts` are read tools with no visualisation; zones are in the field observation but not projected |
| Auction, purchase and sale with costs | partial | partial | partial | `get_land_auctions`, `get_auction_quote`, `bid_on_land_auction`, `buy_land`, `sell_land` exist; `assetSales.parcels` has quotes; no auction row or quote panel is rendered |
| Flood damage alert with acres and repair cost | partial | no | no | Engine alerts render as text in the journal Alerts tab; no affected-acres or cost estimate is attached |

## Gaps

- `src/_astro/src/game/view-model.ts` field tiles omit water state. The river-bottom identity (`A` soil, flood risk, wet spots, drainage) is invisible on the farm board.
- `src/_astro/src/components/game/selected-entity.tsx` has no drainage panel, flood brief or zone view.
- `src/_astro/src/game/action-catalog.ts` has no `Inspect drainage`, `Repair tile` or `Install tile` chore; all are specialist forms behind More Tools.
- `src/_astro/src/components/game/action-dialog.tsx` cannot preview repair cost, affected acres or yield risk; the engine's actual refusal (`untrafficable`, `trafficOverride`) is not surfaced before submission.
- The zone tools exist but no zone map or table equivalent is rendered.
- `assetSales.parcels` quotes are available in the observation but not shown anywhere.
- The AI cockpit has no land view.

## Proposed UX

- **Parcel card:** acres, `A soil`, `Flood risk` chip (text plus icon), acquirable or leased, market value, mortgage and tenure, with a `Flood brief` link.
- **Flood brief (parcel drawer):** low spots on a small map, the waterway, drainage capacity, last flood day and next storm outlook from the weather panel, plus a plain summary (`12 acres pond in a wet spring; tile protects 8 of them`).
- **Drainage panel:** tile status, spacing and depth summary, outlet mode (`free`/`controlled`/`blocked`), condition, blowout history, `Repair` with cost preview and `Install tile` with acres and cost.
- **Standing-water alert:** after a storm, `Tile blowout on 12 acres - repair $X or lose the spring window` with `Repair` and `Ignore this season` (both confirmed).
- **Zone map tab:** up to six zones with acres, yield potential and a history note; a table equivalent.
- **History tab:** last four seasons with crop, yield and a wet-year flag.
- **Auction row and quotes:** reserve per acre, A-soil rent multiplier in words, neighbour bids, close day, `Bid` with reserve gap; purchase and sale dialogs with closing costs, down payment, mortgage, lien and capital gain.
- **Planting caution:** when the field is untrafficable the plant/harvest dialog says so, offers `Wait`, `Improve drainage` or `Choose another field`, and keeps the forced override behind an explicit acknowledgement with its soil-compaction cost.
- **Failure copy:** `Standing water - the field is not trafficable`, `The tile is blown out` with damaged acres and repair cost, `Your bid is below the reserve` with the reserve, `The lien must be released before sale`.
- **AI cockpit:** a land view with flood alerts, drainage repairs and the model's decisions.

## Data and server needs

- Project parcel, auction and asset-sale data into `TurnContext` (`protocol.ts`) as in the other land reports; the observation already carries parcel resale quotes and land auction entries, while lease records are in the Records directory.
- Field water detail: `pondedMm`, `soilWaterMm`, `trafficable`, `trafficabilityReason`, tile status, outlet mode, condition and blowout state from `FieldObservation`.
- Zone summaries (id, acres, yield potential, status) in the field projection.
- Extend `PreviewResult.details` for `install_tile`, `repair_tile` and outlet actions: cost, acres affected, drainage after and expected work-window gain.
- A geometry source for the flood brief map (low spots, waterway). If the engine exposes field location or slope, project it; otherwise use a schematic zone-based diagram.
- `suggestions.ts` rules: standing water, blowout, flood risk before planting.
- Storm alerts should carry affected acres and enabling tool if the engine can provide them.

## Accessibility

- Flood risk is text plus an icon, not just a blue tint.
- Water and drainage values carry numbers and units (mm, mm/day, acres).
- The zone map has a table equivalent with acres and yield potential.
- Auction and holdings tables are keyboard-navigable.
- Reduced motion keeps water overlays static.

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

- Parcel catalog values, weather and flood events, drainage simulation, soil, zones and NAV are engine-owned.
- Whether tile blowouts occur by probability and how repair cost is set are engine rules.
- Crop insurance and water rights are separate features.
- Neighbour auction bid behaviour is engine-driven.
