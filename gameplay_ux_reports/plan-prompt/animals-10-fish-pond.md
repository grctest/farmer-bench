# Fish pond aquaculture - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-10-fish-pond.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has a Fish ponds card with grow-out progress, survival, oxygen, disease, structure, season rows and prefilled harvest/stock/manage buttons, and a harvest-ready suggestion and objective exist; but a new player cannot build or sell a pond from the guided UI, the season window has no band, delivered water and work-order status are absent, and the harvest is not a graded receipt.

## What the prompt asks for

- The pond as an enterprise, not an animal: ponds, acres, fingerlings, feed and water.
- Water as the limiting resource: each pond needs its daily acre-foot of flow, and a shortfall hurts growth and survival.
- The season window: stocking, growing and harvest must fit between the pond season's start and end days.
- Harvest timing as a real decision: too early is light fish, too late is mortality and feed cost.
- Grades that matter: harvest health picks A/B/C and the price multiplier.
- An Aquaculture card on the map with pond count and total fish; a Pond detail screen; a season band widget; harvest-ready suggestions.
- Manual enterprise tools (`buildFishPond`, `stockFishPond`, `careForFishPond`, harvest work order, `harvestFishPond`, `sellFish`) in the More Tools index.
- AI build/stock/harvest/sell calls, the work order it created, and the pond outcome.
- The loop: notice acres, fish, days grown of 120, water, season days left, harvest-ready chip -> build/stock/feed/book/harvest/sell -> confirm pond capital, fingerling and feed cost, expected lb, grade band, sale value -> see the harvest lot and sale settlement -> plan the next stocking before the season closes.
- Pond size in acres with live capital; fingerlings bounded at 500 per acre against the pond's size; a bounded harvest date picker inside the season; lots and buyers as pickers.
- A pond header (acres, fingerlings, day of growth, average lb, water delivered versus required, health, season chip) and a season band: a horizontal year bar with the window shaded and today's marker, out-of-season actions disabled with a reason.
- A water gauge (L/acre/day delivered versus required) with a drought note and a source link.
- A feed panel (purchased/applied, cost, expected final weight) and a harvest panel (readiness, expected lb/fingerling, grade forecast from health, work-order status).
- A fish market: lot cards with lb, grade, multiplier and the catalog-authoritative unit price; a stale lower price must never appear silently.
- An empty state: "No ponds yet. A pond costs X¢/acre and needs a reliable water source."
- Pre-commit pond capital, fingerling and feed cost, water requirement and expected harvest value range; post-commit growth check-ins, water warnings, harvest result, sale settlement and journal lines.
- Warnings for water shortfall, drought, season ending, overstocking, underfeeding, missing harvest work order, rising mortality and the 21st pond.
- Low-grade fish explained with the 0.85 multiplier path and no cash mint for unsellable fish.
- Stock/harvest dialogs with cash before -> after, feed cost to date, water requirement and an expected lb band labelled an estimate; a sale showing the catalog price the settlement will use.
- A harvest receipt (lb, grade, multiplier) and a settlement receipt (price, multiplier, net), each with a next action, not a toast.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fish ponds card with per-pond status | yes | partial | no | `PondCard` (`animals-desk.tsx:1389-1577`), rendered only when ponds exist (`animals-desk.tsx:2850,3123-3126`) |
| Aquaculture card on the map | no | no | no | `FarmBoard` has fields, herds, buildings and apiary only (`farm-board.tsx:478-500`) |
| Build a pond from the guided UI | no | partial | no | `build_fish_pond` is a server tool (`crop-animal-expansion.ts:473-490`); no catalog entry (`action-catalog.ts:1101-1122`) |
| Stock a pond with the per-acre cap shown | partial | partial | no | `stock-fish-pond` (`action-catalog.ts:1108-1114`); pond picker shows id and acres (`entity-options.ts:203-205`); no 500/acre line |
| Care/feed the pond | partial | partial | no | `manage_fish_pond` button (`animals-desk.tsx:1400,1559-1569`); no ration or feed cost panel |
| Water delivered versus required | partial | no | no | `waterLToday` and `waterLPerAcreToday` rows (`animals-desk.tsx:1526-1535`); the card says delivered water is not published |
| Season window as a band with disabled reasons | partial | partial | no | `inSeason` and `season window` rows (`animals-desk.tsx:1459-1478`); no band; disabled reasons are `title` only (`animals-desk.tsx:1541-1568`) |
| Harvest requires an active work order | partial | partial | no | `harvest_fish_pond` takes `workOrderId` (`action-catalog.ts:1116-1122`); the card prefills only `pondId` (`animals-desk.tsx:1498-1501`); no work-order status |
| Grade forecast from health and multiplier | partial | partial | no | persisted grade row (`animals-desk.tsx:1451-1458`); `gradeBasis` is published (`protocol.ts:2687-2688`) but not shown; thresholds are engine truth (`animal-enterprises.ts:137-142`) |
| Harvest receipt and sale settlement | partial | partial | no | generic receipt (`action-dialog.tsx:895-975`); `sell_fish` is the sole outlet (`crop-animal-expansion.ts:652-710`); no fish lot card |
| Mortality visible before harvest | partial | partial | no | survival/health/oxygen/disease rows (`animals-desk.tsx:1411-1441`); late-harvest estimate (`animals-desk.tsx:1488-1496`); no trend |
| Warnings (drought, season end, overstock, 21st pond) | partial | partial | no | in-season tone (`animals-desk.tsx:1459-1468`); language strings (`language.ts:353-358`); no persistent banner |
| Empty state and first-run teaching | no | no | no | the card is hidden when there are no ponds (`animals-desk.tsx:3123`); the pond objective exists (`tutorial.ts:160-165`) |
| Harvest-ready suggestion | yes | no | no | `suggestions.ts:304-319` |
| AI build/stock/harvest/sell outcome | no | no | partial | decision trace names tools only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No guided way to start and no empty state: `PondCard` is hidden until a pond exists (`animals-desk.tsx:3123`), `build_fish_pond` has no catalog chore (`action-catalog.ts:1101-1122`), so a Guided Farm student must find the Manual tool index before the "Harvest a fish pond" objective (`tutorial.ts:160-165`) is reachable, and the prompt's empty-state sentence has nowhere to render.
- No season band and no visible disabled reason: the card prints "In season: yes/no" and the window as text rows (`animals-desk.tsx:1459-1478`), with no shaded year bar, today marker or next valid date, and out-of-season reasons are hover-only `title` text on disabled buttons (`animals-desk.tsx:1541-1568`), not in the accessible name.
- Delivered water is missing by design: the card says it is not published (`animals-desk.tsx:1526-1535`), although the engine computes farm-wide pond supply and drought severity (`animal-enterprises.ts:445-452,836-880`). There is no gauge, no drought note and no source link.
- No work-order status: harvest takes a `workOrderId` (`action-catalog.ts:1116-1122`) but the card shows none, and the engine can book a proposed order and return `QUEUED` (`crop-animal-expansion.ts:583-650`), which the UI does not explain.
- Grade is a persisted past value, labelled "(persisted)" (`animals-desk.tsx:1451-1458`), not a forecast from health; `gradeBasis` (`protocol.ts:2687-2688`) and the health thresholds (`animal-enterprises.ts:137-142`) are not surfaced.
- No fish lot card and no sale receipt: `sell_fish` is the sole outlet (`crop-animal-expansion.ts:652-710`), the market has no fish-specific lot view, and the generic receipt only prints `*Cents` details (`action-dialog.tsx:913-930`).
- No pond cap counter: the 20-pond limit (`animal-enterprises.ts` pond limit, refusal in `language.ts:355`) appears only when refused, and the header says "N ponds" (`animals-desk.tsx:1406-1408`).
- Mortality is a snapshot, not a story: survival, oxygen and disease are rows (`animals-desk.tsx:1411-1441`), with no before/after or "fish died before harvest" journal line ("View loss" in the prompt).
- The water requirement is shown as a number of litres but not against the pond's supply, and there is no drought severity note even though the engine has one (`animal-enterprises.ts:445-452`).
- No feed cost or expected final weight panel; the feed leg of the enterprise is invisible.
- No pond warnings as a persistent banner; the season tone and the language strings are the only signal (`language.ts:353-358`).
- The Aquaculture map card and the AI aquaculture view do not exist; the farm map has no pond entity (`farm-board.tsx:478-500`).

## Proposed UX

- **Aquaculture card on the map** beside the apiary card: pond glyph, "2 ponds · 3,400 fish · 1 harvest ready", and a click that opens the Animals desk scrolled to the ponds.
- **Pond header**: "Pond P-1 · 4 ac · 2,000 fingerlings · day 84 of 120 · 1.1 lb avg · water 7,800 of 8,000 L today · season 146 days left", with a harvest-ready chip.
- **Season band**: a horizontal year bar with the season window shaded, today's marker, and a text line "day 184: inside the season, 146 days left"; clicking a disabled action explains "Harvest reopens day 60" with the next valid date.
- **Water gauge**: delivered versus required, a drought note when severe, a link to the water source, and "no reading today" kept distinct from zero; **feed panel**: feed applied, cost to date, expected final weight, and the underfed/overfed band.
- **Harvest dialog**: readiness meter, expected lb/fingerling as an estimate, grade forecast from health with the basis, the active work order or a "Book harvest" one-click, cash before -> after, and the water/season state beside the choice.
- **Harvest receipt**: a lot card with lb, grade, multiplier and "Sell fish" / "View lot"; a sale settlement receipt with catalog price, multiplier and net.
- **Fish market lot card**: lb, grade, multiplier and the catalog-authoritative unit price, with a stale-price banner if the quote no longer matches.
- **Warnings strip**: water shortfall, drought, season ending, overstock, underfeed, no work order, mortality rising, pond cap.
- **Empty state**: the prompt's sentence plus "Build a pond" and "See water sources".

## Data and server needs

- Publish delivered water per pond (or the farm supply and deficit) and the drought severity, not only the requirement; the engine already computes them (`animal-enterprises.ts:445-452,836-880`).
- Publish the pond harvest work-order id and status on `PondView` (`protocol.ts:2667-2692`), so the card can show "Work order: active" instead of a bare id input.
- Publish `gradeBasis` (already in the view) and a `gradeForecast` from health thresholds (`animal-enterprises.ts:137-142`), separate from the persisted last-harvest grade.
- Publish the pond cap and current count, and the fish price lot row (grade, multiplier, unit price) used by `sell_fish`.
- Publish a mortality or loss delta since the last turn, not only the survival snapshot, plus the feed cost to date and expected final weight.
- Expose `build_fish_pond`, `create_fish_harvest_work_order` and `sell_fish` as catalog actions with field, acres and lot pickers, so Guided Farm can start and finish the chain.
- Add the fish lot to the market desk's product list with its grade multiplier.

## Accessibility

- Keyboard path: map -> Aquaculture -> pond -> action; the harvest dialog must trap focus and return it to the pond's Harvest button (`action-dialog.tsx:137`).
- Water status must be text plus gauge, never colour alone (the current line is text, `animals-desk.tsx:1526-1535`); reduced motion: no water animation and the gauge updates instantly.
- lb, cents and days need tabular figures and units; the pond rows use the shared `LineTable`, which prints values as strings (`animals-desk.tsx:1525`).
- The season band needs a text equivalent ("day 184: inside the season, 146 days left") and a table fallback at 360 px, where the season band and water gauge must fall back to text in one column; the pond rows already stack, but the progress bar (`animals-desk.tsx:1517-1524`) and long season strings need wrapping.
- Axe: "out of season" and the disabled reason must be in the action's accessible name, not only in `title` (`animals-desk.tsx:1541-1568`).

## Player mental model and learnability

- **Prerequisites:** fish grow in water, need feed, and are harvested and sold by weight.
- **Likely misconception:** a pond is just a container. Water flow, season and a harvest work order all gate the enterprise, so the pond header must show water delivered versus required every day.
- **First success:** build one pond, stock fingerlings and watch average lb rise across the 120-day grow-out.
- **Teaching order:** build and stock -> daily water and feed -> the season window -> booking the harvest work order -> harvesting and selling.
- **Safe practice:** the "Build -> Stock and feed -> Harvest and sell" chain before a second pond or water-source upgrades appear.

## Usability risks

- **Harvesting without a work order** - prevention: the harvest tab shows the work-order status and the action is disabled without one; recovery: "Book harvest" is one click from the error.
- **Stocking past 500 fingerlings per acre** - prevention: the stock form shows the per-acre limit against the pond size; recovery: "Adjust stock" keeps the entered count.
- **Ignoring the season window** - prevention: the season band shades the window and disables out-of-season actions with a visible reason; recovery: the band shows days left and the next valid date.
- **Trusting a stale fish price** - prevention: the lot card shows only the catalog-authoritative price; recovery: the settlement is the same number the player saw.
- **A missing water reading read as zero delivered** - prevention: "no reading today" is distinct from 0 L and the gauge keeps the last reading with its date; recovery: the water source link explains the gap.
- **Harvesting while out of season** - prevention: the action is disabled with the season reason and the next valid date; recovery: "See season window" from the disabled control.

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
- Should early harvest ever be right, or is it always a mistake that teaches patience?

## Acceptance criteria

- [ ] A student can build, stock, feed, harvest and sell without reading JSON or a tool name.
- [ ] Building, stocking, harvesting and selling show a preview and confirmation.
- [ ] Harvests and sales appear in the journal/inbox and are inspectable.
- [ ] The season window gates stocking, harvest and sale with a plain visible reason.
- [ ] The water requirement is visible daily against delivered water, and a shortfall affects the pond.
- [ ] Harvest requires an active work order and the UI explains how to book one.
- [ ] Grade and multiplier are shown from pond health at harvest, not chosen by the player.
- [ ] Low-grade or unsellable fish have an explained path and no cash mint.
- [ ] Early and late harvest consequences are explained before the player commits.
- [ ] Mortality is visible before harvest.
- [ ] A second pond cycle is possible.
- [ ] Every number (acres, fingerlings, lb, days) is bounded, unit-labelled and defaulted; harvest weight and grade are estimates until the harvest posts.
- [ ] Stock, harvest and sale dialogs show water, season and work order beside the choice and cash before -> after before commitment.
- [ ] Harvest and sale end on an in-dialog receipt and also post to the journal/inbox.
- [ ] The fish price on the lot card is the same authoritative number the settlement uses; a stale price is never shown silently.
- [ ] A test would fail if harvest became possible without an active work order or if the season window stopped gating the actions.

## Core dependencies (out of scope)

- Growth, mortality, grade thresholds, water demand and drought severity are engine calibration.
- Fish prices and grade multipliers are catalog/engine truth.
- Water rights, well capacity and drought come from the water and weather systems.
- Harvest work-order resource binding is a scheduler/worker system detail.
