# Consequence audit: layer hens and eggs - gameplay UX prompt

> Adapted from `prompts/consequences/animals/04-layer-hens-and-eggs.md`. Focus: the Guided Farm experience of flock neglect, litter decay, egg loss, disease standstill and recovery in the layer flock.

## Player fantasy

You keep a laying flock and collect the morning eggs. You want to feel the daily bargain - feed, water, clean litter, a full basket - and then the honest chain when it slips: wet litter, a skipped collection, one sick bird. And recovery should taste like work: fresh litter, a brooder check, a vaccination, a standstill - with the flock's lay rate and shell quality telling you the truth afterwards.

## Goals

- **See the baseline:** flock id, head, age, lay rate, shell quality, product units, feed and water reserves, litter condition, collection stamp, coop type, light program, health and vaccination state, quarantine.
- **Name the trigger:** skipped feed or water chores, litter gone stale and wet, an overcrowded coop, a skipped egg collection, a skipped brooder or litter chore, or a diseased bird introduced under `realism_v1`.
- **Feel the first effect:** reserve share, litter condition, health, shell quality, uncollected egg units, disease severity and the care stamp change - visibly.
- **Watch it compound:** litter decays two points per night and debits health below 40%, lay falls, shell quality drops, uncollected eggs age, and any documented grade or storage decay accrues under clear bounds.
- **See it spread:** one sick bird reaches flock-mates through shared litter, coop air and feed and water; contaminated eggs reach the same lot and buyer; an HPAI order puts the whole flock under standstill and can depopulate it.
- **Find it again after the year boundary:** health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt and light state, and depopulation history survive the rollover.
- **Act on the first warning:** a flock card that names the cause, severity, flock ids, deadline and the enabling action before the eggs or the flock are lost.
- **Recover at a real cost:** restore feed and water, run the litter and brooder chores, collect, thin, treat or vaccinate, enforce standstill, or depopulate with indemnity - charged once and bounded, with residual damage kept.
- **Face the buyer:** dirty, broken, contaminated or withdrawn eggs and unhealthy hens are downgraded or refused at every outlet.
- **Reconcile:** egg dozens, spent-hen head removal, lot provenance, cash, receivables, indemnity, evasion fine and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk flock page, the coop and range card, the egg basket, the brooder card, the litter card, the health board, the standstill and movement card, and the egg sale gate.
- **Manual:** the poultry and species-husbandry tool groups - brief.
- **AI cockpit:** the flock view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the flock card and the basket: reserve, litter, lay, uncollected eggs, any alert.
2. **Choose** the next chore or action: feed, water, litter, brooder, collect, vaccinate, thin.
3. **Confirm** with the cost and the expected effect.
4. **See** the lay and shell result settle and the journal line post.
5. **Review** whether the flock recovered or the penalty is still accruing.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Feed / water | Flock > Feed | Quantity | Restores reserve; hunger and thirst tiers fall |
| Brooder check | Brooder card | - | Keeps chicks in the 24-35 °C band |
| Change litter | Coop card | - | Resets litter condition and stops the nightly health debit |
| Collect eggs | Egg basket | - | Books the nightly accrual into saleable dozens |
| Vaccinate | Flock > Health | Programme | Raises coverage against flock disease |
| Treat | Flock > Health | Product, ids | Posts treatment and starts withdrawal |
| Start forced molt | Flock > Production | Flock | Resets the lay cycle at a cost and a light-program change |
| Issue movement certificate | Movement card | Herd, destination | Allows movement out of a control zone |
| Standstill / depopulate | Health board | Order | Confines or ends the flock; depopulation plans indemnity |
| Sell eggs / spent hens | Sale gate | Dozens, head, buyer | Settlement from shell quality, housing, health and withdrawal |

- Chores are one tap with the flock preselected; where a count is asked for (thin, sell dozens, sell spent hens) it is bounded by the flock's head or the basket's collected units, unit-labelled ("dozens", "head"), and defaults to the whole basket for a sale.
- The egg sale uses a lot picker from the basket with grade and age, and a buyer picker; the movement certificate asks for a destination from a list, never a typed herd id.
- Depopulation is a confirm-only dialog that shows the indemnity, the flock lost and the records kept before its acknowledgement can enable.

## Screens and panels

- **Flock header:** head, age, lay rate, shell quality chip, litter condition, light program, withdrawal chip.
- **Coop card:** density against the cap, litter age, and the brooder temperature when chicks are present.
- **Egg basket:** collected versus uncollected units, grade, and storage temperature against the safe threshold.
- **Health board:** disease cards with severity, vaccination coverage, quarantine, HPAI standstill.
- **Movement card:** control zone, certificate state, and the evasion fine if you move without one.
- **Sale gate:** shell multiplier, housing premium, refusal code and release path.
- **Empty state:** "No flock yet. The starter coop arrives with 60 hens; feed and water them first."

## Feedback and consequences

- **Before commitment:** the chore cost and expected effect; the molt cost; the depopulation indemnity preview.
- **After commitment:** the lay rate, shell grade, litter state and the journal line.
- **Warnings:** feed or water reserve low, litter wet, brooder outside 24-35 °C, eggs uncollected, coop over cap, standstill active, HPAI control zone.
- **Never hide:** a downgraded egg lot, an indemnity shortfall, an evasion fine, or the fact that recovery is partial.
- **Receipt:** a collection, a litter change and a sale each end on a receipt with the units, the grade and the cash or health effect; a refused egg lot receipt keeps the refusal and the release path instead of closing.
- **The deal before commitment:** the sale gate shows dozens × price, the shell and housing multipliers and cash after before you confirm; the depopulation preview shows the indemnity before its confirmation.
- **Estimates stay estimates:** egg grade and the storage downgrade are estimates until settlement, and an unpublished storage temperature is "not measured", not cold.

## Progression and unlocks

- **New player:** the opening flock, feed and water, and the first collection.
- **Mid game:** litter and brooder chores, molt and light, vaccination.
- **Later:** HPAI standstill and depopulation, movement certificates, year-boundary carry-over.

## Failure and recovery

- "The hens have no feed. Lay and shell quality will fall tonight." -> Feed.
- "The litter is wet and stale. Health is being debited each night." -> Change litter.
- "The brooder is outside 24-35 °C. Chicks are losing health." -> Adjust.
- "Eggs are piling up uncollected. They are ageing in the nest." -> Collect.
- "The coop is over its cap. Density is cutting the egg premium." -> Thin.
- "A reportable disease is suspected. Movement is under standstill." -> View order.
- "The eggs were refused: dirty shell and a withdrawn flock." -> Clean, wait out withdrawal.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Daily chores are work orders: feed, water, litter, brooder, collection, health watch. The crew panel shows assigned workers and what is skipped.
- The plan queue can stage a sequence: collect -> litter -> brooder -> vaccinate.

## Accessibility and comfort

- Keyboard path: flock list -> flock page -> coop -> action -> confirm.
- Shell quality, disease, standstill and withdrawal are icon + text.
- Numbers in kg, litres, °C, dozens and dollars, tabular and with units.
- Reduced motion for the lay gauge; no flashing on a disease or depopulation event.
- Plain copy for molt, standstill, depopulation, indemnity and shell quality, with a tooltip on first use.
- At 360 px the basket and the health board stack in one column with no horizontal scroll; collected versus uncollected is told by label and count, never colour alone; collection chips are 44 px.
- Axe clean on the flock page with the standstill and depopulation dialogs open; the sale button's accessible name includes the dozens it will sell.

## Player mental model and learnability

- **Prerequisites:** hens need feed, water, clean litter and light; eggs must be collected and kept cool.
- **Likely misconception:** "eggs wait safely in the nest." The basket shows uncollected units ageing and the grade slipping, so collection reads as a daily chore, not a harvest.
- **First success:** a full morning basket of clean, premium eggs.
- **Teaching order:** feed and water -> litter -> collection -> brooder -> molt and light -> vaccination -> standstill and depopulation -> movement.
- **Safe practice:** practice mode; chores are reversible; a sale is previewed.

## Usability risks

- **Uncollected eggs are read as stored eggs** - prevention: the basket separates collected from uncollected and shows their age; recovery: collect now and grade honestly.
- **A standstill reads as a freeze** - prevention: the standstill card names the order, the control zone and the release path; recovery: movement certificate or wait.
- **Depopulation is taken for a reset** - prevention: the plan shows the indemnity, the lost flock and the history kept; recovery: confirm only after the preview.
- **Trust risk: shell and storage grades are estimates until the lot settles** - prevention: label the estimate and the factors; recovery: the egg ticket shows the final multiplier.
- **The standstill card hides the certificate action** - prevention: the release path sits next to the order on the same card; recovery: the movement dialog is reachable from it without leaving the page.
- **Depopulation is confirmed by momentum** - prevention: the confirm requires the indemnity preview to be acknowledged; recovery: the receipt keeps the indemnity and the history stays inspectable.

## Emotional experience and pacing

- **Before:** the small daily pleasure of a flock.
- **During:** busy chores, then a sick-bird card that raises the stakes.
- **After:** satisfaction at a full basket, or the weight of a depopulation order.
- **Peak and ending:** the first HPAI standstill is the peak; the settlement of the spent hens is the ending. Remove helplessness: always show the next action.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into the basket and settle; reduced motion: final count; sound: soft cluck, opt-in.
- **Litter changed** (level 1): the litter bar resets and the nightly health debit stops; reduced motion: static bar; sound: none.
- **Chicks arrive** (level 3): the brooder fills and the count settles where the hatchery seam is present; reduced motion: static count; sound: tiny chirps, opt-in.
- **Standstill lifted** (level 2): the movement card clears; reduced motion: static card; sound: one calm note.

## Open questions

- Should the opening flock be the tutorial flock for every player?
- How much of HPAI should appear in the standard ruleset versus `realism_v1`?
- Should uncollected eggs ever be recoverable by a later collection, or is the loss final?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The opening flock's zero feed and water reserve is surfaced immediately, not after the first night.
- [ ] Litter decay debits health nightly and the penalty persists until the litter is changed.
- [ ] Uncollected egg units accrue and are visibly distinct from collected stock.
- [ ] A contaminated or withdrawn egg lot is refused at every outlet, including the spent-hen buyer.
- [ ] HPAI standstill and depopulation show the indemnity, the movement limits and the history kept.
- [ ] Egg storage above the safe temperature downgrades the lot at settlement.
- [ ] Chore claims cannot double-credit or double-charge.
- [ ] Every chore is one tap with the flock preselected; count fields are bounded, unit-labelled and defaulted.
- [ ] The egg sale receipt shows dozens, grade, multipliers and cash; a refusal keeps the lot and the release path.
- [ ] Depopulation shows the indemnity and the records kept before its confirm can enable.
- [ ] The flock page at 360 px has no horizontal overflow and 44 px chore targets.
- [ ] Axe reports no serious/critical violations with the standstill and depopulation dialogs open.

## Core dependencies (out of scope)

- The lay curve, litter decay and shell-quality models are engine calibration; the UI displays them.
- Egg grade multipliers, housing premiums and HPAI risk are engine/catalog truth.
- Indemnity, fines and NAV are engine settlement; the UI reconciles but never recomputes.
