# Fish pond aquaculture - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-10-fish-pond.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the full fish-pond tool chain exists in the engine, but the dashboard has no Aquaculture card, season band, water gauge, grade forecast or fish-lot market.

## What the prompt asks for

- An Aquaculture card on the map with pond count and total fish, plus a Pond detail screen with acres, fish, day of growth, average lb, water delivered vs required, health and season chip.
- A season band: a horizontal year bar with the pond season window shaded and today's marker; out-of-season actions disabled with a reason.
- Build up to 20 ponds at a per-acre capital cost (added to NAV); stock up to 500 fingerlings/acre (over-stocking refused); feed; care for the pond.
- A daily water gauge (L/acre/day delivered vs required) with a drought-severity note and a source link.
- A harvest work order that must be active before harvesting; harvest moves fish into inventory with a persisted grade.
- A fish market with lot cards (lb, grade, multiplier, unit price); the price is catalog-authoritative and a stale lower price must never silently appear.
- A readiness meter, expected lb/fingerling and grade forecast (A/B/C from health).
- Warnings: water shortfall, drought, season ending, overstocking, underfeeding, missing harvest work order, mortality rising, 21st pond.
- Low-grade fish have an explained 0.85 multiplier path and any diversion/rejection; no cash is minted for unsellable fish.
- Early vs late harvest consequences explained before committing; mortality visible before harvest.
- Tutorial chain, harvest work order and grade forecast after the first harvest, multiple ponds.
- Pond care/feeding/harvest as work orders, crew and equipment coverage, automation support.
- Keyboard path, text+gauge water status, tabular units, season band text equivalent, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Aquaculture card and Pond detail | no | no | no | `farm-board.tsx` has fields, herds and buildings only; no aquaculture tile or detail |
| Season band with window and today marker | no | no | no | No season widget anywhere; out-of-season state is only a tool error |
| Build pond, stock, feed, care | partial | partial | partial | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond` appear as specialist rows in More tools / the Manual tool list |
| Daily water gauge and drought note | no | partial | no | Water state is in the pond data returned by `get_fish_pond_status`; no gauge is rendered |
| Harvest requires an active work order | partial | partial | partial | `create_fish_harvest_work_order` and `harvest_fish_pond` exist; the Work orders list in `PlayScreen` is a generic summary |
| Harvest with persisted grade | partial | partial | partial | `harvest_fish_pond` returns the result; no grade card or multiplier explanation |
| Fish market lot cards and authoritative price | partial | partial | partial | `sell_fish` exists; Holdings/Inventory shows only `productId · qty · value`, no grade or multiplier |
| Grade forecast and readiness meter | no | no | no | No pond projection or chart |
| Warnings and 20-pond cap messages | partial | partial | no | Journal Alerts tab text; cap message is a tool response |
| Low-grade explained path, no cash mint | no | no | no | No UI explains the 0.85 multiplier or diversion |
| Early vs late harvest consequences | no | no | no | No preview beyond a generic dry-run summary |
| Chores/work orders and equipment coverage | partial | partial | no | `PlayScreen` lists work orders; `workforce-panel.tsx` does not show harvest crew/equipment |
| AI pond decisions | no | no | no | `AIScreen.tsx` raw log; transcript names only |

## Gaps

- `view-model.ts` has no aquaculture model; `FarmView` has fields, herds, buildings and weather only.
- `holdings-card.tsx` has no Fish section, and the inventory row cannot show grade/multiplier.
- `action-catalog.ts` has no pond verbs; the fish tools are specialists buried in More tools with tool-name badges.
- `suggestions.ts` never says "pond harvest ready" or "season ending"; `tutorial.ts` has no aquaculture objectives.
- `journal-panel.tsx` cannot show a harvest result card with grade, multiplier or a mortality cause.
- `schema-form.tsx` renders pond, stocking and harvest arguments as raw fields with no season, water or cap context.
- The Work orders card is a generic `summarizeEntity` list, not a pond-linked harvest order with status chips.

## Proposed UX

- **Aquaculture card:** pond count, total fish, a harvest-ready icon and days left in the season.
- **Pond screen header:** acres, fingerlings/fish, day of growth, average lb, water delivered vs required, health and season chip.
- **Season band:** a horizontal year bar with the pond season shaded and a "today" marker; a text line ("day 184: inside the season, 146 days left"). Stock, harvest and sale buttons are disabled outside the window with the reason.
- **Water:** daily gauge (L/acre/day delivered vs required) with a drought-severity note and a "Check water source" link.
- **Feed:** feed purchased/applied, cost and expected final weight.
- **Harvest:** readiness meter, expected lb/fingerling, grade forecast A/B/C from health, and a work-order status row (`needs_activation`, active, completed) with "Book harvest".
- **Fish market:** lot cards with lb, grade, multiplier and unit price; the catalog price is displayed with its as-of source. A low-grade lot shows "0.85x - explained" and any diversion instead of a cash figure.
- **Flow:** build -> stock -> feed/care (water watch) -> book harvest -> harvest -> sell -> restock before season end.

## Data and server needs

- Add an `AquacultureView` to `TurnContext` with ponds (acres, fish, growth day, avg lb, water delivered/required, health, season), plus a season window and a harvest work-order status.
- Expose fish lot grade and multiplier from the catalog and ensure the UI never computes its own price.
- Add a `fishLot` section to inventory rows or a dedicated market view; include the grade source.
- Emit harvest and sale settlements as `InboxEntryView` entries with lb, grade, multiplier and value.
- Add season-window metadata to the tool schema/context so the UI can disable actions with a reason.
- Link the harvest work order to the pond id so the Work orders list can group and deep-link.

## Accessibility

- Keyboard path map -> aquaculture -> pond -> action; the harvest dialog traps focus.
- Water status uses text plus gauge, never color alone.
- lb, ¢ and days use tabular figures with units.
- The season band has a text equivalent.
- Reduced motion disables the water animation.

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
