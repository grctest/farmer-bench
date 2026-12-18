# Fish pond aquaculture - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-10-fish-pond.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A real `PondCard` lives in the Animals desk and publishes acres, fingerlings, health, survival, oxygen, disease pressure, structure, ration, grade, season window, grow-out progress and a harvest-ready badge (`src/_astro/src/components/game/animals-desk.tsx:1488-1678`), with a typed `PondView` on the wire (`src/_elysia/app/src/protocol.ts:3116-3143`). Three chores — status, stock, harvest — are catalogued (`src/_astro/src/game/action-catalog.ts:1105-1126`), a ready-pond suggestion exists (`src/_astro/src/game/suggestions.ts:307-318`), and a tutorial milestone names pond harvest (`src/_astro/src/game/tutorial.ts:162-166`). But the enterprise loop is broken in three specific places: there is no build-pond or pond-care action in the catalog, the water line says "delivered water is not published; the care action is what tops the pond up" (`animals-desk.tsx:1629-1638`), and work-order status is printed verbatim from the engine (`src/_astro/src/components/game/work-orders-desk.tsx:279-281`, `:402`) rather than in player words. The sale-and-grade ending (`sellFish`, catalog price, multiplier) has no dedicated surface at all.

## What the prompt asks for

- Teach the pond as an enterprise (ponds, acres, fingerlings, feed, water), not as an animal.
- Water as the limiting resource: daily acre-foot flow, delivered versus required, felt in growth and survival.
- A season band: stocking, grow-out and harvest inside a start/end window, with out-of-season actions disabled and explained.
- Harvest timing as a real decision: early = light fish; late = mortality and feed cost.
- Grades A/B/C from health with a price multiplier, shown at harvest and sale.
- A pond header, season band, water gauge, feed panel, harvest readiness and fish-market lot cards.
- Manual tools (`buildFishPond`, `stockFishPond`, `careForFishPond`, harvest work order, `harvestFishPond`, `sellFish`) with schema forms.
- Receipts for stock, harvest and sale; sale uses the catalog-authoritative price, never a stale lower price.
- Empty state: "No ponds yet. A pond costs X¢/acre and needs a reliable water source."
- Accessibility: season-band text equivalent, 360 px single-column fallback, 44 px targets, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond card: acres, fish, grow-out, health, season | yes | partial | no | `PondCard` `animals-desk.tsx:1500-1595`; `PondView` `protocol.ts:3116-3143` |
| Grow-out progress vs 120-day window | partial | partial | no | `Progress` `:1617-1627`; `growthTargetDays`/`daysRemaining` `protocol.ts:3122-3126` |
| Water delivered vs required | no | no | no | "delivered water is not published" `animals-desk.tsx:1629-1638`; only `waterLPerAcreToday` `protocol.ts:3133-3134` |
| Season band with today marker | partial | no | no | season window text row `animals-desk.tsx:1567-1575`; no band; `workWindowState` `work-window.ts:58-118` unused here |
| Out-of-season actions disabled with reason | partial | partial | no | buttons use `action.available`/`action.reason` `:1640-1675`; no season-specific copy |
| Stock fingerlings with per-acre limit | partial | partial | no | `stock_fish_pond` catalog `action-catalog.ts:1112-1117`; pond picker `entity-options.ts:203-205`; cap from `language.ts:364` |
| Care / feed / water check | no | no | no | `manage_fish_pond` found in desk `animals-desk.tsx:1499` but not catalogued; no feed input |
| Build a pond | no | no | no | no `build_fish_pond` in `action-catalog.ts`; only `FIELD_ALREADY_PONDED` copy `language.ts:588` |
| Harvest with work-order gate | partial | partial | no | `harvest_fish_pond` + `workOrderId` prefills `action-catalog.ts:1120-1126`; `pondPrefill` only maps `pondId` `animals-desk.tsx:1478-1486` |
| Work-order status in player words | no | no | no | engine status printed verbatim `work-orders-desk.tsx:279-281`, `:402` |
| Grade A/B/C from health, multiplier at sale | partial | no | no | `grade`/`gradeBasis`/`gradeSettlementInput` `protocol.ts:3140-3142`; grade row `(persisted)` `animals-desk.tsx:1548-1555`; no sale surface |
| Fish-market lot cards with authoritative price | no | no | no | no fish lot/price component; `sellFish` not in catalog |
| Mortality / late-harvest warning | partial | no | no | `daysPastMaturity` + `lateHarvestMortalityEstimatePct` rows `animals-desk.tsx:1576-1594` |
| Harvest-ready suggestion | yes | no | no | `suggestions.ts:307-318`; tutorial `tutorial.ts:162-166` |
| Receipt stage for harvest/sale | partial | partial | no | generic receipt `action-dialog.tsx:115`, `:493`; no fish-specific lines |
| Empty state with cost and water source | no | no | no | no pond empty state in `PondCard` |
| AI cockpit build/stock/harvest/sell | no | no | partial | tool-name trace only `decision-trace-panel.tsx:86-103` |

## Gaps

- Water is the prompt's central lesson but is unrepresented. The card says "delivered water is not published; the care action is what tops the pond up" (`animals-desk.tsx:1636-1638`); `PondView` has `waterLPerAcreToday`/`waterLToday` only (`protocol.ts:3133-3134`), no delivered value, no drought severity and no source link.
- No build-pond chore exists. `action-catalog.ts:1105-1126` lists only status, stock and harvest; `language.ts:588` has a `FIELD_ALREADY_PONDED` refusal, so the engine knows ponds but the UI offers no build entry and no per-acre capital preview.
- No care/feed action is catalogued. The desk looks for `manage_fish_pond` (`animals-desk.tsx:1499`) but nothing publishes it; the "ration" row (`:1545-1547`) is read-only.
- The harvest work-order gate is half-wired. The catalog names `workOrderId`/`work_order_id` prefills (`action-catalog.ts:1126`), but `pondPrefill` only looks for `pondId`/`pond_id` (`animals-desk.tsx:1478-1486`), and the work-order board prints the engine status word verbatim (`work-orders-desk.tsx:279-281`, `:402`) — no "Waiting to activate" translation.
- No season band. The card shows a "day A-B" text row (`animals-desk.tsx:1571-1575`) and a grow-out `Progress` (`:1617-1627`), but the reusable `workWindowState`/`workWindowText` helpers (`work-window.ts:58-134`) are not used for ponds, and out-of-season buttons carry only the generic `action.reason` title.
- Grade never resolves at a sale surface. `PondView.grade` is displayed as "(persisted)" (`animals-desk.tsx:1548-1555`) and `gradeSettlementInput` is a bare badge (`:1613-1615`); there is no lot card showing lb × multiplier × catalog price.
- Early/late harvest consequences are only numeric warnings (`daysPastMaturity`, `lateHarvestMortalityEstimatePct` at `:1576-1594`); there is no pre-commit sentence explaining the trade.
- Empty state is missing; a farm with no ponds simply renders an empty `PondCard` with no cost or water-source guidance.
- No AI cockpit pond view beyond tool names (`decision-trace-panel.tsx:86-103`).

## Proposed UX

- **Aquaculture card on the farm map** linking to an **Aquaculture/Pond detail** screen: header with acres, fingerlings/fish, days grown of target, average lb, water delivered vs required, health, season chip and harvest-ready badge (reuse `PondCard` rows at `animals-desk.tsx:1510-1595`).
- **Season band**: reuse `workWindowState`/`workWindowText` (`work-window.ts:58-134`) to draw a year strip with the pond season shaded and today's marker, plus text "day 184: inside the season, 146 days left." Out-of-season stock/harvest buttons read "Out of season — next valid day 61" on their face.
- **Water gauge**: a daily delivered-vs-required bar ("18,000 L delivered / 24,000 L required · drought: moderate") with a source link. If the reading is missing, say "no reading today" and keep the last reading with its date — never 0 L.
- **Build-pond dialog** (new Manual entry + Guided Farm suggestion): acres stepper (default 1), per-acre capital, 20-pond cap, cash before → after, water-source requirement note, and a receipt adding the pond to NAV.
- **Stock dialog**: fingerling count bounded 0-500/acre with the pond's own limit shown against its size; cost, expected lb band labelled estimate; receipt posts the stocked count.
- **Feed/care dialog**: ration and cost per fingerling, current oxygen and disease pressure; no-op nights say "no change," not "applied."
- **Harvest flow**: keep the work-order gate, but translate status to "Waiting to activate"/"Activated"/"Completed" and prefill both `pondId` and `workOrderId`. The harvest dialog previews lb band, grade forecast from health, early/late consequences, then ends on a receipt (lb, grade, multiplier) with "Sell lot" and "Harvest another."
- **Fish-market lot card**: lb, grade, multiplier and the catalog-authoritative price per lb; the sale dialog shows that same number and a settlement receipt (price, multiplier, net). A stale lower price must never appear silently.
- **AI cockpit**: build/stock/harvest/sell job cards with the chosen window, work order and resulting mortality, at juice level 0-1.

## Data and server needs

- Publish delivered water and a drought-severity label per pond, plus the water source id/name; `PondView` currently has only requirement figures (`protocol.ts:3133-3134`).
- Publish a build-pond chore with per-acre capital, the 20-pond cap and current count; no chore exists in `action-catalog.ts`.
- Publish a care/feed chore with ration input, or stop the desk from looking for `manage_fish_pond` (`animals-desk.tsx:1499`).
- Publish `workOrderId` as a prefillable key in `pondPrefill` (`animals-desk.tsx:1478-1486`) and translate engine status words to player words in `work-orders-desk.tsx:279-281`, `:402`.
- Publish a structured harvest receipt with lb, grade, grade basis and multiplier, plus a fish lot with the catalog-authoritative price; today grade is a persisted string (`protocol.ts:3140-3142`).
- Publish season start/end as a `WorkWindowSpec` so `work-window.ts` can drive the band; today they are two numbers in `PondView` (`protocol.ts:3135-3138`).
- Redaction: pond ids stay as hover titles; visible labels are "Pond <name> · <acres> ac" as `entity-options.ts:203-205` already does.

## Accessibility

- Keyboard path: farm map → Animals desk → pond card → action dialog; the card's harvest/stock/care buttons are real buttons with `disabled`/`title` (`animals-desk.tsx:1642-1675`), so keep that and add Escape/focus return from the dialog (`action-dialog.tsx:264`, `:312-314`).
- Water status must be text + gauge, never colour alone; the oxygen/disease rows already attach tone to text (`animals-desk.tsx:1522-1540`).
- lb, ¢ and days use `tabular-nums` (the shop and weather surfaces already do; mirror in the new pond panels).
- The season band needs a text equivalent — `workWindowText` (`work-window.ts:120-134`) supplies one.
- Reduced motion disables water animation; at 360 px the band and gauge fall back to one column with no horizontal overflow, and harvest/stock controls keep 44 px targets.
- Axe must be clean on the pond screen and harvest dialog; "out of season" must be in the disabled action's accessible name, not only a grey style.

## Player mental model and learnability

- **Prerequisites:** fish grow in water, need feed, are harvested and sold by weight.
- **Likely misconception:** a pond is just a container. Water flow, season and a harvest work order all gate it, so the header must show delivered versus required every day (today it cannot — `animals-desk.tsx:1636-1638`).
- **First success:** build one pond, stock fingerlings and watch average lb rise across the grow-out; the `Progress` bar (`:1617-1627`) is the closest existing feedback.
- **Teaching order:** build and stock → daily water and feed → season window → booking the harvest work order → harvest and sell. The current catalog jumps straight to stock/harvest.
- **Safe practice:** the "Build → Stock and feed → Harvest and sell" guided chain, using the existing pond-harvest tutorial (`tutorial.ts:162-166`) and ready-pond suggestion (`suggestions.ts:307-318`) before a second pond.

## Usability risks

- **Harvesting without a work order** - prevention: harvest tab shows work-order status and disables without one; recovery: "Book harvest" one click away (the prefill gap at `animals-desk.tsx:1478-1486` must be fixed).
- **Stocking past 500 fingerlings per acre** - prevention: form shows limit against size (copy exists at `language.ts:364`); recovery: "Adjust stock" keeps the entered count.
- **Ignoring the season window** - prevention: band shades the window and disables with a reason; recovery: band shows days left and next valid date.
- **Trust risk — stale fish price** - prevention: lot card shows only the catalog-authoritative price; recovery: settlement is the same number the player saw.
- **Missing water reading read as zero delivered** - prevention: "no reading today" distinct from 0 L, keep last reading with date; recovery: source link explains the gap.
- **A disabled harvest with invisible reason** - prevention: button says "Out of season — next valid day 61" or "No work order"; recovery: the reason opens the season band / work-order board.

## Emotional experience and pacing

- **Before:** calm project ownership — water waiting for purpose.
- **During:** patient tending with a low hum of water-worry in dry spells; the grow-out bar marks time.
- **After:** a graded harvest that feels earned by months of small care, then a graded sale.
- **Peak and ending:** the harvest haul is the peak; the graded settlement is the ending. Remove boredom — the season band and growth check-ins must mark time visibly.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings shimmer into the pond and the count posts; reduced motion: count update; sound: none.
- **Harvest** (level 3): the net fills and lb counts to the final weight with the grade stamp; reduced motion: final lot values; sound: splash, opt-in.
- **Water shortfall** (level 1): the daily gauge drops below required with a drought note; reduced motion: same; sound: none.
- **Fish sale** (level 2): the lot card applies the grade multiplier and unit price; reduced motion: final figures; sound: none.

## Open questions

- Is a 120-day grow-out too passive, or do water events keep it interesting?
- Does the grade-from-health rule read as fair when the multiplier only appears at harvest?
- Should early harvest ever be right, or is it always a mistake that teaches patience?

## Acceptance criteria

- [ ] A student can build, stock, feed, harvest and sell without reading JSON or a tool name.
- [ ] Building, stocking, harvesting and selling show a preview and confirmation.
- [ ] Harvests and sales appear in the journal/inbox and are inspectable.
- [ ] The season window gates stocking, harvest and sale with a plain reason.
- [ ] Water requirement is visible daily and a shortfall affects the pond.
- [ ] Harvest requires an active work order and the UI explains how to book one in player words.
- [ ] Grade and multiplier come from pond health, not a player choice.
- [ ] Low-grade or unsellable fish have an explained path and no cash mint.
- [ ] Early and late consequences are explained before commitment.
- [ ] Every number (acres, fingerlings, lb, days) is bounded, unit-labelled and defaulted; lb/grade are estimates until harvest posts.
- [ ] Stock/harvest/sale dialogs show current state (water, season, work order) beside the choice and cash before → after.
- [ ] The price on the lot card is the same authoritative number the settlement uses.
- [ ] At 360 px the band, gauge and dialogs have no horizontal overflow and axe is clean.
- [ ] A test would fail if harvest became possible without a work order or the season window stopped gating actions.

## Core dependencies (out of scope)

- Growth, mortality, grade thresholds, water demand and drought severity are engine calibration.
- Fish prices and grade multipliers are catalog/engine truth; the UI can only display the published value.
- Water rights, well capacity and drought come from the water and weather systems.
- Harvest work-order resource binding is a scheduler/worker system detail; the UI reads status, it does not set it.
