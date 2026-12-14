# Chicken farmer (layers / broilers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/01-chicken-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a student can buy layers, feed, water, treat, collect and cull through curated poultry chores and a six-tab Herd page, but there is no Poultry card, Flock screen, egg-lot view, range-premium preview or lifecycle timeline, and the poultry batch projection never reaches the dashboard.

## What the prompt asks for

- Buy a 60-hen starter flock at a published per-head price, choose coop or coop + range, and see the range egg premium before committing.
- A Poultry card on the farmstead map and a Flock screen with Home, Feed, Health, Eggs, Lifecycle, Sell and History tabs.
- A flock header with hens, age, condition, eggs per hen per day, range premium, bedding and withdrawal chips.
- Housing cards with capacity, siting badges (predation, contamination, overcrowding) and a bedding-age refresh action.
- Ration and water management with an adequacy meter and a transition-penalty warning before a ration switch.
- Egg collection with dozens, grade, range premium, price and a sell-lot flow on a readable ticket.
- Vet/treatment with a withdrawal countdown that visibly blocks sale.
- Lifecycle actions: incubator eggs (21 days), place chicks, force molt, cull or retire with an honest quote.
- Manure visible in holdings and applicable to a field.
- Warnings before harm (heat, stale bedding, withdrawal, near capacity, HPAI/control zone) and a persistent depopulation card.
- Every result and rejection in the journal/inbox in plain language with the next valid action.
- Chores as assignable work orders; an egg-collector machine card that never hides manual collection.
- An AI cockpit flock view with calls, state deltas and rejected-call codes.
- A tutorial chain, keyboard path, non-colour status, units, chart alternatives and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a starter flock with species, head and housing | partial | yes | partial | `action-catalog.ts:208` `buy-livestock`; `livestock.ts:106-146` schema offers `species`, `head`, `housing: confined/range`; `shop-dialog.tsx:114-121` is one button with no price or premium |
| Poultry card on the farmstead map | partial | no | no | `farm-board.tsx:61-64` maps poultry/layer/broiler species to a `HEN` badge; `farm-board.tsx:237-288` renders every herd as the same chip with health band and alert words; no eggs, age or bedding days |
| Flock header (eggs/hen/day, premium, bedding, withdrawal) | partial | partial | no | `animals-desk.tsx:630-644` header is id, species badge and Close; `view-model.ts:42-60` `HerdTile` has health, feed, water, beddingDry, heatDanger, withdrawal but no egg rate, flock age or premium |
| Flock screen with Home/Feed/Health/Eggs/Lifecycle/Sell/History tabs | partial | partial | no | `animals-desk.tsx:517-548` `HERD_TABS` are Home, Feed, Health, Breeding, Sell, History with arrow-key tablist (`608-626`); no Eggs or Lifecycle tab |
| Housing capacity and siting badges | partial | partial | no | `animals-desk.tsx:999-1034` capacity gauges; `herd-plan.ts:218-226` housing section; `housingHeadroom` in `entity-choices.ts:178`; no predation/contamination/overcrowding badges |
| Bedding age and refresh | partial | partial | no | `observe-views.ts:3595-3607` projects `beddingDry`/`beddingStale`; `farm-board.tsx:105` says "Bedding stale"; refresh only through `husbandry-bedding` (`action-catalog.ts:384`) |
| Ration and water with an adequacy meter | partial | partial | partial | `herd-plan.ts:371-420` reserve meters with an Estimate/Reported badge; `animals-desk.tsx:315-353`; ration records via `herd-plan.ts:557-562`; no adequacy meter or switch-penalty preview |
| Collect eggs with dozens, grade, premium and price | partial | partial | partial | `collect` at `action-catalog.ts:245`; `herd-plan.ts:332-341` shows only generic product units; the range premium exists in the engine (`registry-livestock-sales.ts:303-316`) but is never surfaced |
| Treat/vet with withdrawal blocking sale | partial | partial | partial | `treat` (`action-catalog.ts:235`); `herd-plan.ts:625-652` `saleBlock`; banner `animals-desk.tsx:299-313`; `WITHDRAWAL_ACTIVE` copy `language.ts:25`; herd-card sale actions filtered when blocked (`animals-desk.tsx:802-805`) |
| Lifecycle (incubate, place, molt, cull) | partial | partial | partial | Curated actions `action-catalog.ts:653-725`; `observe-views.ts:3521-3523` projects poultry batches; `herd-plan.ts:433-467` only models breeding/calving/lactation, so batches never render |
| Manure visible and usable | partial | partial | no | `manure-desk.tsx:187-469` with storage gauges and MMP card; `manure-spread-wizard.tsx:85` setback checks; not linked from the flock |
| Warnings and a persistent disease card | partial | partial | no | `animals-desk.tsx:460-480` herd alert block; `farm-board.tsx:102-108` alert words; `suggestions.ts:222-258` heat/bedding/withdrawal suggestion; journal Alerts tab `journal-panel.tsx:55-60`; no persistent depopulation card |
| Chores, crew coverage, egg-collector machine | partial | no | no | `workforce-panel.tsx:36-146` lists workers and four tool shortcuts; `coverageGaps` is rendered only in the People desk (`people-desk.tsx:581-590`); no chore coverage or automation asset card |
| Results in journal/inbox with a link back | partial | partial | no | Local journal `language.ts:117-153`; inbox tab `journal-panel.tsx:117-123` is read-only and `onOpenRecord` links records, not the flock |
| AI flock view | no | no | no | `AIScreen.tsx:806-825` streams raw log lines; `decision-trace-panel.tsx` groups calls by tool but has no flock entity view |
| Tutorial chain | partial | n/a | n/a | `tutorial.ts:82-87` has one generic "Tend an animal" objective; `onboarding.ts:9` explains the map in one sentence |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `farm-board.tsx:237-288` gives every herd the same chip; the `HEN` glyph is the only poultry identity, and eggs today, flock age, bedding days and range premium are discarded even though `view-model.ts:148-225` already reads the herd observation.
- `herd-plan.ts:35-45` `HerdSnapshot` has no `poultryCycle`, egg count, bedding age or premium, so `herdSections` (`128-235`) can never show them.
- `animals-desk.tsx:517-548` has no Eggs or Lifecycle tab, and the Eggs information the prompt wants (dozens, grade, premium, price) has no component anywhere.
- `action-catalog.ts:653-725` exposes register/set-eggs/place/light/molt/cull but no egg grading or egg-lot sale verb; the engine's range premium (`registry-livestock-sales.ts:303-316`) has no preview line.
- `shop-dialog.tsx:114-121` sells animals from one undifferentiated button; the housing choice and its consequence only appear inside the `buy_livestock` form (`livestock.ts:120-136`).
- `suggestions.ts:142-152` reduces every herd to "Feed a herd", and `tutorial.ts:82-87` to "Tend an animal"; neither knows a flock exists.
- `glossary.ts:150-186` defines Withdrawal, Colostrum, Gestation, Lactation, Cull and Quarantine but not molt, incubation or HPAI, all of which the prompt teaches on first use.
- `office-dialog.tsx:191-215` registers no poultry desk, so the Office has an Animals tab but no Flock room.
- `workforce-panel.tsx:36-146` shows people, not chores: there is no assignment, hours or skipped-work line for daily poultry chores, and no egg-collector machine card.

## Proposed UX

- **Poultry card:** a HEN-styled tile on the farm board with hens, age in days, health band, eggs today, bedding chip and one alert icon; Enter opens the Flock screen. The chip shows the settled egg count, never a forecast.
- **Flock screen:** a persistent header (hens, age, condition, eggs/hen/day, range premium badge, bedding chip, withdrawal chip, autonomy badge) over a tablist: Home, Feed, Health, Eggs, Lifecycle, Sell, History. Each tab opens with a one-line "what this does" hint, mirroring `HERD_TABS`.
- **Home:** two housing cards ("Coop", "Coop + range") showing capacity, today's egg price and the premium delta before confirm; siting badges as icon + word (Predation, Contamination, Crowding); a bedding row with days since change and a Refresh button that previews cost and labour.
- **Feed:** current ration card, adequacy meter (needs met today), water demand, seasonality note; "Switch ration" states the transition penalty and the days it lasts before applying.
- **Eggs:** "Collected today: 51 eggs / 4.25 dozen (settled)" separated from "Tomorrow: 47-53 (estimate)"; grade, range premium and price per dozen; Collect and Sell lots with a net preview.
- **Health:** condition and health gauges, disease cards, treatment log, withdrawal countdown and a primary "Call vet". While a withdrawal runs, Sell is disabled with "5 days remaining - treats <cause>".
- **Lifecycle:** a stage timeline (incubator -> chick -> pullet -> laying -> molt -> spent) with the current stage highlighted, days left per stage, and one primary action per stage: set eggs, place chicks, force molt, retire.
- **Sell:** a cull recommendation card ("405 days, condition 2, health 68 - quote 150 cents/head"), a quote table and a confirm dialog; a blocked row names withdrawal, disease or depopulation and links to the fix.
- **After any action:** a result strip with cash and inventory deltas, a journal line, an inbox entry and the card updating in place.
- **Empty state:** "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price." One button opens the purchase form with `species=layer` prefilled.

## Data and server needs

- Project the existing poultry observation into a typed `FlockDetail` slice in `DeskViews` (`protocol.ts:930-938`): `poultryBatches` (`observe-views.ts:3521-3523`), `beddingStale` (`3604-3607`), `heatDanger`/`thi` (`3562-3565`), `withdrawalClocks` (`3525-3527`) and the existing `productUnits`.
- Add egg-lot fields (dozens, grade, range premium, price per dozen) from inventory/honey-style lot projections; the premium authority is `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:303-316`) and must be labelled a preview, not a settlement.
- Extend `PreviewResult.details` for `buy_livestock` (housing premium delta), `manage_livestock` collect/treat and `manage_poultry` set-eggs/place/molt so `action-dialog.tsx:264-289` can render a real ticket.
- Put an optional entity reference on `InboxEntryView` (`protocol.ts:1160-1170`) so a poultry result links back to the flock.
- Keep `redactSeeds` in force; health, withdrawal and egg fields must survive redaction.
- No new engine math is needed for the first slice; every number already exists in the observation or the catalog.

## Accessibility

- Keyboard path: farm map -> Poultry card (Enter) -> tablist (arrow keys, Home/End, already implemented at `animals-desk.tsx:608-626`) -> action -> dialog -> confirm; `ActionDialog` traps focus (`action-dialog.tsx:64`) and must restore it to the invoking button.
- Never colour-only: premium, withdrawal and bedding carry an icon plus a word ("Withdrawal: 5 days"), matching the alert-word pattern at `farm-board.tsx:102-108`.
- Units with tabular figures everywhere: "51 eggs / 4.25 dozen / 320 cents per dozen"; `fmt` in `animals-desk.tsx:89-98` is the pattern and needs a dozen/egg case.
- The lay curve and egg history need a text summary and a data-table toggle, the same treatment `LineTable` gives other records (`animals-desk.tsx:201-242`).
- `prefers-reduced-motion` already disables `fb-rise` and `fb-pulse-dot` (`global.css`); egg count-ups must respect it and the day advance must stay short.
- Plain 8th-grade copy; molt, incubation and HPAI explained on first use through the glossary dialog.

## Player mental model and learnability

- **Prerequisites:** animals need feed, water and shelter; a flock ages; eggs come from healthy hens; a treatment can hold the eggs.
- **Likely misconception:** eggs arrive automatically and a hen lays forever. The Poultry card must show the chain hens -> care -> eggs -> sale, and the lay curve must visibly decline with age and molt.
- **First success:** housing the starter flock and collecting the first egg lot.
- **Teaching order:** housing and the range premium, then daily feed and water, then collect and sell eggs, then bedding and health, then withdrawal, then incubator, molt and culling.
- **Safe practice:** practice mode with the starter flock; the first egg sale is reversible; the Lifecycle tab stays locked until the first cycle completes.

## Usability risks

- **The withdrawal block reads as a bug** - prevention: Sell states the withdrawal, days remaining and the treatment that caused it; recovery: a link to the Health countdown.
- **The range premium is discovered only after housing** - prevention: both housing cards show egg price and the premium delta before confirm; recovery: a housing-change dialog previews cost and transition effects.
- **Today's eggs are read as a forecast** - prevention: "Collected today: 51 (settled)" is separated from "Tomorrow: 47-53 (estimate)"; recovery: the Eggs history table shows actuals against estimates.
- **The flock screen looks identical in every mode** - prevention: an autonomy badge in the header; recovery: the badge opens the mode explainer.

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock.
- **During:** a calm daily rhythm of feeding and collecting, punctuated by a heat or disease card that demands a decision.
- **After:** pride when the egg money posts; gravity rather than glee when a flock is retired.
- **Peak and ending:** the first full egg sale is the peak; retiring the flock is the ending - show the flock's cumulative eggs and money earned. Remove grind: never repeat an unchanging chore more than it teaches.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card settles on the collected count; reduced motion: final count with a 150 ms highlight; sound: a soft cluck, opt-in.
- **Range premium on the sell ticket** (level 2): the premium line lights once and the net counts to the settled value; reduced motion: static badge and final net; sound: none.
- **Heat or disease card** (level 2): a calm amber card scales once with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Flock retirement** (level 3, milestone): the ticket and a short recap (eggs, money, best day) appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is 60 hens the right starter size, or does daily collection become a grind before the first sale?
- Should hens be named individuals or an aggregate - does naming build attachment or complicate culling?
- How much of the range premium should be explained before housing versus discovered at the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] Treatment withdrawal blocks Sell and states the days remaining.
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows current stage, next stage and days remaining.
- [ ] Manure is visible in holdings and can be applied or sold.
- [ ] Eggs show today's settled count separately from tomorrow's estimate.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and egg-premium math are engine calibration; the UI needs stable numbers.
- HPAI draws and control-zone enforcement are engine rules; the UX assumes they arrive as events with indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `farm-board.tsx:237-288` gives every herd the same chip; the `HEN` glyph is the only poultry identity, and eggs today, flock age, bedding days and range premium are discarded even though `view-model.ts:148-225` already reads the herd observation.
  - `herd-plan.ts:35-45` `HerdSnapshot` has no `poultryCycle`, egg count, bedding age or premium, so `herdSections` (`128-235`) can never show them.
  - `animals-desk.tsx:517-548` has no Eggs or Lifecycle tab, and the Eggs information the prompt wants (dozens, grade, premium, price) has no component anywhere. (re-verify: EggPanel/LifecyclePanel now exist in the herd page, not as tabs)
  - `action-catalog.ts:653-725` exposes register/set-eggs/place/light/molt/cull but no egg grading or egg-lot sale verb; the engine's range premium (`registry-livestock-sales.ts:303-316`) has no preview line.
  - `shop-dialog.tsx:114-121` sells animals from one undifferentiated button; the housing choice and its consequence only appear inside the `buy_livestock` form (`livestock.ts:120-136`).
  - `suggestions.ts:142-152` reduces every herd to "Feed a herd", and `tutorial.ts:82-87` to "Tend an animal"; neither knows a flock exists.
  - `glossary.ts:150-186` defines Withdrawal, Colostrum, Gestation, Lactation, Cull and Quarantine but not molt, incubation or HPAI, all of which the prompt teaches on first use.
  - `office-dialog.tsx:191-215` registers no poultry desk, so the Office has an Animals tab but no Flock room.
  - `workforce-panel.tsx:36-146` shows people, not chores: there is no assignment, hours or skipped-work line for daily poultry chores, and no egg-collector machine card.
- **Verification:** spot-checked in source: `farm-board.tsx:61-63` still renders one HEN chip; `animals-desk.tsx` now has EggPanel and LifecyclePanel (eggs ready, laying head, lay multiplier, flock program) though not as separate tabs - the 'no Eggs or Lifecycle' gap is partly stale.
