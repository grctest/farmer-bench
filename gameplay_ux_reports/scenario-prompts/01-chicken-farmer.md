# Chicken farmer (layers / broilers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/01-chicken-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A poultry herd reaches a seven-tab Flock page (Home, Feed, Eggs, Health, Lifecycle, Sell, History) with a keyboard tablist, a species header of egg and flock counters, a shared sale gate that names a withdrawal block, species chores, herd-work cards and an ActionDialog with preview, in-dialog receipt and "Do another". But the two tabs this prompt cares most about are read-only: Eggs is a counter table and Lifecycle is a batch list. The engine's poultry next-action chips and the quality desk's egg rows are published and never read, no surface anywhere shows the range egg premium (the engine's housing guide does), the incubator input has no free-space bound or default, there is no persistent depopulation or control-zone card, no poultry tile, suggestion, recap or glossary entries, and the AI cockpit has no flock view.

## What the prompt asks for

- Acquire and house a starter flock at a published per-head price, choose coop or coop + range, and see the range egg premium before committing.
- Care daily for feed, water, bedding and health with an adequacy meter for the flock's needs today.
- Collect eggs into inventory with dozens, grade and range premium visible, then sell a lot on a ticket that reads line by line.
- Treat responsibly: call a vet, start treatment, and show a withdrawal countdown that visibly blocks sales.
- Run the lifecycle: set incubator eggs, place chicks, force a molt, cull or retire with an honest quote.
- Close the loop with a season recap of what the flock produced, cost and earned.
- Guided surfaces: a Poultry card on the map, a Flock screen with seven tabs, suggestion cards, journal and inbox results, and a daily chore list.
- Flock content: header chips (hens, age, condition/health, eggs per hen per day, range premium, bedding, withdrawal); Home housing capacity and siting badges; Feed adequacy, water and switch penalty; Health gauges, disease, treatment log, withdrawal and vet; Eggs counts; Lifecycle stage timeline; Sell recommendation, quote and confirm; an empty state with the 60-hen starter and range premium.
- Before and after commitment: purchase cost, capacity and premium comparison, ration cost, treatment cost and withdrawal length, sale quote and expected egg range; then journal lines, inbox links, cash and inventory deltas.
- Warnings for heat, stale bedding, active withdrawal, near capacity and HPAI/control zone; a persistent depopulation card, never a toast; never hide the range premium or the reason a sale is blocked.
- The Review step repeats head or dozens, unit price and premium, cost, cash before -> after and the one consequence that matters; confirming leaves an in-dialog receipt with a lesson and "Do another".
- Chores as assignable work orders with crew hours and skips; an egg-collector machine with condition, power and last run that never hides manual collect; multi-step chores staged in the plan queue.
- Accessibility: full keyboard path, focus trap and return, non-colour status, units with tabular figures, chart text alternatives, reduced motion, 8th-grade copy with HPAI/molt/withdrawal explained, 360 px without overflow, 44 px targets, axe-clean with the Sell dialog open, and accessible names matching visible labels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Poultry card on the map: hens, age, health, eggs today, bedding age, alert; opens the flock screen | partial | partial | no | One generic `HerdCard` for every species shows species, head, health band, product units, welfare, calving day and Heat danger / Bedding stale / Withdrawal hold words (`farm-board.tsx:198-204`, `206-290`); only the apiary gets a dedicated card that opens its desk (`359-403`, `563-573`); `HerdTile` has no egg, age, bedding-age or premium field (`view-model.ts:75-93`) |
| Buy a starter flock at a published per-head price with a housing choice | partial | partial | partial | The shop species card shows price per head, units ("60 starter, cap 1,500"), housing text and products, and the Buy button prefills the catalog starter head (`shop-dialog.tsx:337-397`; layer catalog `animals/animals.json:5-21`); the form's housing is only Confined (default) / Range, with no named coop, capacity or premium (`action-fields.ts:598-613`) |
| Range egg premium and the confinement alternative shown before housing is chosen | no | no | no | Housing is two labels (`action-fields.ts:607-612`); no `_astro` file mentions an egg premium. The engine owns it (`housing.ts:189-202`, `grazing.ts:134-135`) and publishes a housing economics matrix through `get_herd_guide` (`tools/registry/housing.ts:243-255`, `1080-1087`), which has no curated action or component |
| Flock screen with Home, Feed, Eggs, Health, Lifecycle, Sell and History tabs | yes | partial | no | Poultry module tabs (`herd-plan.ts:1047-1056`), rendered by `herdTabsFor` (`1153-1157`) as a roving-tabindex tablist with arrows/Home/End (`animals-desk.tsx:1961-1979`, `2004-2045`) and panels at `2096-2136`; in-page actions are limited to Feed herd (`582-597`) and the sale gate (`1998-2002`); no AI flock view |
| Flock header with hen count, age, condition/health, eggs/hen/day, premium, bedding, withdrawal and an autonomy badge | partial | partial | no | `SpeciesHeader` renders badge facts only (`animals-desk.tsx:779-803`; facts `herd-plan.ts:1819-1853`: eggs ready, laying head, lay multiplier, photoperiod, days to molt, molt recovery); eggs/hen/day is declared not published (`animals-desk.tsx:1029-1032`); no head count, age, health, premium, bedding or withdrawal chip; the observation publishes no herd age; autonomy appears only on the global Play header (`PlayScreen.tsx:485`) |
| Engine next-step guidance on the flock screen | no | no | no | `PoultryDeskView` carries nextActions and flocks (`protocol.ts:2631-2634`), each chip has kind, message, severity and enablingTool (`3985-3991`), built at `observation.ts:3413-3474`; no `_astro` file reads `desks.poultry` or `poultryNextActions` |
| Home: housing capacity bar, siting badges (predation, contamination, overcrowding) and bedding age with refresh | partial | partial | no | The flock Home housing section is one line, used/capacity/free (`herd-plan.ts:319-335`); the capacity bar lives on the Animals overview, not the flock page (`animals-desk.tsx:3289-3324`); bedding age appears only on the herd board care row (`2263-2266`) with the enabling tool printed in monospace (`2273-2277`); `Set bedding` exists in the catalog (`action-catalog.ts:626-634`); no siting badges exist |
| Feed: adequacy meter for today, water demand, seasonality note, switch-ration preview | partial | partial | partial | `RationCard` shows completeness (`animals-desk.tsx:567-666`, meter `633-637`, missing `643-645`), an active switch clock only after the switch (`647-659`) and a Feed herd button (`582-597`); reserve meters show feed/water days with an Estimate/Reported badge (`527-565`); no water demand on the ration card, no seasonality note and no switch dialog; `manage_livestock` field config covers only head and housing (`action-fields.ts:846-856`), so ration inputs are generic |
| Eggs: collected today vs tomorrow's estimate, dozens, grade, premium, price; Collect and Sell lots | partial | partial | partial | `EggPanel` shows eggs ready, laying head, lay multiplier, flock flags and enabling tools, nothing else (`animals-desk.tsx:978-1035`); `EggQualityView` holds available eggs and a withdrawal clock (`protocol.ts:2552-2556`) on the quality desk (`2610-2619`), unread; egg lots are graded and valued at collection (`species-husbandry.ts:92-113`, `420-449`); Collect is a generic action (`action-catalog.ts:422-430`), sale goes through `sell_product` (`692-697`) |
| Health: condition/health gauges, disease cards, treatment log, withdrawal countdown, Call vet primary | partial | partial | no | Treatment clock chips (`animals-desk.tsx:963-976`), Health tab with withdrawal table and alerts (`2076-2087`), condition gauge only on Home (`2049`), disease badge in the care row (`2257-2261`); no vet action in the catalog (the engine supports `call_vet` as a `manage_livestock` action at `tools/livestock/registry-livestock.ts:243`) |
| Treatment withdrawal blocks Sell, names days remaining and the treating product | partial | partial | partial | Ordered sale gate (`herd-plan.ts:855-904`), withdrawal block (`752-779`), banner with clock (`sale-gate-banner.tsx:48-141`); `herd.withdrawal.product` is published (test `tests/unit/engine/enh-withdrawal-chain.test.ts:45-96`) but `withdrawalSaleBlock` never reads it; the Health tab names the product through `treatmentClocks` (`herd-plan.ts:1705-1726`) |
| Lifecycle: stage timeline, per-stage countdown, incubator input with free space and default, batch picker | partial | partial | partial | Batch timeline (`herd-plan.ts:1729-1812`) now derives days left to hatch, to molt and to point of lay from published dates plus `daysToMolt`; `LifecyclePanel` prints phase, birds, set/hatched and a days badge with a raw batch id in monospace (`animals-desk.tsx:1037-1077`, id at `1058`); `PoultryBatchView` set/placement/molt dates and shell quality are unused (`protocol.ts:3753-3770`); the incubator `eggs` input is uncurated and unbounded (`tools/registry/poultry.ts:45`; no `manage_poultry` entry in `action-fields.ts`), while the engine rejects over-capacity with details (`poultry.ts:308-334`); `batchId` resolves only to processing batches (`entity-options.ts:475`) |
| Sell: cull recommendation, quote table, confirm dialog, blocked reason with a fix | partial | partial | no | The Sell tab renders the gate, mineral safety and linked cull quotes (`animals-desk.tsx:2116-2129`); no recommendation is computed from age/condition/health; the cull action is `Cull or retire birds` (`action-catalog.ts:984-993`) and opens the shared ActionDialog with preview and receipt (`action-dialog.tsx:166`, `1043-1132`); blocked reasons come from `sale-gate-banner.tsx:48-141` |
| Warnings before harm plus a persistent depopulation/control-zone card | partial | partial | no | `AlertBlock` is text-only (`animals-desk.tsx:1831-1851`); map alert words (`farm-board.tsx:198-204`); heat index in `GrazingPanel` (`animals-desk.tsx:1763-1803`); one herd-risk suggestion (`suggestions.ts:230-266`); control-zone copy exists (`language.ts:70-71`) and depopulation copy (`544-545`), but `CONTROL_ZONE_BLOCK` is handled only as a held outcome in the banner (`outcome-banner.tsx:31-71`); no HPAI card and no persistent card |
| Crew chores, egg-collector machine and multi-step plan | partial | partial | no | Species chores with a chore button (`animals-desk.tsx:1685-1761`); `SpeciesChoreView` has no assignee, hours or skip reason (`protocol.ts:3146-3154`); `operatorId` is not a curated worker picker; herd-work card (`animals-desk.tsx:101-188`); automation assets show label, power, condition, target and last run in the Equipment desk (`2339-2413`; fields `automation-plan.ts:423-442`), including an `egg_collector` profile (`automation-profiles.ts:129-130`); plan tray stages and reorders chores (`plan-tray.tsx:15-129`; add-to-plan `action-dialog.tsx:431`) |
| Manure visible and usable from the Manure desk | partial | yes | no | Holdings inventory rows (`holdings-card.tsx:257-350`); Manure desk in Office (`office-dialog.tsx:193-196`, `279`) with a spread wizard for field, herd, storage, tonnes and setbacks (`manure-spread-wizard.tsx:33-132`, opened at `manure-desk.tsx:1335`); no manure line beside the flock and no manure sale action in the desk |
| Empty state, starter CTA, progression, poultry suggestion and season summary | partial | partial | no | Empty state is "No herds on the farm yet." (`animals-desk.tsx:3262`), with no poultry copy; the shop Buy button prefills species and starter head (`shop-dialog.tsx:378-390`); tutorial objectives are generic plant/tend/harvest/sell plus a chore whose hint mentions eggs (`tutorial.ts:99-139`); no tab unlocks (`herd-plan.ts:1053`); suggestions are feed and herd-risk only, never "collect and sell eggs" (`suggestions.ts:150-160`, `230-266`); the season recap's Animals card is herd count, head and product units (`season-recap.ts:965-999`) with herd value estimated (`202-215`) - no eggs, premium, cost or cull proceeds |
| AI cockpit flock view with calls, state deltas and rejected-call codes | n/a | n/a | partial | The decision trace maps tools to domains (`decision-trace.ts:5-49`), groups by domain (`157-164`), builds counts/errors per tool (`175-245`, errors `208-214`); `manage_poultry` lands in `animals` (`39`); no flock grouping and no state deltas |
| Results link back to the flock; glossary and teaching copy | partial | partial | no | Inbox rows carry `entityRefs` (`protocol.ts:3749`) mapped into inbox items (`journal-panel.tsx:667-675`); journal codes are explained (`199`, `540`); the glossary defines Withdrawal (`glossary.ts:174-179`) and Molt (`338-345`) but not incubation, hatch, brooding, pullet or HPAI |
| Accessibility: keyboard, names, non-colour, units, chart alternatives, reduced motion, 360 px, 44 px, axe | partial | partial | n/a | Tablist keyboard (`animals-desk.tsx:1961-1979`); ActionDialog focus trap and return (`action-dialog.tsx:166`; `hooks/use-focus-trap.ts:54-57`) with an Escape discard guard (`262-271`) and draft restore (`GameScreen.tsx:456-472`); reduced motion honoured globally (`global.css:216-236`, `263-277`); but `xs`/`sm` buttons are 24-28 px (`ui/button.tsx:21-30`) and the tab buttons use px-2 py-1 text-xs (`animals-desk.tsx:2025`), board action names append the herd id (`animals-desk.tsx:3122`, `3134`), the line table has no overflow wrapper (`364-405`), and no axe run is possible in a static pass |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists; n/a = the mode has no such surface.

## Gaps

Previous-report claims that no longer hold in this code: the map herd card shows product units, welfare band, calving day and Heat danger / Bedding stale / Withdrawal hold words (`view-model.ts:75-93`, `farm-board.tsx:198-204`, `219-227`); a herd-risk suggestion names heat stress, stale bedding or a withdrawal block (`suggestions.ts:230-266`); the season recap has an Animals enterprise card and an estimated herd value line (`season-recap.ts:965-999`, `202-215`); the shop species card shows the 60-starter/housing text and its Buy button prefills the starter head (`shop-dialog.tsx:337-397`); the Lifecycle tab shows a per-batch days-left countdown (`herd-plan.ts:1729-1812`); `HerdDetailView` types `eggLay`, `flock` and `withdrawalClocks` with treatmentId/product (`protocol.ts:3866-3874`, `3890-3907`); the Health tab names the treatment product (`animals-desk.tsx:963-976`, `herd-plan.ts:1705-1726`); and a withdrawal refusal test names product and days (`tests/unit/engine/enh-withdrawal-chain.test.ts:73-96`). The old treat-dialog risk is mitigated by the Escape guard, focus return and draft restore.

- **No poultry front door.** Poultry is a generic herd card among every species; the apiary alone has a dedicated card and desk shortcut (`farm-board.tsx:359-403`, `563-573`). The herd card shows no eggs today, age, bedding age or premium, and clicking it only selects the herd, so reaching the Flock page means Office -> Animals -> Herd page (`animals-desk.tsx:3125`).
- **The range premium is invisible at the only decision that sets it.** `buy_livestock` offers "Confined (default)" and "Range" with no price, capacity or risk difference (`action-fields.ts:607-612`). The engine has the premium (`housing.ts:189-202`, `grazing.ts:134-135`) and a read-only matrix tool (`tools/registry/housing.ts:243-255`, `1080-1087`), but no `_astro` component renders either.
- **The flock header is not a flock header.** It is a row of engine counters (`animals-desk.tsx:779-803`, `herd-plan.ts:1819-1853`). Hen count is only in the board row, the condition gauge only on Home, withdrawal only in the gate and Health tab, and premium, bedding and autonomy are absent. Age in days is not in the observation, and eggs per hen per day is honestly declared unavailable (`animals-desk.tsx:1029-1032`).
- **Published poultry guidance and egg quality are unread.** `desks.poultry.nextActions`/`flocks` (`protocol.ts:2631-2634`) and `desks.quality.eggs` (`2552-2556`, `2610-2619`, `2822`) are published in the observation and consumed by nobody in the frontend.
- **Eggs is a counter, not an egg workflow.** There is no dozens figure, grade, range premium, price per dozen, settled-today vs estimated-tomorrow split, Collect button or Sell lots button on the Eggs tab (`animals-desk.tsx:978-1035`). The shared sale wizard titles a dozen-unit egg lot "Sell livestock" (`grain-sale-wizard.tsx:20-40`, `105`) and tells the player "final grade, dockage and fees settle on the elevator ticket" (`160-162`), elevator copy on an egg sale.
- **Lifecycle is a batch list, not a stage timeline.** The days-left badge covers three phases (`herd-plan.ts:1779-1800`), but there is no incubator -> chick -> pullet -> laying -> molt -> spent rail with the current stage highlighted, the published set/placement/molt dates and shell quality are unused (`protocol.ts:3753-3770`), the batch id is raw monospace (`animals-desk.tsx:1058`), and `batchId` still resolves only to processing batch/line ids (`entity-options.ts:475`).
- **The incubator input is unbounded and blind.** `eggs` is a bare number with no min/max, no unit, no default and no free tray space (`tools/registry/poultry.ts:45`; no `manage_poultry` field config in `action-fields.ts`). Over-capacity is refused by the engine with capacity details (`poultry.ts:308-334`), so the player learns the limit only from an error.
- **Raw ids and tool names sit on the flock surface.** Herd id in monospace (`animals-desk.tsx:1985`, `3049`), batch id (`1058`), `Collect with <tool>` and `Next step: <tool>` (`988-990`, `1013-1015`), the care row's enabling tool (`2273-2277`), chore next step (`1734`) and herd-work next step (`170`).
- **No persistent disease-control card.** HPAI is an engine rule, but the only player-facing trace is a text alert line (`animals-desk.tsx:1831-1851`) or a `CONTROL_ZONE_BLOCK` outcome code (`outcome-banner.tsx:31-71`). The depopulation copy has no surface (`language.ts:544-545`).
- **No poultry-specific teaching or summary.** The empty state is generic (`animals-desk.tsx:3262`), the suggestion list never mentions eggs or hens (`suggestions.ts:150-160`, `230-266`), the recap lumps poultry into Animals (`season-recap.ts:965-999`), and the glossary lacks incubation, hatch, pullet and HPAI (`glossary.ts:174-179`, `338-345`).
- **Crew and automation live far from the flock.** Species chores carry no assignee, hours or skip reason (`protocol.ts:3146-3154`); `operatorId` is free text; the egg collector is one card among all automation in the Equipment desk (`equipment-desk.tsx:2339-2413`) rather than beside the flock, though manual collection is never hidden.
- **The AI cockpit has no flock view.** The trace is grouped by domain and tool counts (`decision-trace.ts:157-164`, `175-245`); a poultry decision cannot be inspected as one flock with calls, state deltas and rejected codes, even though error codes are counted per tool (`208-214`).

## Proposed UX

- **Poultry tile.** A dedicated HEN card beside the Apiary card with hens, age (when published), health band, eggs ready, bedding age and the worst alert as icon + word. It opens the Flock page directly, the way the apiary card opens the Apiary desk (`farm-board.tsx:359-403`).
- **Flock header band.** Species badge, hens, age in days, condition and health, eggs ready, lay multiplier, range-premium badge, bedding chip with days, withdrawal chip with days, and an autonomy badge that opens the mode explainer. Any value the engine does not publish uses the existing `NotPublished` pattern (`animals-desk.tsx:771-777`).
- **Next-step rail.** Render `desks.poultry.nextActions` as severity-ordered chips ("51 eggs ready to collect", "Chicks need placement") with a real button for the enabling action above the tab panel, never the tool string.
- **Per-tab action bar.** Eggs: Collect eggs and Sell egg lots. Lifecycle: Set incubator eggs, Place chicks, Force molt, Retire flock. Home: Refresh bedding. Feed: Feed herd and Switch ration. Health: Call vet and Treat. Sell: the gate plus a quote/confirm flow. Each opens `ActionDialog` with the flock, and a batch picker where needed.
- **Housing compare cards.** Coop and Coop + range side by side with capacity, today's egg price and the premium delta, plus siting badges as icon + word. Source the numbers from the published housing guide rows (`tools/registry/housing.ts:243-255`), not client math. A bedding row shows days since change and a refresh preview with cost and labour.
- **Eggs ledger.** "Collected today 51 eggs / 4.25 dozen (settled)" separate from "Tomorrow 47-53 (estimate)", grade, range premium and price per dozen, and a lot row that opens the sale ticket. The Eggs tab reads the same settled source as the quality desk so the two counts cannot disagree.
- **Lifecycle rail.** A six-stage timeline with the current stage highlighted and days left per stage from `PoultryBatchView` dates (`protocol.ts:3753-3770`), one primary action per stage, and a batch picker labelled "412 birds - set day 14". The incubator form shows "84 of 120 eggs free", defaults to today's unset surplus, and explains an over-capacity entry inline before Review.
- **Sell sheet.** A cull recommendation ("405 days, condition 2, health 68 - quote 150¢/head"), a quote table, a confirm dialog and blocked rows that name withdrawal/disease/depopulation and link to the fix.
- **Disease-control card.** A persistent amber card on the flock page and map for HPAI or a control zone, carrying the order, indemnity status, what is blocked and the one allowed action; never a toast.
- **Empty state and starter flow.** "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price." One button opens the purchase form with species and 60 hens prefilled and the housing comparison visible.

## Data and server needs

- Read `desks.poultry.nextActions` and `flocks` (`protocol.ts:2631-2634`, built `observation.ts:3413-3474`) in the flock page; no new engine field is needed.
- Read `desks.quality.eggs` (`protocol.ts:2552-2556`, `2610-2619`, `2822`) for available eggs and the withdrawal clock; reconcile `availableEggs` with `eggLay.uncollectedEggs` so the two tabs tell the same story.
- Publish the housing economics rows currently behind `get_herd_guide` (`tools/registry/housing.ts:243-255`, `1080-1087`) into the housing choice/preview, with the premium authority staying engine-side (`housing.ts:189-202`, `299`).
- Type `HerdSnapshot.eggLay`/`flock` from the shapes `HerdDetailView` already declares (`protocol.ts:3890-3907`) instead of re-parsing `unknown` (`herd-plan.ts:46-47`).
- Use `PoultryBatchView` set/hatch/placement/molt dates and shell quality (`protocol.ts:3753-3770`) for the stage rail instead of re-deriving from ordinals.
- Add a poultry batch option family to `entity-options.ts` so `batch_id` renders as a picker with bird count and phase (`entity-options.ts:475`).
- Publish flock age in days on the herd detail (no `ageDays` exists today), or state that it is withheld; never infer it from a batch.
- Publish incubator free capacity and a safe default egg count to the form, using the engine's `incubatorCapacityEggs` and batch limit (`poultry.ts:308-334`).
- Extend `PreviewResult.details` (`protocol.ts:4825-4837`) for collect, set eggs, place, light, molt and cull so the receipt shows cost, batches planned and placement days.
- Carry the treating product into the withdrawal block: `herd.withdrawal.product` is already published (test `tests/unit/engine/enh-withdrawal-chain.test.ts:45-96`) but ignored by `withdrawalSaleBlock` (`herd-plan.ts:752-779`).
- Keep `entityRefs` on inbox entries (`protocol.ts:3749`) so egg and flock results link back.

## Accessibility

- **Keyboard:** map -> poultry card -> tablist (arrows, Home/End already work at `animals-desk.tsx:1961-1979`) -> action -> dialog -> confirm; `ActionDialog` traps focus, returns it on close (`hooks/use-focus-trap.ts:54-57`) and guards Escape with a discard prompt (`action-dialog.tsx:262-271`). The Eggs and Lifecycle panels currently expose nothing to tab to.
- **Names:** board action buttons append the herd id to the visible label ("Open herd page for H-1" vs "Herd page") at `animals-desk.tsx:3122` and `3134`; the requirement says the accessible name should match the visible label.
- **No colour-only state:** badges carry words and the health bar carries a band label (`farm-board.tsx:266-287`); premium, withdrawal and bedding chips must keep an icon + word when added.
- **Units and figures:** `LineTable` is tabular (`animals-desk.tsx:393-400`), but "Eggs ready 51" has no unit word, "Days to molt" has no `d`, and the herd formatter has no dozen or egg case (`252-261`). Add "51 eggs / 4.25 dozen / 320¢ per dozen".
- **360 px:** the tab strip and header wrap (`animals-desk.tsx:784`, `2007`), but the line table has no overflow wrapper (`364-405`) and monospace herd/batch ids (`1985`, `1058`) can force page overflow.
- **Reduced motion:** honoured globally (`global.css:216-236`, `263-277`); there is no egg count animation yet, so any new count-up must settle on the final count and be skippable.
- **Axe:** cannot be run in this static pass; static risks are the 24-28 px targets (`ui/button.tsx:21-30`) and the name mismatch above. No serious/critical claim should be made until an axe run exists.

## Player mental model and learnability

- **Prerequisites:** hens need feed, water and shelter; eggs come from healthy layers; a treatment holds eggs; range housing earns a better egg price.
- **Likely misconception:** eggs arrive automatically and a hen lays forever. The page shows eggs ready and days to molt, but no age and no lay curve, so the decline with age and molt is not visible; the eggs count is also not labelled settled vs tomorrow.
- **First success:** housing the starter flock and collecting the first egg lot. The shop prefills 60 hens, but the empty state never points there and the Eggs tab has no Collect button.
- **Teaching order:** the tab order is Home, Feed, Eggs, Health, Lifecycle, Sell, History, which roughly matches the intended sequence, but the range premium is never taught, and withdrawal only appears after a treatment.
- **Safe practice:** practice mode is labelled "Practice, unranked" (`PlayScreen.tsx:501-503`) and sale forms preview before commit; the first egg sale is not reversible and the Lifecycle tab is not gated, so there is no staged safety net.

## Usability risks

- **The withdrawal block reads as a bug** - prevention: Sell states the withdrawal, days remaining and the treating product, not just a field-path label; recovery: a link to the Health countdown (`herd-plan.ts:752-779`, `animals-desk.tsx:963-976`).
- **The range premium is discovered only after housing** - prevention: both housing cards show the egg price and premium delta before Confirm; recovery: a housing-change dialog previews cost and transition effects (`action-fields.ts:607-612`).
- **Today's eggs are read as a forecast** - prevention: separate "Collected today (settled)" from "Tomorrow (estimate)" in the Eggs tab; recovery: an eggs history table with actuals against estimates (`animals-desk.tsx:978-1035`).
- **An incubator entry is refused only after Review** - prevention: show free tray space, a bounded field and the default; recovery: the engine's capacity details (`poultry.ts:308-334`) render inline on the field with the current batch count.
- **An uninspected flock could show a zero mite count** - prevention: no mite readout exists today; when one is added, show "not inspected" with the last inspection date, never 0, and an Inspect action from Health.

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock. The first screen is a dense table of ids and engine counters, which reads as bookkeeping rather than a flock.
- **During:** a calm daily rhythm punctuated by a heat or disease card that demands a decision. Alerts are currently plain text lines with no decision card or action.
- **After:** pride when the egg money posts; gravity rather than glee when a flock is retired. The egg sale opens as "Sell livestock" with elevator copy, which undercuts the pride.
- **Peak and ending:** the first full egg sale should be the peak and retirement the ending with cumulative eggs and money. Neither is staged: there is no retirement recap and the season recap only reports herd count, head and product units (`season-recap.ts:965-999`).

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card settles on the collected count; reduced motion: final count with a 150 ms highlight; sound: a soft cluck, opt-in (sound is off by default, `onboarding.ts:19`).
- **Range premium on the sell ticket** (level 2): the premium line lights once and the net counts to the settled value; reduced motion: static badge and final net; sound: none.
- **Heat or disease card** (level 2): a calm amber card scales once with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Flock retirement** (level 3, milestone): the ticket and a short recap (eggs, money, best day) appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is 60 hens the right starter size when the collection cap is tied to laying head, or does daily collection become a grind before the first sale?
- Should the flock header show age in days from a new engine field, or should the UI withhold age until a lay-curve surface can explain it honestly?
- How much of the range premium should be explained before housing versus discovered at the first sale?
- Should the Eggs tab read `eggLay.uncollectedEggs` or `quality.eggs.availableEggs` as the settled count when they disagree?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [x] Every expensive or irreversible action has a preview and a confirmation (for actions routed through `ActionDialog`; `action-dialog.tsx:166`, `1043-1132`).
- [x] The result is visible in the journal/inbox and inspectable (`journal-panel.tsx:667-675`, `protocol.ts:3749`).
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [x] Treatment withdrawal blocks Sell and states the days remaining (`sale-gate-banner.tsx:48-141`).
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows current stage, next stage and days remaining.
- [ ] Manure is visible in holdings and can be applied or sold (the Manure desk and spread wizard exist; a holdings manure line and a sale path were not found).
- [ ] Eggs show today's settled count separately from tomorrow's estimate.
- [ ] No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer are pickers labelled with hen counts, product names and outlet names.
- [ ] Every numeric input (head count, egg count, kg feed, treatment days) is bounded, unit-labelled and defaulted where safe; an out-of-range entry is explained inline before Review.
- [ ] The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after - before the confirm button, and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe has no serious or critical violations, the dialog is keyboard-complete with focus returned on close, and 360 px has no horizontal overflow.
- [x] A test names the withdrawal block: a sale under an active treatment is refused with days remaining and the treating product (`tests/unit/engine/enh-withdrawal-chain.test.ts:73-96`).
- [ ] The flock header carries an autonomy badge that opens the mode explainer.
- [ ] The engine's poultry next-action chips are rendered on the flock screen with a real action button.
- [ ] The Eggs tab links to the graded egg lot and the sale ticket, and the ticket is titled for eggs, not livestock.
- [ ] The incubator form shows free tray space, a safe default and an inline capacity explanation before Review.
- [ ] A persistent disease-control card replaces any toast for depopulation or a control zone.
- [ ] The AI cockpit can inspect one flock's calls, state deltas and rejected-call codes.
- [ ] At 360 px the flock header, tab strip, tables and monospace ids do not overflow the page, and every dialog target is at least 44 px.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and egg-premium math are engine calibration (`engine/poultry.ts`, `engine/housing.ts`, `engine/grazing.ts`); the UI needs stable numbers and a published premium readout.
- HPAI draws and control-zone enforcement are engine rules (`engine/livestock-disease.ts`, `engine/insurance-engine.ts`); the UX assumes they arrive as events with indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth (`catalog/data/products/livestock.json`, `engine/grade-discounts.ts`).
- Incubation, rearing, growout and molt durations, the incubator cap and the batch limit are engine constants (`engine/poultry.ts`); the UI should display them, not recompute them.
