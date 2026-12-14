# Fish pond aquaculture - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-10-fish-pond.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pond engine is complete (season window, water demand, oxygen, disease, grades, the sole fish outlet) and even projected into the turn context, but no dashboard component reads the pond projection, so the enterprise exists only as specialist tool forms and generic records.

## What the prompt asks for

- An Aquaculture card on the map with pond count and total fish, plus a Pond detail screen: acres, fish, day of growth, average lb, water delivered vs required, health and a season chip.
- A season band: a year bar with the pond season shaded and today's marker; out-of-season actions disabled with a reason.
- Build up to 20 ponds at per-acre capital (added to NAV); stock up to 500 fingerlings/acre (over-stocking refused); feed; care for the pond.
- A daily water gauge (L/acre/day delivered vs required) with a drought-severity note and a source link.
- A harvest work order that must be active before harvesting; harvest moves fish into inventory with a persisted grade.
- A fish market with lot cards (lb, grade, multiplier, unit price); the price is catalog-authoritative and a stale lower price must never silently appear.
- A readiness meter, expected lb/fingerling and a grade forecast (A/B/C from health).
- Warnings: water shortfall, drought, season ending, overstocking, underfeeding, missing harvest work order, mortality rising, 21st pond.
- Low-grade fish have an explained 0.85 multiplier path and any diversion/rejection; no cash is minted for unsellable fish.
- Early vs late harvest consequences explained before committing; mortality visible before harvest.
- A tutorial chain, the harvest work order and grade forecast after the first harvest, multiple ponds.
- Pond care/feeding/harvest as work orders with crew and equipment coverage and automation support.
- Keyboard path, text + gauge water status, tabular units, a season band text equivalent and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aquaculture card and pond detail | no | no | no | `desks.ponds` is projected (`protocol.ts:951`) but no `_astro` file reads it; pond records only appear generically in the Water & Energy desk (`water-desk.tsx:25-31`, `:310`) |
| Pond header (acres, fish, growth, water, health, season) | no | partial | no | `fishPondStatus` computes it all (`animal-enterprises.ts:375-420`); the observation projection keeps only id, field, acres, fingerlings, days, readiness and health (`observe-views.ts:4719-4734`); nothing renders it |
| Season band with today marker | no | no | no | The season constants and `inSeason` exist (`animal-enterprises.ts:411-415`, `:431-441`) with `OUT_OF_SEASON` refusals (`:1218`, `:1302`); no widget anywhere |
| Build, stock, feed, care | partial | partial | partial | Specialist tools only: `build_fish_pond` (`crop-animal-expansion.ts:473`), `stock_fish_pond` (`:550`), `manage_fish_pond` (`:739`); no catalog verbs |
| Daily water gauge and drought note | no | no | no | `waterDeliveredLToday` and `waterShortagePct` are persisted (`animal-enterprises.ts:219-220`); no gauge; the Water desk shows only a generic record |
| Harvest requires an active work order | partial | partial | partial | `create_fish_harvest_work_order` (`:514`) and `harvest_fish_pond` (`:583`); the Work orders card is a generic entity list (`PlayScreen.tsx:558-562`) with no pond link |
| Harvest with persisted grade | partial | partial | partial | `fishGrade` derives A/B/C from health (`animal-enterprises.ts:366-373`) and the grade is in the observation (`observe.ts:3813-3821`); no harvest card or multiplier explanation |
| Fish market lot cards and authoritative price | partial | partial | partial | `sell_fish` is the sole lawful outlet (`animal-enterprises.ts:1553-1610`); inventory shows only `productId · qty · value` (`holdings-card.tsx:119-138`) |
| Readiness meter and grade forecast | no | no | no | `harvestReady` is projected (`observe-views.ts:4728`) but no meter or forecast exists |
| Warnings and the 20-pond cap | partial | partial | no | Pond alerts exist (`observe-alerts.ts:1811-1860`); the Alerts tab is plain text (`journal-panel.tsx:346-362`) |
| Low-grade path, no cash mint | partial | partial | no | The engine refuses unsound lots (`animal-enterprises.ts:1538-1553`); no UI explains the 0.85 multiplier or diversion |
| Chores/work orders and equipment coverage | partial | partial | no | Generic work-order list (`PlayScreen.tsx:558-562`); no harvest crew or equipment coverage |
| AI pond decisions | no | no | no | The AI screen links to transcripts (`AIScreen.tsx:969-1007`); no pond decision view |

## Gaps

- The pond projection exists in two places - `desks.ponds` (`protocol.ts:951`) and the observation's `ponds` with grade (`observe.ts:3813-3821`) - and neither is read by any component; the enterprise has no face.
- The projection itself drops the season window, water delivered/required, oxygen, disease, ration, survival and condition that `fishPondStatus` already computes (`animal-enterprises.ts:375-420` vs `observe-views.ts:4719-4734`), so even a first card could not show the water gauge or season band.
- All six pond verbs are specialist tools (`crop-animal-expansion.ts:473-790`); in Guided Farm they are reachable only through More tools with raw tool names.
- The Work orders card does not group or link a fish harvest order to its pond (`PlayScreen.tsx:558-562`), so "harvest needs a work order" is invisible until the tool refuses.
- Fish lots in inventory carry no grade, multiplier or as-of price; the sale is a specialist tool.
- `suggestions.ts:97-341` has no "pond harvest ready" or "season ending" nudge; `tutorial.ts:70-107` has no aquaculture objective.
- No autonomy label on AI-chosen stocking or harvest timing.

## Proposed UX

- **Aquaculture card (Animals desk):** "Aquaculture · 2 ponds · 3,400 fish", a harvest-ready chip, season days left and a water-worry badge; the card opens the pond screen. Empty state: "No ponds yet. A pond costs X¢/acre and needs a reliable water source."
- **Pond screen header:** acres, fingerlings/fish, day of growth of 120, average lb, water today, health band, survival and a season chip.
- **Season band:** a horizontal year bar with the pond season shaded, today's marker and a text line ("day 184: inside the season, 146 days left"); stock, harvest and sale buttons are disabled outside it with the reason and the next valid date.
- **Water card:** a daily gauge of L/acre delivered vs required with a drought-severity note and "Check water source"; a shortfall changes the gauge tone and adds one sentence about growth and survival.
- **Feed card:** feed purchased/applied, cost, ration state (plan/under/over) and expected final weight.
- **Harvest card:** a readiness meter, expected lb/fingerling as a labelled estimate, a grade forecast (A/B/C from health with the threshold table), a work-order status row (`none` / `queued` / `active` / `done`) with "Book harvest", and early-vs-late consequence copy before the confirm.
- **Fish market:** lot cards with lb, grade, multiplier and unit price with the as-of source; a low-grade lot explains the 0.85 multiplier and any diversion instead of showing a cash figure.
- **Primary flow:** build -> stock -> feed/care with the water watch -> book harvest -> harvest -> sell -> restock before the season closes.

## Data and server needs

- Extend the `ponds` projection with the season window, water delivered/required and shortage, oxygen, disease pressure, ration, survival, condition and a persisted grade with its basis (`observe-views.ts:4719-4734`).
- Type `desks.ponds` instead of `unknown` (`protocol.ts:951`), or read the observation's typed pond rows (`observe.ts:3813-3821`).
- Link the fish harvest work order to a pond id so the Work orders list can group and deep-link (`PlayScreen.tsx:558-562`).
- Publish the fish unit price with its source and as-of day, plus the grade multipliers, from the catalog.
- Emit harvest and sale settlements as `InboxEntryView` entries with lb, grade, multiplier and value.
- Add the season-window reason to the action view so buttons can be disabled with a plain sentence.

## Accessibility

- Keyboard path: Animals desk -> Aquaculture card -> pond -> action; the harvest dialog traps focus.
- Water status is text plus gauge ("1,800 of 2,000 L/acre today"), never colour alone.
- lb, ¢ and days use tabular figures with units.
- The season band has a text equivalent and the growth chart has a data table.
- Reduced motion disables the water shimmer; sound is optional and never required.

## Player mental model and learnability

- **Prerequisites:** the student knows fish grow in water, need feed, and are harvested and sold by weight.
- **Likely misconception:** a pond is just a container. Water flow, the season window and a harvest work order all gate the enterprise, so the pond header must show water delivered versus required every day.
- **First success:** build one pond, stock fingerlings and watch average lb rise across the grow-out.
- **Teaching order:** build and stock -> daily water and feed -> the season window -> booking the harvest work order -> harvesting and selling.
- **Safe practice:** the "Build -> Stock and feed -> Harvest and sell" chain in practice mode before a second pond or water-source upgrades appear.

## Usability risks

- **Harvesting without a work order** - prevention: the harvest card shows the work-order status and disables the action without one; recovery: "Book harvest" is one click from the error.
- **Stocking past 500 fingerlings per acre** - prevention: the stock form shows the per-acre limit against pond size; recovery: "Adjust stock" keeps the entered count.
- **Ignoring the season window** - prevention: the season band shades the window and disables actions with a reason; recovery: the band shows days left and the next valid date.
- **Trusting a stale fish price** - prevention: the lot card shows only the catalog-authoritative price with its as-of source; recovery: the settlement repeats the number the player saw.
- **Reading the grade forecast as final** - prevention: the forecast is labelled an estimate with a range while the harvest lot shows the persisted grade and multiplier; recovery: the sale ticket itemizes lb x multiplier x unit price.

## Emotional experience and pacing

- **Before:** calm project ownership - water waiting for purpose.
- **During:** patient tending with a low hum of water-worry in dry spells.
- **After:** a graded harvest that feels earned by months of small care.
- **Peak and ending:** the harvest haul is the peak; the graded sale is the ending. Remove boredom - the season band and growth check-ins should mark time visibly.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings shimmer into the pond and the count posts; reduced motion: count update; sound: none.
- **Harvest** (level 3, milestone): the net fills and the lb counts to the final weight with the grade stamp; reduced motion: final lot values; sound: splash, opt-in.
- **Water shortfall** (level 1): the daily gauge drops below required with the drought note; reduced motion: same; sound: none.
- **Fish sale** (level 2): the lot card applies the grade multiplier and the unit price; reduced motion: final figures; sound: none.

## Open questions

- Is a 120-day grow-out too passive, or do water events keep it interesting?
- Does the grade-from-health rule read as fair when the player only sees the multiplier at harvest?
- Should early harvest ever be right, or is it always a mistake that teaches patience?
- Is the displayed fish price guaranteed at settlement, or can it move between the pond card and the sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The season window gates stocking, harvest and sale with a plain reason.
- [ ] The water requirement is visible daily and a shortfall affects the pond.
- [ ] Harvest requires an active work order and the UI explains how to book one.
- [ ] Grade and multiplier come from pond health at harvest, not a player choice.
- [ ] Low-grade or unsellable fish have an explained path and no cash mint.
- [ ] Mortality is visible before harvest and a second pond cycle is possible.

## Core dependencies (out of scope)

- Growth, mortality, grade thresholds, water demand and drought severity are engine calibration.
- Fish prices and grade multipliers are catalog/engine truth.
- Water rights, well capacity and drought come from the water and weather systems.
- Harvest work-order resource binding is a scheduler/worker system detail.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
- **Still open** (this report's own Gaps):
  - The pond projection exists in two places - `desks.ponds` (`protocol.ts:951`) and the observation's `ponds` with grade (`observe.ts:3813-3821`) - and neither is read by any component; the enterprise has no face. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The projection itself drops the season window, water delivered/required, oxygen, disease, ration, survival and condition that `fishPondStatus` already computes (`animal-enterprises.ts:375-420` vs `observe-views.ts:4719-4734`), so even a first card could not show the water gauge or season band. - still open
  - All six pond verbs are specialist tools (`crop-animal-expansion.ts:473-790`); in Guided Farm they are reachable only through More tools with raw tool names. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The Work orders card does not group or link a fish harvest order to its pond (`PlayScreen.tsx:558-562`), so "harvest needs a work order" is invisible until the tool refuses. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - Fish lots in inventory carry no grade, multiplier or as-of price; the sale is a specialist tool. - still open
  - `suggestions.ts:97-341` has no "pond harvest ready" or "season ending" nudge; `tutorial.ts:70-107` has no aquaculture objective. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - No autonomy label on AI-chosen stocking or harvest timing. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
