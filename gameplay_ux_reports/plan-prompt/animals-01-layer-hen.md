# Laying-hen flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-01-layer-hen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a layer flock still gets the Poultry tab set, an egg-lay readout, a batch timeline, a ration card and an ordered sale gate, but the flock surface never shows eggs per hen per day, the range egg premium, a Collect or Sell verb, a cull recommendation, a bedding refresh, or a flock view in the AI cockpit. Two things have moved since the last report: the action dialog now restores focus to its opener (`use-focus-trap.ts:54-57`), and the engine now has a `move_herd` tool (`housing.ts:1105-1111`) plus a fully projected `desks.poultry` payload (`protocol.ts:2824`, `observation.ts:3753`) that no frontend file reads.

## What the prompt asks for

- Buy a starter flock at a published per-head price, choose coop or coop + range, and see the range egg premium before committing.
- A Poultry card on the farmstead map carrying hens, age, health, eggs today, bedding age and an alert, opening a Flock detail screen.
- A flock header with hens, age, condition/health, eggs/hen/day, a range-premium badge, a bedding-age chip and a withdrawal chip.
- Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs, each with a one-line hint, plus a capacity bar, siting-risk badges and bedding days-since-change with a refresh preview.
- A ration card with adequacy, water demand, a seasonality note and a transition-penalty warning on switch.
- Egg collection into inventory with dozens, grade, premium, a price preview and a lot sale.
- Treatment and vet with a withdrawal countdown that visibly blocks the Sell button.
- Incubator eggs with a 21-day countdown, chick placement, a forced molt with a visible production dip, and a spent-hen cull card quoting age, condition and health.
- Flock manure visible in holdings and applicable to a field.
- Pre-harm warnings (heat, stale bedding, withdrawal, near capacity, HPAI/control zone), a persistent depopulation card and plain-language rejections with the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy hens with price preview | partial | yes | partial | `buy-livestock` (`action-catalog.ts:385-390`); Shop pre-fills the 60-head starter and shows 350¢/head (`shop-dialog.tsx:352-355, 381-389`); summary shows price, cost, cash after, housing (`action-summary.ts:230-274`); the generic form defaults head to 1 (`action-fields.ts:601-607`) and neither housing option carries the premium (`action-fields.ts:607-614`). AI: the tool is callable and logged, with no preview (`live-output.tsx:156-186`) |
| Poultry card on the map | partial | n/a | n/a | Generic `HerdCard` (`farm-board.tsx:206-290`): "Laying hens" from `speciesLabel` (218), head (259-263), health band (266-279), unlabelled "products N" (219-222), heat/bedding/withdrawal alerts (198-204); no eggs-today label, bedding age or premium |
| Flock detail screen | yes | yes | no | `HerdPage` (`animals-desk.tsx:1888-2141`); poultry tabs home/feed/eggs/health/lifecycle/sell/history (`herd-plan.ts:1049-1056`). The AI cockpit has only the job log and timeline (`AIScreen.tsx:239-329`, `live-output.tsx:156-186`); `rg -i 'herd\|flock\|poultry\|egg' src/_astro/src/islands/AIScreen.tsx` returns nothing |
| Header with eggs/hen/day and premium | no | no | no | Header is raw herd id plus species badge (`animals-desk.tsx:1983-1988`); poultry facts are eggs ready, laying head, lay multiplier, photoperiod, days to molt, molt recovery (`herd-plan.ts:1827-1853`); eggs/hen/day is declared unpublished (`animals-desk.tsx:1029-1032`) |
| Tabs with one-line hints | yes | yes | no | `TAB_LIBRARY` (`herd-plan.ts:957-1028`), hint rendered (`animals-desk.tsx:2034-2038`), roving focus (`animals-desk.tsx:1961-1979`) |
| Capacity bar and siting badges | partial | partial | no | Housing used/capacity (`herd-plan.ts:319-327`); housing gauges (`animals-desk.tsx:3197-3207, 3289-3324`); no siting, contamination or predation chip on a poultry page (Protection is guardian-only, `herd-plan.ts:1123-1132`) |
| Bedding age and refresh | partial | partial | no | Bedding badge on the herd board only (`animals-desk.tsx:2263-2267`); `husbandry-bedding` verb (`action-catalog.ts:626-633`); risky-herd suggestion (`suggestions.ts:230-263`); no bedding card, 7-day threshold, cost preview or action on the flock page, and the enabling tool prints raw (`animals-desk.tsx:2273-2277`) |
| Ration adequacy and switch penalty | yes | yes | partial | `RationCard` with completeness meter, switch clock and Feed button (`animals-desk.tsx:567-666`, clock 647-659); `feed` verb (`action-catalog.ts:391-400`); no seasonality note |
| Egg collection and lot sale | no | partial | partial | Eggs tab is read-only (`animals-desk.tsx:978-1035`); the only pointer is the raw `perform_species_chore action=collect_eggs` (`animals-desk.tsx:988-990`); `collect` (`action-catalog.ts:421-430`) and `sell` (`action-catalog.ts:692-696`) exist in the dock but not on the tab. `poultryNextActions` carries "accrued eggs to collect" (`poultry.ts:1116-1124`) and nothing in `src/_astro` reads it |
| Withdrawal blocks Sell | partial | partial | partial | Ordered gate with clock and days (`herd-plan.ts:855-918`; `sale-gate-banner.tsx:72-96, 102-129`), rendered on the page and Sell tab (`animals-desk.tsx:1998-2002, 2118-2122`); no Sell button exists to be blocked, and the herd row hides sale verbs while blocked (`animals-desk.tsx:2190-2196`) |
| Incubator, placement, lighting, molt | partial | yes | partial | Read-only batch list (`animals-desk.tsx:1037-1077`); verbs (`action-catalog.ts:931-1003`) reachable only through the generic dock or Guided care (`animal-care-wizard.tsx:32-36, 139-153`); `poultryNextActions` is projected (`protocol.ts:4762`, `observation.ts:6153`) and unread in `src/_astro` |
| Molt production dip | partial | partial | no | Days-to-molt and molt-recovery rows (`animals-desk.tsx:1002-1012`); the batch rail ignores shell quality and photoperiod the wire carries (`herd-plan.ts:1729-1739` vs `protocol.ts:3753-3770`); no dip or recovery display |
| Spent-hen cull recommendation | no | partial | partial | Sell tab lists linked sale records only (`animals-desk.tsx:2116-2129`); `cullQuote` reads linked records (`herd-plan.ts:694-700`); `cull` and `poultry-retire` verbs (`action-catalog.ts:985-993, 1217-1223`); no age/condition/health recommendation or quote card |
| Manure visible and spreadable | partial | yes | no | Manure desk exists (`office-dialog.tsx:54, 279`; haul/spread controls `manure-desk.tsx:249-319`) but there is no flock link; `animals-desk.tsx` never mentions manure; the readiness projection is farm-wide (`observe.ts:4024, 4371`) |
| Heat, bedding, HPAI warnings | partial | partial | partial | Herd alerts (`animals-desk.tsx:1831-1851, 1928`), board alerts (`farm-board.tsx:198-204`), risky-herd suggestion (`suggestions.ts:230-263`); no HPAI/control-zone card - the copy exists only as a rejection explanation (`language.ts:70-71`) |
| Persistent depopulation card | no | no | no | Depopulation copy exists (`language.ts:545`) but no card; the gate has standstill, quarantine and withdrawal only (`herd-plan.ts:855-918`) while the engine can refuse a sale for a control zone (`livestock-sale-gate.ts:593-646`) |
| Rejection with next valid action | yes | yes | partial | `OutcomeBanner` classifies held codes including `CONTROL_ZONE_BLOCK` and prints the next step (`outcome-banner.tsx:31-60, 144-151, 553`); `explainCode` (`language.ts:1064-1079`); receipt with "Do another" (`action-dialog.tsx:1043-1132`). The run detail trace explains rejected codes (`decision-trace-panel.tsx:326-346`) but not the next action |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- Eggs per hen per day and the range premium never reach the screen: `EggPanel` prints "Eggs per hen per day is not published" (`animals-desk.tsx:1029-1032`) even though the observation already carries a labelled catalogue estimate (`dailyOutput`, `observe-alerts.ts:4234-4237`; 0.85 eggs/head/day at `livestock-depth.ts:434-440`) and the lay multiplier (`herd-plan.ts:1176-1195`). The premium is applied only at sale and reported in the sale result (`registry-livestock-sales.ts:737-740, 1553-1560`), never on the herd.
- The Eggs tab is read-only. There is no Collect button, and the one pointer is a raw tool string (`animals-desk.tsx:988-990`). Worse, two enabling tools name the same job: the observation says `perform_species_chore action=collect_eggs` (`observe-alerts.ts:4249`) while the poultry next-step says `manage_livestock action=collect` (`poultry.ts:1122`).
- The Lifecycle tab renders batches but none of the poultry verbs the catalogue defines (`animals-desk.tsx:1037-1077`; verbs `action-catalog.ts:931-1003`). `poultryNextActions` and `desks.poultry` are already on the wire (`protocol.ts:2824, 4762`; `observation.ts:3753, 3439-3474`) and no frontend file reads either (`rg poultry src/_astro/src/game/desk-views.ts` returns nothing).
- Housing is chosen only at purchase (`action-fields.ts:607-614`); `move_herd` exists in the engine (`housing.ts:1105-1111`) but has no catalogue action (`rg move_herd src/_astro` returns nothing), and neither option shows the 1.12 range egg premium (`housing.ts:196`).
- The Sell tab shows only linked sale records (`animals-desk.tsx:2116-2129`); there is no cull recommendation built from age, condition or health, though the cull verb exists (`action-catalog.ts:1217-1223`).
- The flock header shows the raw herd id in monospace (`animals-desk.tsx:1985`); the plain species label exists (`species-label.ts:36-43`) but is used only on the farm board (`farm-board.tsx:218`).
- Bedding age is a destructive badge past 7 days (`animals-desk.tsx:2263-2267`) with no threshold explanation, no cost preview and no refresh action beside it - and the flock page itself has no bedding card at all.
- Manure the flock produces has no path from the flock page to the Manure desk (`office-dialog.tsx:54, 279`).
- There is no HPAI/control-zone or depopulation card; the sale gate carries standstill, quarantine and withdrawal only (`herd-plan.ts:855-918`). The engine can refuse a sale for a control zone (`livestock-sale-gate.ts:593-646`) and the player copy exists only after a rejection (`language.ts:70-71, 545`).
- The sale gate prints three checks the observation cannot prove - Movement certificate, Traceability, Buyer test - as "Not checked" (`sale-gate-banner.tsx:23-28`; `herd-plan.ts:892-913`). That is ledger noise on a player surface: it buries the one blocking cause.

## Proposed UX

- Keep the herd board but give a poultry herd a richer tile: "Laying hens", head, eggs ready with a unit, bedding age and the worst alert, each with an icon and a word. One tile, no new panel.
- Flock header: species label first, then chips for hens, health band, eggs ready, bedding days, withdrawal days and a premium chip once the premium is published. The raw id moves to a copy control, not the title.
- Home tab: capacity bar (housing headroom and the 1,500 species cap), bedding card ("9 days since change - refresh costs X and restores Y") and a housing card comparing "Coop" against "Coop + range (+12% egg price)" before either is chosen, with siting-risk chips.
- Eggs tab, primary flow: a big Collect button carrying the ready count and the estimate ("about N eggs today, catalog rate") -> receipt with dozens, grade, premium and money -> "Sell lots" from the same receipt -> the sale-gate chip beside the button, never on another tab.
- Lifecycle tab: a horizontal stage rail (incubator -> chick -> pullet -> laying -> molt -> spent) fed by `poultryBatches`, with the next engine action as one inline button from `desks.poultry.nextActions` and a countdown per stage.
- Health tab: disease card, withdrawal countdown naming the treatment, and a vet or diagnostic button. Sell stays disabled with the cause on its face.
- Sell tab: a cull recommendation card ("405 days, condition 2, health 68 - quote 150¢/head") with a confirm dialog, and the sale gate above it.
- Warnings arrive as inbox cards with a cause and one action; a depopulation order is a persistent premises card, not a toast.
- Empty state: "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price."
- Receipt ends on the lesson line ("range housing lifted the egg price by N¢/dozen") and "Do another".

## Data and server needs

- Publish an eggs-per-hen-per-day rate (or a bounded estimate with its basis) on the herd observation; `eggLay` carries only `uncollectedEggs`, `layingHead`, `layMultiplier` and `enablingTool` (`observe-alerts.ts:4245-4251`), while `dailyOutput` is already a labelled catalogue estimate (`observe-alerts.ts:4234-4237`).
- Publish the range egg premium per housing kind on the housing choice; the matrix is engine-only (`housing.ts:196, 299-301`) and the sale result reports it after the fact (`registry-livestock-sales.ts:737-740, 1553-1560`).
- Read the poultry desk already on the wire (`protocol.ts:2824, 2630-2634`; built at `observation.ts:3413-3475`) in `desk-views.ts` - it carries per-flock `eggLay`, `flock`, `batches` and next actions.
- Expose `move_herd` (`housing.ts:1105-1111`) as a catalogue action, or a prefilled housing field on the existing flock.
- Publish spent-hen cull quote inputs (age, condition, health) and price beside the cull action, plus the egg grade on the collected lot.
- Publish a premises-level control-zone/depopulation state; the engine has `controlZoneMiles` (`livestock-reportable.ts:103-104, 138`) and the sale-gate block (`livestock-sale-gate.ts:593-646`), but the herd observation carries neither (`rg controlZone src/farmbench/engine/observe*.ts` returns nothing).
- Expose a per-herd manure balance so the flock links to the Manure desk; manure is produced per head (`grazing.ts:149-158`) and the readiness projection is farm-wide (`observe.ts:4024, 4371`).
- Enforce the advertised 60-head starter on the buy path: `HERD_MIN_CAPACITY_CAPS` has no layer entry (`registry-livestock-sales.ts:1653-1658`), so a one-hen flock is accepted while the Shop pre-fills 60 (`shop-dialog.tsx:381-389`).

## Accessibility

- The tab strip already uses roving focus with arrow/Home/End keys (`animals-desk.tsx:1961-1979`); keep it and give Collect a documented shortcut.
- The action dialog now traps focus and returns it to the opener (`use-focus-trap.ts:12-57`, restore at 56); the receipt must still return focus to the Eggs tab.
- Premium, withdrawal and bedding each need an icon plus a word, never tone alone (the tone map is colour classes, `animals-desk.tsx:198-204`).
- Numbers already use `tabular-nums` (`animals-desk.tsx:342, 394, 970`); every egg, dozen and ¢/dozen value must carry a unit, and a missing rate must read "not published" (`animals-desk.tsx:1029-1032`), never 0.
- At 360 px the header badges and tabs wrap (`animals-desk.tsx:1983-2033`); the egg table must stack and Collect stays 44 px tall.
- Reduced motion already disables `fb-rise` under the media query and the data attribute (`global.css:216-236, 263-281`); the egg count-up must end on the settled value and be skippable.
- Name the control "Collect eggs", never the enabling tool id (`animals-desk.tsx:988-990`); axe-clean with the Sell dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a flock produces eggs daily and that animals need feed, water and housing.
- **Likely misconception:** eggs appear in inventory by themselves. The Eggs tab must show the chain hens -> feed and care -> eggs ready -> collect -> sell, with the premium step visible; today it shows three numbers and a raw tool string (`animals-desk.tsx:978-1035`).
- **First success:** collect the first egg lot and watch the dozens and the cash line post on one receipt.
- **Teaching order:** housing and premium, feed and water, collection, sale, bedding and health, withdrawal, lifecycle and molt.
- **Safe practice:** the starter flock is small, the first sale runs in practice mode, and each tab hint states what the tab does in one line (`herd-plan.ts:957-1028`).

## Usability risks

- **The withdrawal block looks like a bug** - prevention: the Sell button carries "5 days remaining" and the treatment that caused it; recovery: the chip opens the Health countdown (`herd-plan.ts:855-918`).
- **Stale bedding is discovered only after health falls** - prevention: bedding-age chip with the 7-day threshold and a refresh action; recovery: the refresh preview shows cost and expected recovery (`animals-desk.tsx:2263-2267`).
- **Range premium is hidden until after housing** - prevention: show the premium beside both housing options; recovery: allow a housing change with its cost and transition effects (`action-fields.ts:607-614`).
- **Egg counts are trusted as exact while production is a rate** - prevention: label today's count observed and any forecast an estimate; recovery: history shows daily actuals (`animals-desk.tsx:1029-1032`).
- **A raw tool id appears on the Eggs tab** - prevention: render the action label from the same enabling id; recovery: keep the id in a developer-only title (`animals-desk.tsx:988-990, 1013-1015`).
- **The sale gate buries the one cause** - prevention: collapse unproven checks behind "more checks"; recovery: each blocked row links to its remedy (`sale-gate-banner.tsx:69-133`).

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock.
- **During:** routine care with small daily rewards, and a spike of concern at a heat wave or disease card.
- **After:** pride when eggs and money arrive; gravity, not glee, when culling.
- **Peak and ending:** the first full egg sale is the peak; retiring the flock is the ending. Both should acknowledge the flock's history, and the cull should stay quiet.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card's egg count settles; reduced motion: final count with a highlight; sound: soft cluck, opt-in.
- **Range premium applied** (level 2): a small premium badge lights on the sell ticket; reduced motion: static badge; sound: none.
- **Cull sale** (level 3, quiet): the quote card shows age, condition and health before confirmation and the receipt posts without fanfare; reduced motion: all values visible; sound: none.

## Open questions

- Is 60 hens the right starter size, or does the daily chore become a grind before the first sale?
- Should hens be named individually or stay an aggregate? Naming builds attachment but complicates culling.
- How much of the premium difference should be explained before housing versus discovered at the first sale?

## Acceptance criteria

- [ ] A student can buy, house, feed, collect and sell eggs without reading JSON or a tool name.
- [ ] Buying hens, selling eggs or hens, and any treatment show a preview and a confirmation.
- [ ] Every result appears in the journal/inbox and can be inspected from the flock screen.
- [ ] The range egg premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] A treatment withdrawal visibly blocks the Sell button and states the days remaining.
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle rail shows the current stage, the next stage and days remaining.
- [ ] A spent-hen cull recommendation states age/condition/health reasons and a quote.
- [ ] The manure the flock produces is visible in holdings and can be applied or sold.
- [ ] A failed purchase or sale leaves the farm unchanged and explains the next valid action.
- [ ] No raw tool name, JSON or engine id appears on the flock screen; pickers show human labels.
- [ ] Every number in the buy, treat and sell dialogs is bounded, unit-labelled and defaulted where safe; estimates are labelled.
- [ ] The confirm dialog shows cash before -> after and the one consequence that matters before the player commits.
- [ ] Confirming ends on an in-dialog receipt with the outcome, money lines and "Do another".
- [ ] A test would fail if the withdrawal stopped blocking Sell or if the range premium disappeared from the housing choice (the gate is tested at `herd-plan.test.ts:489-547`; no premium test exists because no housing choice shows it).

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and the egg-premium math are engine calibration; the UI only needs stable numbers.
- Natural HPAI draw and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with an indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth.
- Predation modelling and pasture state come from the environmental systems; the UI shows risk and outcome.
