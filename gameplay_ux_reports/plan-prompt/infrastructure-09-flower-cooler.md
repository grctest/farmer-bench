# Flower cooler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infrastructure-09-flower-cooler.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the cooler can be built, flower bunches can be held in it and the flower enterprise budget can be read through generic forms, but there is no cooler card, capacity bar, grade forecast, bunch lot list or sale gate anywhere in the dashboard.

## What the prompt asks for

- The cooler as a real building the player builds, places and pays for, with capacity measured in bunches.
- Temperature and humidity setpoints whose effect on stored bunch grade is visible.
- Honest nightly decay: a warm, crowded or failed cooler loses grade; a cool, humid one holds it.
- Decay connected to money: the florist price follows the stored grade.
- The cooler as an enabling tool: grading and selling flowers asks for a working cooler and explains why.
- Running cost, failure, repair and resale so the asset feels owned, not conjured.
- Guided Farm: `Flower cooler` card under `Buildings & works`, `Store in cooler` on the flower harvest, a `Cold storage` chip on flower lots and a `Cooler needed` gate in the florist sale dialog.
- Manual: build/inspect/repair, `Hold flowers`, setpoint form and a storage panel with bunch counts.
- AI cockpit: a cold-chain monitor with capacity, setpoints, nights held, grade forecast, condition and the model's decisions.
- A bunch lot list, grade forecast strip, build dialog, empty state, per-night decay lines, failure Inbox alert, repair path and no silent discarding of bunches.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build and pay for a flower cooler | partial | partial | partial | `build_structure` in `src/farmbench/tools/registry/structures.ts` accepts `structureKind: flower_cooler`; it is reachable only as a specialist form in Guided Farm and the Manual tool list |
| Store bunches with capacity enforcement | partial | partial | partial | `manage_storage` action `hold_flowers` in `src/farmbench/tools/registry/storage.ts` enforces cooler capacity and posts setpoints; no bunch-count UI exists |
| Temperature/humidity setpoints and forecast | no | no | no | `hold_flowers` writes cooler-derived setpoints and ignores caller setpoint keys (`storage.ts`); there is no setpoint control or forecast surface |
| Bunch lot list with grade, nights held, decay | no | partial | no | `observation.ts` aggregates inventory by product and unit, so lot identity, grade and nights held are hidden; raw lot data is only visible as inbox text |
| Grade-based sale price preview | partial | partial | partial | Generic `sell_product` form; no grade, discount or final price is shown before the sale |
| Cooler status, condition and energy cost | no | partial | no | `HoldingsCard` Buildings lists only housings; `repair_structure` exists as a tool but no cooler card shows condition or energy |
| Failure alert and repair | partial | partial | no | Engine alerts reach the Alerts tab in `journal-panel.tsx`; `repair_structure` is a generic form; no cooler-specific inbox card |
| Cold-chain monitor in the AI cockpit | no | no | no | `AIScreen.tsx` shows job logs and progress only; `RunDetail.tsx` shows tool names and codes |

## Gaps

- `src/_astro/src/components/game/shop-dialog.tsx` has no Buildings shelf; the cooler is buried in the specialist tool index behind a structure-kind enum.
- `src/_astro/src/components/play/holdings-card.tsx` shows housings, not structures or infrastructure assets, so the cooler never appears in the farm's holdings.
- `src/_elysia/app/src/sessions/observation.ts` aggregates inventory (`inventoryByProduct`) and drops lot-level grade, storage structure and nights held; the flower enterprise budget is a separate informational tool whose text only lands in the inbox.
- `src/_astro/src/components/game/action-dialog.tsx` previews a dry-run, not capacity-after, grade forecast or expected price.
- `src/_astro/src/components/play/inbox-card.tsx` is a log of read-only results: nothing there can be acted on or linked back to a lot.
- There is no `Store in cooler` verb on a harvest result, no `Cooler needed` gate copy in the sale flow, and no per-night decay line in the journal.
- The AI cockpit has no cold-chain view.

## Proposed UX

- **Flower cooler card (Buildings & works, farm board and holdings):** status chip (`Sellable`, `Warm`, `Failed`), temperature and humidity dials showing current vs target as numbers, a capacity bar `240 / 400 bunches`, a condition bar, `Energy $14/day`, `Nights this season`, and a primary `Hold flowers` action.
- **Bunch lot table:** one row per lot - crop, variety, bunches, grade, nights held, decay per night, `Take out`. Grade chips read `A - premium`, `B - standard`, `Cull`.
- **Grade forecast strip:** `A -> B in 2 nights -> C in 5` at the current setpoints, recomputed when setpoints change or the cooler fails.
- **Build dialog:** cost, footprint, bunch capacity, expected seasonal energy and a note that flowers are graded and sold through it, with a confirm step before cash moves.
- **Store flow:** harvest lot -> `Store in cooler` -> preview shows remaining capacity, current temperature and forecast grade loss -> confirm -> lot card reads `Nights held 0` and the capacity bar fills.
- **Sale gate:** the florist dialog shows `The florist buys graded bunches. This lot is warm / has no cooler history` with `Store and cool` as the next step; when eligible it shows grade, discount and final price before the sale.
- **Failure state:** a red status chip, an Inbox alert and the accelerated decay forecast, with `Repair` showing the cost preview and restoring condition.
- **Empty state:** `No cooler yet. Build one to store cut flowers.` with the build button and a one-line why.
- **Manual:** a `Flowers` section grouping build, hold, take out, inspect and sell, reusing the same panel components.
- **AI cockpit:** a cold-chain strip per run with build/hold/setpoint/repair decisions and the grade forecast the model saw.

## Data and server needs

- Add a `structures` (or `infrastructureAssets`) projection to `TurnContext` in `src/_elysia/app/src/protocol.ts` with kind, capacity, condition, setpoints, load and energy per day; the engine state already exists in `infrastructure-assets.ts`.
- Expose flower lots separately from the aggregated inventory: lot id, crop, variety, bunches, grade, nights held, decay per night, storage structure, value - or extend the inventory projection with these fields when the product is ornamental.
- Extend `PreviewResult.details` for `hold_flowers` with capacity after, forecast grade, nights held and expected sale price; for the sale call, include grade, discount and final price.
- Add an Inbox entry or alert projection for cooler failures that links to the repair action rather than only printing a log line.
- Add a `GET /api/sessions/:sessionId/structures` route (or embed in `SessionDetail`) if the cooler card must deep-link and refresh.
- Keep `redactSeeds` as is; ensure grade and condition fields survive redaction.

## Accessibility

- Temperature, humidity, capacity and condition always carry a number and a unit, not only a dial colour.
- Grade chips use letters plus a word (`A - premium`), never colour alone.
- Dial values can be typed and stepped with arrow keys; the dialog traps focus and restores it to the card.
- Reduced motion keeps the forecast strip static; no information is carried by fan animation.
- On narrow screens the bunch table collapses into stacked cards with labelled rows.
- The capacity bar has an accessible name and value text (`240 of 400 bunches`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build a cooler, store a flower lot and explain why the lot has the grade it does.
- [ ] Capacity in bunches is enforced, and a full cooler refuses with a specific next step.
- [ ] Changing temperature or humidity visibly changes the grade forecast.
- [ ] A failed cooler both blocks selling and speeds spoilage, and repair restores both.
- [ ] The sale price reflects the stored grade and is shown before the sale.
- [ ] Energy cost appears in the journal and the season summary.
- [ ] No path silently discards bunches or mints a cooler for free.

## Core dependencies (out of scope)

- The decay curve, grade discounts, bunch-capacity enforcement, energy formula and the exact enabling-tool gate are engine-owned; the prompt only asks that they be surfaced honestly.
- Whether a cooled lot is a separate storage entity or a field on the lot is an engine data-model decision.
- Player-adjustable temperature/humidity setpoints are engine work today: `hold_flowers` derives setpoints from the cooler and ignores caller values.
- Florist demand and market price curves belong to the sales and marketing features.
- Cooler resale value and lease compensation are engine/finance rules where they exist.
