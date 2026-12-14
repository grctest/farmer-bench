# Laying-hen flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-01-layer-hen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a flock already has a map tile, a Herd page with six tabs and the layer lifecycle verbs in the catalog, but nothing in the dashboard shows eggs/hen/day, the range premium, bedding age before harm, incubator countdowns or batch timelines.

## What the prompt asks for

- Buy a 60-hen starter flock at a published per-head price, choosing coop or coop + range, with the range egg premium visible before commitment.
- A Poultry card on the farmstead map (hens, age, health, eggs today, bedding age, alert) and a Flock detail screen.
- A flock header that always shows hens, age, condition/health, eggs/hen/day, range premium, bedding age and withdrawal.
- Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs, each with a one-line hint; housing capacity bar; siting-risk badges; bedding days-since-change with a refresh preview.
- Ration and water with an adequacy meter, seasonality note and a transition-penalty warning on ration switch.
- Egg collection into inventory with dozens, grade, premium, price preview and a lot-sale flow.
- Treatment/vet with a withdrawal countdown that visibly blocks sales.
- Lifecycle: incubator eggs with a 21-day countdown, chick placement, forced molt with a production dip, spent-hen cull with an age/condition/health quote.
- Flock manure visible in holdings and applicable to a field.
- Pre-harm warnings (heat, stale bedding, withdrawal, near capacity, HPAI/control zone), a persistent depopulation card, and plain-language rejections with the next valid action.
- Chores as assignable work orders, an egg-collector machine card that never hides manual collection, and an AI cockpit flock view with tool calls, reasoning summary, state deltas and rejected-call codes.
- Tutorial chain, full keyboard path, non-color-only status, units, chart alternatives and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a starter flock with price and housing premium | partial | partial | partial | `shop-dialog.tsx:114-123` offers one "Buy livestock" button; `action-catalog.ts:207-213`; `livestock.ts:115-160` has species/head/housing but no price shown |
| Poultry card with eggs today, age, bedding age | partial | no | no | `farm-board.tsx:237-288` shows glyph HEN, head, health band and alert words; `view-model.ts:148-225` carries the data but not eggs or age |
| Flock header with eggs/hen/day, premium, bedding, withdrawal | partial | partial | no | `animals-desk.tsx:630-644` header is id + species; reserves `315-353`; sale block `299-313` |
| Tabbed flock screen with hints | partial | partial | no | `animals-desk.tsx:517-548` has Home/Feed/Health/Breeding/Sell/History; hints rendered `675-679` |
| Range-vs-confinement premium before housing | no | no | no | No premium copy or figure under `src/_astro/src`; housing is only a form enum |
| Ration/water adequacy and switch penalty | partial | partial | partial | Feed tab `animals-desk.tsx:701-710`; reserve meters `herd-plan.ts:371-420`; warning only in `season-plan.ts:175-177` |
| Egg collection and graded lot sale | partial | partial | partial | Collect action `action-catalog.ts:244-253`; generic sale `445-451`; no dozens, grade or premium |
| Incubator, chick placement, molt, cull quote | partial | partial | partial | Poultry verbs `action-catalog.ts:653-724`; lifecycle rows only breeding/calving/lactation `herd-plan.ts:433-467` |
| Health gauges, disease cards, vet, withdrawal countdown | partial | partial | partial | Condition gauge `animals-desk.tsx:355-382`; clocks `herd-plan.ts:281-329`; Health tab `711-721` |
| Manure visible and applicable | partial | partial | no | `manure-desk.tsx:187-469` with guided spread, no flock link |
| Pre-harm warnings and persistent HPAI card | partial | partial | no | Herd-risk suggestion `suggestions.ts:222-258`; map alert words `farm-board.tsx:101-116`; journal alerts `journal-panel.tsx:55-60` |
| Chores, crew coverage, collector machine | partial | partial | no | `workforce-panel.tsx:36-147` lists workers only; no automation assets in `TurnContext` |
| AI flock view with reasoning and rejection codes | no | partial | partial | Domain grouping `decision-trace.ts:25-41`; raw log `AIScreen.tsx:808-830` |
| Tutorial chain for the flock loop | partial | no | no | `tutorial.ts:70-107` has only "Tend an animal" |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The Herd page reads only `herdSections` (`herd-plan.ts:128-235`) plus a few direct keys, so `poultryBatches`, `eggLay`, `flock.photoperiodHours/daysToMolt`, `standstill` and `mineral.copperBand` from `HerdObservation` (`observe.ts:1254-1355`) and `herdDecisionProjection` (`observe-alerts.ts:3681-3700`) never reach a screen.
- `HerdDetailView` (`observe.ts:1367-1382`) publishes a subset but still drops `eggLay`, `flock`, `standstill`, `mineral`, `nutrition` and `withdrawalClocks`, so the desk cannot name the treatment behind a block.
- No Eggs or Lifecycle tab: `HERD_TABS` (`animals-desk.tsx:517-548`) keeps Breeding instead; collecting is a generic quick action (`animals-desk.tsx:1101-1127`) and each herd card shows at most three actions (`animals-desk.tsx:802-805`).
- The shop's Animals tab is a single button (`shop-dialog.tsx:114-123`); there are no species cards, per-head prices or housing comparisons.
- Bedding surfaces only as an alert word after the fact (`farm-board.tsx:105`; `suggestions.ts:238-248`); no days-since chip, threshold or refresh preview even though `husbandry-bedding` exists (`action-catalog.ts:383-392`).
- Layer lifecycle actions are flat quick-action buttons with tool-shaped inputs (`eggs`, `batch_id`) and no batch timeline (`action-catalog.ts:663-724`).
- No HPAI/control-zone card: `standstill` is unread, and disease alerts live only in the journal Alerts tab (`journal-panel.tsx:55-60`).
- AI animal visibility stops at a domain group of tool names with error counts (`decision-trace.ts:25-41`); there is no flock view, reasoning summary or state delta.

## Proposed UX

- **Poultry card (farm board herd row):** species portrait `HEN`, hen count, age, eggs today, a bedding-age chip (green <= 7 d, amber 8-13, red 14+), a range-premium badge and an alert line with icon + text. Selecting it opens the Animals desk with the flock focused.
- **Flock header (Herd page):** a sticky strip of six always-visible facts - hens, age, eggs/hen/day with an estimate marker when derived, range premium, bedding chip, withdrawal chip - plus the mode/autonomy badge. A standstill banner sits directly beneath it.
- **Tabs:** Home, Feed, Eggs, Health, Lifecycle, Sell, History. Breeding stays for mammals only; each tab keeps its one-line hint (the `animals-desk.tsx:675-679` pattern).
- **Home:** housing option cards "Coop" and "Coop + range", each stating capacity, egg price and the premium delta before confirm; siting-risk badges (predation, contamination, overcrowding); a bedding row "9 days since change" with a Refresh button whose preview shows cost, labour and expected recovery.
- **Eggs:** today's collected count labelled settled, tomorrow's band labelled estimate, grade, premium and price per dozen; Collect is primary; Sell lots opens a quantity-price-net dialog; a history table shows daily actuals against the estimate.
- **Feed:** current ration card with adequacy meter, water days remaining, seasonality note; "Switch ration" warns about the transition penalty before it applies.
- **Health:** condition gauge, disease cards with cause, withdrawal clocks each naming the treatment and days, treatment history and a "Call vet" primary.
- **Lifecycle:** a horizontal batch timeline built from `poultryBatches` (incubating -> rearing -> laying -> molt -> finish) with hatch dates, bird counts and days remaining; actions Set incubator eggs, Place chicks, Set lighting, Force molt, Retire birds each open the pre-filled form with preview.
- **Sell:** a cull-recommendation card ("day 405 · health 68% · spent hen · quote 150¢/head") above the quote table; when blocked the button stays visible but disabled with days remaining.
- **Flow after any action:** the dialog closes to a result strip (cash/inventory delta), a journal line and an inbox entry; the flock card and header update; "Add to plan" keeps multi-step chores.
- **Empty state:** "No flock yet. The shop sells a starter flock; a coop with range earns a better egg price."

## Data and server needs

- `TurnContext.herds` is `readonly unknown[]` (`protocol.ts:1200`) passed through as `asArray` (`observation.ts:1190`): type it as a herd view so the desk stops sniffing keys.
- Extend `HerdDetailView` (`observe.ts:1367-1382`) with `eggLay`, `flock`, `standstill`, `mineral`, `nutrition`, `withdrawalClocks` and `poultryBatches`; all already exist on `HerdObservation`.
- Publish `poultryNextActions` (`observe.ts:2397`) in `SessionDetail` so "next step" chips do not re-derive engine logic.
- Add `GET /api/sessions/:sessionId/herds/:herdId` (routes are session-level today) or embed a `herdDetail` map in `SessionDetail` (`protocol.ts:1250-1254`).
- Ensure collected eggs become saleable lots with grade and premium in `desks.sales.saleableLots` (`desk-views.ts:21-25`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for buy/poultry/care calls with cost, expected eggs, premium, withdrawal days and housing headroom.
- Replace the localStorage-only journal (`language.ts:78-152`) as the only result record: add herd-linked results to `SessionDetail.inbox`.
- Keep `redactSeeds` (`observation.ts:1028`): health, withdrawal and sale fields are not seed keys and survive redaction.

## Accessibility

- Keyboard: farm board herd button -> Animals desk -> Herd tablist already supports Arrow/Home/End (`animals-desk.tsx:608-626`); dialogs trap focus (`action-dialog.tsx:64`) and must restore it to the invoking button.
- Never color-only: premium, bedding and withdrawal each carry icon + text; the health band already pairs a word with the percent (`farm-board.tsx:265-274`).
- Units and tabular figures in every new table (existing `tabular-nums` at `animals-desk.tsx:179,231`): "51 eggs / 4.25 dozen / 320¢ per dozen".
- Charts (lay curve, egg history) need a text summary and a data-table toggle.
- Reduced motion: the egg count settles on the final value with no count-up; the day advance stays under 250 ms.
- Plain 8th-grade copy; HPAI, molt and withdrawal get glossary chips (`glossary.ts:149-158`; `action-dialog.tsx:113-126`).

## Player mental model and learnability

- **Prerequisites:** a flock eats, drinks and needs housing, and eggs come from hens over days.
- **Likely misconception:** eggs appear automatically and a hen lays forever. The Eggs tab and Lifecycle timeline must show hens -> care -> eggs -> sale and the lay decline at molt and age.
- **First success:** house the starter flock and collect the first egg lot.
- **Teaching order:** housing and the range premium, daily feed and water, collect and sell, bedding and health, withdrawal, then incubator, molt and culling.
- **Safe practice:** practice mode with a small starter flock, a reversible first egg sale, tab hints, and Lifecycle locked until the first cycle completes.

## Usability risks

- **The withdrawal block looks like a bug** - prevention: keep the Sell action visible but disabled with "5 days remaining - <treatment>"; recovery: the Health tab shows each clock. Today sale actions simply disappear from the herd card (`animals-desk.tsx:804`).
- **The range premium is discovered after housing** - prevention: both housing cards show price and premium delta before confirm; recovery: a housing-change dialog previews cost and transition effects.
- **Today's egg count is read as a forecast** - prevention: settle vs estimate labels and units; recovery: the history table shows daily actuals beside the estimate.
- **Stale bedding is noticed only after health falls** - prevention: bedding-age chip with threshold and a Refresh action; recovery: the refresh preview states the expected recovery.

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock.
- **During:** a calm daily rhythm of feeding, collecting and bedding, punctured by a heat or disease card that demands a decision.
- **After:** pride when the egg money posts; gravity, not glee, when the flock is culled.
- **Peak and ending:** the first full egg sale is the peak; retiring the flock is the ending. Both should show the flock's cumulative eggs and the money it earned.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card settles on the collected count; reduced motion: final count with a 150 ms highlight; sound: a soft cluck, opt-in.
- **Range premium applied** (level 2): the premium badge lights once on the sell ticket; reduced motion: static badge; sound: none.
- **Heat or disease card** (level 2): a calm amber card scales once with the cause and the enabling action; reduced motion: static card with icon and text; sound: one low note, opt-in.
- **Flock retirement** (level 3): the cull ticket and a short recap (eggs, money, best day) appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is 60 hens the right starter size, or does daily collection become a grind before the first sale?
- Should hens be named individuals or stay an aggregate, given that naming builds attachment but complicates culling?
- How much of the range-premium difference should be explained before housing versus discovered at the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] Treatment withdrawal keeps Sell visible but blocked and states the days remaining.
- [ ] A heat warning with an action appears before mortality rises.
- [ ] The lifecycle timeline shows the current stage, the next stage and days remaining.
- [ ] Spent-hen cull recommendations state age/condition/health and a quote.
- [ ] Flock manure is visible in holdings and can be applied or sold.
- [ ] A failed purchase or sale leaves the farm unchanged and names the next valid action.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and the egg-premium math are engine calibration; the UI only needs stable numbers.
- Natural HPAI draws and control-zone enforcement are engine rules surfaced as events with indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading rules are catalog/engine truth.
- Predation modelling and pasture state come from the environmental systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - species module registry
  - species verbs
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - The Herd page reads only `herdSections` (`herd-plan.ts:128-235`) plus a few direct keys, so `poultryBatches`, `eggLay`, `flock.photoperiodHours/daysToMolt`, `standstill` and `mineral.copperBand` from `HerdObservation` (`observe.ts:1254-1355`) and `herdDecisionProjection` (`observe-alerts.ts:3681-3700`) never reach a screen. - _likely addressed - verify_ (wave: "complete herd projection")
  - `HerdDetailView` (`observe.ts:1367-1382`) publishes a subset but still drops `eggLay`, `flock`, `standstill`, `mineral`, `nutrition` and `withdrawalClocks`, so the desk cannot name the treatment behind a block. - _likely addressed - verify_ (wave: "complete herd projection")
  - No Eggs or Lifecycle tab: `HERD_TABS` (`animals-desk.tsx:517-548`) keeps Breeding instead; collecting is a generic quick action (`animals-desk.tsx:1101-1127`) and each herd card shows at most three actions (`animals-desk.tsx:802-805`). - _likely addressed - verify_ (wave: "species module registry")
  - The shop's Animals tab is a single button (`shop-dialog.tsx:114-123`); there are no species cards, per-head prices or housing comparisons. - _likely addressed - verify_ (wave: "shop species cards")
  - Bedding surfaces only as an alert word after the fact (`farm-board.tsx:105`; `suggestions.ts:238-248`); no days-since chip, threshold or refresh preview even though `husbandry-bedding` exists (`action-catalog.ts:383-392`). - still open
  - Layer lifecycle actions are flat quick-action buttons with tool-shaped inputs (`eggs`, `batch_id`) and no batch timeline (`action-catalog.ts:663-724`). - still open
  - No HPAI/control-zone card: `standstill` is unread, and disease alerts live only in the journal Alerts tab (`journal-panel.tsx:55-60`). - _likely addressed - verify_ (wave: "complete herd projection")
  - AI animal visibility stops at a domain group of tool names with error counts (`decision-trace.ts:25-41`); there is no flock view, reasoning summary or state delta. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: `speciesModule`/`herdTabsFor` now give poultry Eggs+Lifecycle tabs (`herd-plan.ts:1045-1157`) and `eggLayReadout`/`flockReadout`/`withdrawalClocks` are rendered in `animals-desk.tsx:878-901,1818`; the shop Animals tab is now species cards with per-head price and a bees redirect (`shop-dialog.tsx:124-200`); `HerdDetailView` now includes `eggLay`, `flock`, `standstill`, `mineral`, `nutrition`, `withdrawalClocks` (`observe.ts:1646-1672`).
