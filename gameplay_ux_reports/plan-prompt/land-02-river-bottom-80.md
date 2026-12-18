# River bottom 80 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-02-river-bottom-80.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Water desk publishes a strong drainage table per field: pore space, ponded depth in mm, tile installed and condition, effective drainage in `mm/day`, retention share with its basis, outlet mode or blocked state, trafficability with a reason, and a `tile blowout` badge (`src/_astro/src/components/game/water-desk.tsx:1774-1910`). Zone factors and soil-water readings are also present (`:1454-1500`, `:1646-1702`), and a burst-repair estimate and repair button appear in the winter checklist (`:1217`, `:1980-2021`). The Land desk shows auctions with reserve and opening bid (`src/_astro/src/components/game/land-desk.tsx:573-632`). Missing: there is no `Flood risk` chip or flood brief on a parcel card, no standing-water alert that names affected acres, no tile-install action or blowout-repair flow with a cost preview in the drainage panel, no wet-year crop/planting-window guidance, and no sale quote with capital gain. The server does publish `floodProtected` and `floodProtectedThroughDay` on structures and machines (`src/_elysia/app/src/sessions/observation.ts:2447-2490`), but no player surface reads them into a risk statement.

## What the prompt asks for

- Make the flood-risk trade-off central: high-value A ground with real waterlogging and storm-damage risk.
- Show what protects the field: tile drainage, waterway and outlet, with honest condition and repair.
- Let the player choose crops and timing around flood risk rather than discovering it after planting.
- Keep tenure and economics honest: premium price, rent, closing costs and capital gain.
- Make zones and crop history matter on a field with variable wet spots.
- Guided Farm: parcel card with `Flood risk` chip; `Standing water` alert; drainage panel; zone map; auction board; sale quote.
- Manual: `More tools` -> `Land` for parcel actions; `Water` for tile, outlet and repair; field drawer tabs.
- AI cockpit: land view with flood alerts, drainage repairs and model decisions.
- Tile/repair inputs bounded to un-drained acres, defaulted to the wettest zone, with a `mm/day` capacity preview before cost commits; zone count 1-6 keyboard table.
- Parcel card; flood brief; drainage panel; zone map; history tab; auction row; purchase/sale quotes.
- Before-buy cost and flood explanation; before-plant trafficability and window; after-storm damage alert; warnings; at-sale capital gain.
- In-dialog receipts for tile, repair, lease, purchase and sale; deal before commitment; flood honesty with labelled risk.
- Tutorials, later layers (controlled drainage, insurance, zone planting, flood-season plan), failures, crew/automation and AI reasoning.
- Accessibility: flood risk text plus icon, mm units, zone table equivalent, keyboard tables, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card: A soil / flood risk / price | partial | partial | no | `parcelRows` publishes soilClass and rent (`land-plan.ts:9-20`, `:143-164`); no flood flag or market value |
| Flood risk chip | no | no | no | Server publishes `floodProtected` on structures/machines (`src/_elysia/app/src/sessions/observation.ts:2447-2490`) but no field flood-risk chip in the UI |
| Drainage panel / tile state | yes | yes | no | Per-field tile, condition, effective mm/day, retention, outlet, trafficability (`water-desk.tsx:1815-1897`) |
| Ponded / standing water | yes | partial | no | `pondDepthMm` rendered as `N mm` or `none` (`water-desk.tsx:1859-1863`); no affected-acres or `Standing water` alert |
| Blowout indicator | yes | partial | no | `tile blowout` badge from `tileBlowout` (`water-desk.tsx:1835`, `:1848-1852`) |
| Repair with cost preview | partial | partial | no | `Burst repair estimate` and `Repair {kind}` (`water-desk.tsx:1217`, `:2009-2021`); no affected-acres + cost confirm in the drainage panel |
| Tile installation | no | no | no | No install-tile action surfaced; drainage table is read-only (`water-desk.tsx:1774-1910`) |
| Trafficability before planting | yes | partial | no | `trafficable` / `not trafficable` with reason title (`water-desk.tsx:1889-1896`); no planting-window advice |
| Zones 1-6 with table equivalent | yes | partial | no | `zoneFactors` table with soil water and stage weight (`water-desk.tsx:1646-1702`); no editor |
| Wet-year crop history | partial | partial | no | History records generic (`records-dialog.tsx`); no wet-year flag on a parcel surface |
| Auction with reserve | yes | yes | no | Auction table with reserve and opening bid (`land-desk.tsx:573-632`) |
| Purchase / sale quote + capital gain | no | no | no | `buy_land` / `sell_land` actions have no quote fields (`action-catalog.ts:1234-1253`; `action-fields.ts:930-936`) |
| Weather / next storm outlook | partial | partial | no | Weather strip exists (`weather-strip.tsx`, `weather-card.tsx`) but is not joined to the drainage panel |
| No ids on surfaces | no | no | no | Raw field id, `outletControl` string and record ids in the drainage table (`water-desk.tsx:1809-1814`, `:1883-1887`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |

## Gaps

- **No flood-risk statement.** The server has flood-protection facts (`src/_elysia/app/src/sessions/observation.ts:2447-2490`) and water facts, but no player surface reads them into a `Flood risk` chip or a low-spots brief; the drainage table even says the waterlogging band is `Not published` (`water-desk.tsx:1903-1907`).
- **Standing water is a number, not an alert.** `pondDepthMm` is shown as `N mm` or `none` (`water-desk.tsx:1859-1863`) with no affected acres, no `Standing water` alert and no Inbox notice.
- **Repair is disconnected from the blowout.** The `tile blowout` badge is in the drainage table (`:1848-1852`) while repair lives in the winter checklist (`:1217`, `:2021`); there is no confirm showing damaged acres, cost and yield risk together.
- **No tile installation.** No action installs tile or previews `mm/day` capacity before cost (`water-desk.tsx:1774-1910`).
- **No crop/timing guidance.** Trafficability is a word with a title tooltip (`water-desk.tsx:1889-1896`); there is no wet-tolerant crop suggestion or planting-window link.
- **No purchase/sale economics.** Buy/sell actions have no quote fields (`action-catalog.ts:1234-1253`), so price, closing costs, mortgage, lien and capital gain cannot be shown before commitment.
- **Raw values and ids.** Field ids and `outletControl` strings are printed (`water-desk.tsx:1814`, `:1886-1887`); the prompt requires a select of supported modes.
- **AI trace cannot carry flood reasoning.** No land/flood decision payload reaches the cockpit.

## Proposed UX

- **Parcel card with `Flood risk` chip (reuse `farm-map.tsx` + parcel table):** pair `A soil` with a labelled risk statement from published flood/history facts - `Flood risk - low ground, last flooded Day N` - plus market value, tenure and rent; never a vague blue tint. Use `NotPublished` (`game-ui.tsx:213`) when the engine has no probability.
- **Flood brief:** a small map of low spots, waterway and outlet from the spatial slice (`src/_elysia/app/src/sessions/observation.ts:5024`), with a plain list equivalent (creek, neighbour, habitat distances) and the next storm outlook from `weather-card.tsx`.
- **Standing-water alert:** when `pondDepthMm` is positive (`water-desk.tsx:1816`), an Inbox notice (`inbox-card.tsx:36`) naming affected acres and a drainage panel banner; `no standing water` is stated in words with the last checked day, not a blank overlay.
- **Drainage panel (reuse the existing table):** keep tile/condition/effective mm/day/outlet/trafficability (`water-desk.tsx:1815-1897`), add `Repair` and `Install tile` buttons. Repair confirm shows damaged acres, cost and yield risk of waiting; tile confirm previews capacity before -> after in `mm/day`, bounded to un-drained acres and defaulted to the wettest zone.
- **Outlet picker:** replace raw `outletControl` strings with a select of engine-supported modes, with `blocked` shown as text (`water-desk.tsx:1884-1887`).
- **Planting guidance:** on the crop card, add `Trafficability: not trafficable - wait or improve drainage` with links to the drainage panel and a wet-tolerant crop choice (`crop-desk.tsx` field facts).
- **Zones:** add a 1-6 keyboard table editor (`components/ui/table.tsx`) with acres and yield potential; the map is never the only editor (`water-desk.tsx:1646-1702`).
- **Purchase/sale quotes:** reuse the `ActionDialog` deal block (`action-dialog.tsx:115`) with price, closing costs, down payment, mortgage, lien payoff, net cash and capital gain; pair price with the flood explanation and wet-year history before `Close`.
- **Receipts:** tile, repair, lease, purchase and sale each end with cash/capacity effect via `ReceiptStage` (`action-dialog.tsx:1043`).
- **Modes:** Guided Farm gets the chip, brief and alerts; Manual gets `More tools` -> `Land` and `Water` with schema forms (`schema-form.tsx`); AI cockpit gets a land view with flood alerts and drainage decisions (`decision-trace-panel.tsx`).

## Data and server needs

- Publish a per-field flood-risk statement (probability or recent-history note) and last flood day; today only flood-protection facts on structures/machines are published (`src/_elysia/app/src/sessions/observation.ts:2447-2490`).
- Publish affected acres with `pondDepthMm` and a standing-water flag (`water-desk.tsx:1816`).
- Publish a repair tool with cost and a tile-install tool with a `mm/day` capacity preview; neither is in the current catalog.
- Publish supported outlet modes as a list for the picker (`water-desk.tsx:1823-1826` currently prints a raw string).
- Publish a wet-year crop history flag and a planting-window recommendation.
- Publish purchase/sale quotes with capital gain (`action-catalog.ts:1234-1253` has none).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so water and flood facts are safe to show.

## Accessibility

- Flood risk is text plus an icon, not just a blue tint; standing water is stated in words with affected acres (`water-desk.tsx:1859-1863` needs an alert wrapper).
- Water values carry numbers and units (mm, mm/day, acres) (`water-desk.tsx:1854-1887`).
- The zone map has a table equivalent with acres and yield potential (`water-desk.tsx:1646-1702`).
- Auction and holdings tables are keyboard-navigable (`components/ui/table.tsx`).
- Reduced motion keeps water overlays static (`hooks/use-reduced-motion.ts`).
- Keyboard path: parcel card -> drainage panel -> tile/repair confirm -> receipt -> focus returns to the panel (`action-dialog.tsx:76`, `:284`).
- At 360 px flood brief, drainage panel and auction row stack with no horizontal overflow; repair and bid controls keep 44 px targets; the `Flood risk` chip's accessible name is its full text.

## Player mental model and learnability

- **Prerequisites:** the student knows soil classes exist, water drains through tile and crops need trafficable ground (`water-desk.tsx:1836-1843`).
- **Likely misconception:** the best soil is the safest buy. The parcel card must put `A soil` and `Flood risk` together and the brief must show low spots before purchase.
- **First success:** inspect the flood brief, see the wet zone and repair a tile blowout so the drainage panel shows the water gone.
- **Teaching order:** read the brief, lease or buy, protect drainage, choose a wet-tolerant crop and window, handle storm damage, decide at sale.
- **Safe practice:** the drainage panel and zone map can be inspected before any lease or purchase (`water-desk.tsx:1774-1910`).

## Usability risks

- **Planting into a waterlogged field** - prevention: trafficability and standing water shown before planting (`water-desk.tsx:1889-1896`); recovery: suggest waiting, drainage or another field.
- **Ignoring a blowout until harvest** - prevention: storm alert names damaged acres and cost; recovery: drainage alert offers `Repair` with yield risk of waiting.
- **Overpaying on a wet-year dream** - prevention: purchase quote includes flood explanation and wet-year history; recovery: sale summary shows capital gain against what was made.
- **Drainage capacity read as a guarantee** - prevention: panel shows capacity beside outlet condition and last flood day, with `Flood risk` still on the card (`:1869-1872`); recovery: storm alert names what the tile did not hold.
- **Missing standing water read as dry** - prevention: `no standing water` in words with last checked day; recovery: trafficability explains compaction before planting.
- **Repair confirm hides its cost** - prevention: blowout alert shows acres and cost before `Repair` (`water-desk.tsx:1217`); recovery: refusal keeps the alert and links to crew or cash reason.

## Emotional experience and pacing

- **Before:** attraction to the best dirt on the river, tempered by the flood chip.
- **During:** a gamble managed with drainage, crop choice and timing.
- **After:** a proud wet-year save or an honest loss, with storm receipts to show why.
- **Peak and ending:** the storm-and-repair sequence is the peak; the sale capital-gain summary is the ending.
- **Feeling to remove:** the unfair surprise of a flood that was never signposted.

## Juice and feedback moments

- **Storm damage alert** (level 2): drainage panel shows standing water and damaged acres; reduced motion: static overlay; sound: none.
- **Blowout repaired** (level 3): water overlay recedes and panel returns to normal; reduced motion: instant state change; sound: none.
- **Zone map update** (level 1): zone table reflects acres and yield potential (`water-desk.tsx:1677-1702`); reduced motion: same; sound: none.

## Open questions

- Should flood risk be a probability, a recent-history note, or both (`src/_elysia/app/src/sessions/observation.ts:2447-2490`)?
- How many seasons of wet-year history make the risk fair rather than surprising?
- Does the player learn more from insurance, drainage or crop choice as the first flood lesson?

## Acceptance criteria

- [ ] A student can explain why the river bottom is both the best and the riskiest ground.
- [ ] Flood risk, drainage capacity and outlet condition are visible before planting (`water-desk.tsx:1815-1897`).
- [ ] Storm damage produces an actionable repair, not a silent yield loss.
- [ ] Tile installation and repair visibly change the field's water state.
- [ ] Zones and crop history are visible and persist across seasons (`water-desk.tsx:1646-1702`).
- [ ] Auction bids, purchase and sale show all costs and settle once.
- [ ] Rejections are specific and non-destructive.
- [ ] No outlet mode code, parcel id or tool name appears on a player surface (`water-desk.tsx:1886-1887`).
- [ ] Tile acres are bounded to the field and defaulted to the wettest zone, and the repair confirm shows acres and cost before posting.
- [ ] Each repair, lease, purchase and sale ends in a receipt, and the purchase quote pairs price with the flood explanation (`action-dialog.tsx:1043`).
- [ ] The zone map has a keyboard table equivalent, 360 px has no overflow, axe is clean, and a test names "a blowout repair restores the tile and posts its cost once".

## Core dependencies (out of scope)

- Parcel catalog values, weather and flood events, drainage simulation, soil, zones and NAV are engine-owned (`water-desk.tsx:1815-1897`).
- Whether tile blowouts occur by probability and how repair cost is set are engine rules.
- Crop insurance and water rights are separate features.
- Neighbour auction bid behaviour is engine-driven (`land-plan.ts:237-250`).
