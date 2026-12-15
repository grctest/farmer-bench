# Laying-hen flock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-01-layer-hen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a layer flock gets Poultry tabs, an egg-lay readout and a batch timeline, but the screen never shows eggs per hen per day, the range premium, a collect or sell verb, or a cull recommendation.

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
| Buy hens with price preview | partial | yes | yes | `buy-livestock` action; price, cost, cash-after lines in `action-summary.ts:227-272` |
| Poultry card on the map | partial | n/a | n/a | generic Herd card with species label, head, health band, alerts in `farm-board.tsx:205-291` |
| Flock detail screen | yes | yes | partial | `HerdPage` in `animals-desk.tsx:1780-2033` |
| Header with eggs/hen/day and premium | no | no | no | `EggPanel` states it is not published, `animals-desk.tsx:928-931`; species header only shows eggs ready, laying head, multiplier, `herd-plan.ts:1826-1852` |
| Tabs with one-line hints | yes | yes | partial | tab library `herd-plan.ts:955-1026`; hint rendered at `animals-desk.tsx:1926-1930` |
| Capacity bar and siting badges | partial | partial | no | housing used/capacity `herd-plan.ts:317-325`; housing gauges `animals-desk.tsx:3070-3105`; no siting badges |
| Bedding age and refresh | partial | partial | no | bedding badge `animals-desk.tsx:2155-2159`; `husbandry-bedding` `action-catalog.ts:621-630`; no preview |
| Ration adequacy and switch penalty | yes | yes | partial | `RationCard` `animals-desk.tsx:464-563`; switch clock 544-556 |
| Egg collection and lot sale | partial | yes | partial | `EggPanel` read-only with raw "Collect with" string, `animals-desk.tsx:887-889`; collect action `action-catalog.ts:418-426` |
| Withdrawal blocks Sell | yes | yes | yes | `SaleGateBanner`, `sale-gate-banner.tsx:35-99`; gate order `herd-plan.ts:853-916` |
| Incubator, placement, lighting, molt | partial | yes | partial | read-only timeline `animals-desk.tsx:936-976`; verbs `action-catalog.ts:926-999`; engine `tools/registry/poultry.ts:33-48` |
| Molt production dip | partial | partial | no | days-to-molt and recovery rows `animals-desk.tsx:901-911`; molt verb `action-catalog.ts:970-979`; no dip display |
| Spent-hen cull recommendation | no | partial | partial | Sell tab lists sale records only `animals-desk.tsx:2016-2020`; `cullQuote` `herd-plan.ts:692-698` |
| Manure visible and spreadable | partial | yes | no | Manure desk exists; no link from the flock page; manure is a catalog product `catalog/data/animals/animals.json:12` |
| Heat, bedding, HPAI warnings | partial | partial | partial | herd alerts `animals-desk.tsx:1723-1743`; risky-herd suggestion `suggestions.ts:227-263`; no HPAI card |
| Persistent depopulation card | no | no | no | only the standstill/quarantine banner, `sale-gate-banner.tsx:53-97` |
| Rejection with next valid action | yes | yes | yes | `OutcomeBanner` + `explainCode` `outcome-banner.tsx:76-110`, `language.ts:380-392` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- Eggs per hen per day and the range premium never reach the screen: `EggPanel` prints "Eggs per hen per day is not published" (`animals-desk.tsx:928-931`) even though laying head and the lay multiplier are published (`herd-plan.ts:1173-1192`).
- The Eggs tab is read-only. There is no Collect button, and the only pointer to the verb is the raw string `perform_species_chore action=collect_eggs` (`animals-desk.tsx:887-889`, source `observe-alerts.ts:4259`).
- The Lifecycle tab renders batches but none of the poultry verbs (register, incubate, place, light, molt) that the catalog already defines (`action-catalog.ts:926-999`); `poultryNextActions` is on the wire (`protocol.ts:4183`, `observation.ts:4996-4998`) and no frontend file reads it.
- Housing is chosen only at purchase (`action-fields.ts:586-591`); there is no move/assign action for an existing flock, and neither option shows the 1.12 range egg premium the engine applies (`housing.ts:201,207`, `grazing.ts:148`).
- The Sell tab shows only linked sale records (`animals-desk.tsx:2016-2020`); there is no cull recommendation built from age, condition or health, though the cull verb exists (`action-catalog.ts:1213`).
- The flock header shows the raw herd id in monospace (`animals-desk.tsx:1877`); the plain species label exists (`species-label.ts:35-42`) but is used only on the farm board (`farm-board.tsx:217`).
- Bedding age is a destructive badge past 7 days (`animals-desk.tsx:2155-2159`) with no threshold explanation, no cost preview and no refresh action beside it.
- Manure the flock produces has no path from the flock page to the Manure desk.
- There is no HPAI/control-zone or depopulation card; the sale gate carries standstill, quarantine and withdrawal only (`herd-plan.ts:859-911`).

## Proposed UX

- Keep the herd board but give a poultry herd a richer tile: species label ("Laying hens"), head, eggs ready, bedding age and the worst alert, each with an icon and a word. One tile, no new panel.
- Flock header: species label first, then chips for hens, health band, eggs ready, bedding days, withdrawal days and a premium chip once the premium is published. The raw id moves to a copy control, not the title.
- Home tab: capacity bar, bedding card ("9 days since change - refresh costs X and restores Y") and a housing card that compares "Coop" against "Coop + range (+N% egg price)" before either is chosen.
- Eggs tab, primary flow: a big Collect button carrying the ready count -> receipt with dozens, grade, premium and money -> "Sell lots" from the same receipt -> the sale gate chip sits beside the button, never on another tab.
- Lifecycle tab: a horizontal stage rail (incubator -> chick -> pullet -> laying -> molt -> spent) fed by `poultryBatches`, with the next engine action as one inline button from `poultryNextActions` and a countdown per stage.
- Health tab: disease card, withdrawal countdown with the treatment name, and a vet button. Sell stays disabled with the cause on its face.
- Sell tab: a cull recommendation card ("405 days, condition 2, health 68 - quote 150¢/head") with a confirm dialog, and the sale gate above it.
- Warnings arrive as inbox cards with a cause and one action; a depopulation order is a persistent premises card, not a toast.
- Empty state: "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price."
- Receipt ends on the lesson line ("range housing lifted the egg price by N¢/dozen") and "Do another".

## Data and server needs

- Publish an eggs-per-hen-per-day rate (or a bounded estimate with its basis) on the herd observation; today only `uncollectedEggs`, `layingHead` and `layMultiplier` are in `eggLay` (`observe-alerts.ts:4255-4262`).
- Publish the range egg premium multiplier per housing kind, or on the herd, so the housing choice can show it before purchase; it is currently engine-only (`housing.ts:304-306`) and applied at sale (`registry-livestock-sales.ts:310-324`).
- Add a housing assign/move verb (or a prefillable housing field) so an existing flock can change housing.
- Project `poultryNextActions` into the flock screen view (`protocol.ts:4183`).
- Publish spent-hen cull quote inputs and price beside the cull action, and the egg grade on the collected lot.
- Publish a premises-level depopulation/control-zone state and the standstill radius the engine already computes (`livestock-reportable.ts:105-118`).
- Expose a per-herd manure balance so the flock can link to the Manure desk.

## Accessibility

- The tab strip already uses roving focus with arrow/Home/End keys (`animals-desk.tsx:1853-1871`); keep it and give Collect a documented shortcut.
- The action dialog traps focus and restores nothing today (`action-dialog.tsx:137`); the receipt must return focus to the Eggs tab.
- Premium, withdrawal and bedding each need an icon plus a word, never tone alone (the tone map is colour classes, `animals-desk.tsx:180-186`).
- Numbers already use `tabular-nums` (`animals-desk.tsx:304,528`); every egg, dozen and ¢/dozen value must carry a unit, and a missing rate must read "not published", never 0.
- At 360 px the header badges and tabs wrap (`animals-desk.tsx:683-693,1896-1925`); the egg table must stack and Collect stays 44 px tall.
- Reduced motion already disables `fb-rise` under the media query and the data attribute (`global.css:216-236,263-281`); the egg count-up must end on the settled value and be skippable.
- Name the control "Collect eggs", never the enabling tool id; axe-clean with the Sell dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a flock produces eggs daily and that animals need feed, water and housing.
- **Likely misconception:** eggs appear in inventory by themselves. The Eggs tab must show the chain hens -> feed and care -> eggs ready -> collect -> sell, with the premium step visible.
- **First success:** collect the first egg lot and watch the dozens and the cash line post on one receipt.
- **Teaching order:** housing and premium, feed and water, collection, sale, bedding and health, withdrawal, lifecycle and molt.
- **Safe practice:** the starter flock is small, the first sale runs in practice mode, and each tab hint states what the tab does in one line.

## Usability risks

- **The withdrawal block looks like a bug** - prevention: the Sell button carries "5 days remaining" and the treatment that caused it; recovery: the chip opens the Health countdown.
- **Stale bedding is discovered only after health falls** - prevention: bedding-age chip with the 7-day threshold and a refresh action; recovery: the refresh preview shows cost and expected recovery.
- **Range premium is hidden until after housing** - prevention: show the premium beside both housing options; recovery: allow a housing change with its cost and transition effects.
- **Egg counts are trusted as exact while production is a rate** - prevention: label today's count observed and any forecast an estimate; recovery: history shows daily actuals.
- **A raw tool id appears on the Eggs tab** - prevention: render the action label; recovery: keep the id in a developer-only title.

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
- [ ] A test would fail if the withdrawal stopped blocking Sell or if the range premium disappeared from the housing choice.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and the egg-premium math are engine calibration; the UI only needs stable numbers.
- Natural HPAI draw and control-zone enforcement are engine rules; the UX assumes the engine reports them as events with an indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth.
- Predation modelling and pasture state come from the environmental systems; the UI shows risk and outcome.
