# Egg shell quality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the herd page still publishes eggs ready, laying head, lay multiplier and the collect chore, and the egg lot now carries its settled shell/housing multipliers all the way into the sale price; but shell quality, grade counts, cracks and dirt are never shown, the multipliers that moved the price appear as bare unitless numbers (or fall past the receipt's 20-key cap), and the housing guide exists only as a Manual tool result. There is no Egg room, no per-grade buyer comparison and no breaker route.

## What the prompt asks for

- Egg quality made visible: shell grade, cracks, dirt, size and the price each commands.
- The revenue effect of shell quality in dollars per dozen, not a vague multiplier.
- Housing and ranging taught as quality levers: crowding, nesting, feed, heat, range access.
- A housing-guide checklist with a payoff, so the premium is understood.
- Buyer comparison: carton buyer, breaker and direct/CSA with different standards and prices.
- A fast egg-room loop: collect, grade, pack, sell, cull.
- Guided Farm: an Egg room card in Holdings, the morning collection task, a Housing guide card and Market buyer offers.
- Manual: collection, grading, packing and sale forms, housing and range controls, Records → Livestock → Eggs.
- AI cockpit: a decision card reading shell quality and guide status, then choosing a buyer or a housing change.
- Failure states: high crack rate with a cause, no buyer for a grade, heat-spoiled eggs, unmet guide items, old flock.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Morning collection readout | yes | yes | partial | The Eggs tab lists eggs ready, laying head, lay multiplier and the collect tool (`animals-desk.tsx:978-1035`); the chore is `perform_species_chore action=collect_eggs` (`observe-alerts.ts:4245-4252`). |
| Shell grade, cracks, dirt, size | no | no | no | `shellQualityPct` is projected on poultry batches (`observe-views.ts:4031-4033`) but no frontend parser reads it; only a sub-80 alert exists (`poultry.ts:977-985`). |
| Grade counts and price per grade | no | no | no | One settled grade per collection (`species-husbandry.ts:92-113`); the market lot table shows that single grade (`market-depth.tsx:167-180`), never counts. |
| Price per dozen and premium lines | partial | partial | partial | Eggs anchor at 320¢/dozen (`livestock.json:6-12`); the sale estimate has base, grade, standing, moisture and dockage only (`sale-estimate.ts:36-144`). |
| Housing guide checklist and payoff | no | partial | no | `get_herd_guide` is a registered tool (`housing.ts:1080-1086`) over the published matrix (`housing.ts:188-301`); no card consumes it in the game UI. |
| Range premium applied to eggs | partial | partial | no | `eggHousingPremiumMultiplier` settles into the egg price (`registry-livestock-sales.ts:313-327`, `:1226-1245`) and is echoed as `eggHousingPremium` (`:1553-1560`), but not on the lot or quote. |
| Housing and range controls with effect | partial | partial | no | Housing actions come through the catalog; the herd page prints `Housing: {herd.housing}` (`animals-desk.tsx:3081`) with no quality or cost effect beside it. |
| Cull with replacement economics | partial | partial | no | The Sell tab has a Cull quote block (`animals-desk.tsx:2116-2129`); no replacement cost or payback is computed. |
| Cold-chain and stored-age handling | partial | partial | no | Warm ≥7 d steps to B, ≥14 d to C, cold ≥21 d to B (`species-husbandry.ts:1027-1071`); the notice prints `sell_product product=eggs` (`:1067`). |
| Buyer comparison for eggs | partial | partial | no | The buyer board compares counterparties by net for a chosen lot (`market-depth.tsx:523-660`); there are no egg standards, channels or breaker. |
| Sale receipt with premium lines | partial | partial | partial | The dialog has a real Details → Review → Receipt stage (`action-dialog.tsx:115`, `:1043-1109`), but the receipt flattens details and caps them (`manager.ts:337-351`). |
| Empty state | no | no | no | The tab says "only a layer or broiler flock publishes an egg-lay and flock readout" (`animals-desk.tsx:1021-1025`), which is engine-speak. |
| History (Records → Eggs) | partial | partial | no | The herd page lists linked records (`animals-desk.tsx:2131-2135`); there is no egg production, grade or price history. |

## Gaps

- **Shell quality is invisible.** The batch value reaches the API (`observe-views.ts:4031-4033`) but no screen parses it; the player never sees the 96% baseline, the molt drop to 60+ (`poultry.ts:624`) or the recovery (`poultry.ts:860`). The only trace is a medium alert below 80 (`poultry.ts:977-985`).
- **The grade is decided at collection and shown only in the generic lot table.** `eggChoreGrade` turns shell <80 into B and otherwise uses the range label (`species-husbandry.ts:92-113`), yet the Egg panel has no grade, and the market table lists it under a "Crop" column (`market-depth.tsx:290-309`).
- **The premium settles but the deal never shows it.** `SaleableLotView` carries no egg/shell/housing field (`protocol.ts:1164-1196`), so the guided sale ladder cannot print it (`sale-estimate.ts:36-144`).
- **The receipt drops or mislabels the multipliers.** `eggHousingPremium` renders as `Egg housing premium 1.12` with no × or money (`settlement-preview.ts:120-127`); `eggShellQualityMultiplier` is filtered out because "multiplier" is not a settlement key (`:63-71`). The raw rows are capped at 20 top-level keys in insertion order (`manager.ts:337-351`), and in the egg sale `certificationPremiumPct`, `welfareScore` and `welfareMultiplier` sit late enough (`registry-livestock-sales.ts:1520-1628`) that residue, ignored-argument and standing fields can push them past the cap.
- **One bad egg lot discounts every egg lot.** The shell multiplier takes the worst stored lot grade and the lowest contamination floor across all egg lots (`registry-livestock-sales.ts:288-306`), so a grade-C lot elsewhere in storage silently lowers the sale of a grade-A lot, and the lot row never says which lot set the price.
- **No grade counts, crack meter or dirty-egg count.** Floor-egg broken and contamination shares are persisted (`species-husbandry.ts:845-905`) but surface only as a notice.
- **No Egg room groups the lots.** Eggs appear in the generic saleable-lot table and the guided sale picker (`market-depth.tsx:244-374`; `grain-sale-wizard.tsx:176-241`).
- **No per-grade buyer table and no breaker.** The carton/breaker/direct split is not modelled in the UI or the catalog; the only price is one 320¢/dozen anchor (`livestock.json:6-12`).
- **The housing guide is absent from the game even though the tool exists.** `get_herd_guide` returns the matrix (`housing.ts:244-255`, `:1080-1086`), and `inspect_livestock` carries only `gradeLabel` and `welfareHousingPoints` (`foundation.ts:397-399`, `:502-503`), not the egg premium.
- **No cull-and-replace economics**, only a cull quote (`animals-desk.tsx:2124-2128`).
- **The cold-chain notice names a raw tool** (`sell_product product=eggs`) instead of a next action (`species-husbandry.ts:1067`).
- **The herd card prints a raw tool string.** "Collect with: perform_species_chore action=collect_eggs" is engine syntax on a player surface (`animals-desk.tsx:988-990`).
- **The egg count has no unit and does not match the sale unit.** "Eggs ready" is `herd.productUnits` in egg units (`observe-alerts.ts:4246`) while the lot sells per dozen (`livestock.json:6-12`); nothing converts or labels the two.
- **The sale wizard says "elevator ticket" for eggs.** The estimate footer promises an elevator ticket that does not exist for a dozen-denominated livestock product (`grain-sale-wizard.tsx:160-163`).

## Proposed UX

- **Egg room card** (Holdings / Animals desk): a tray summary with grade counts (A, free-range A, B, C), cracked, dirty and "held warm" counts, total dozens, age of oldest lot, and value at today's quote per buyer; one primary `Collect eggs` verb and a secondary `Grade and pack`.
- **Housing guide card** on the hen-house page: a five-item checklist (space per hen, nest boxes, range access, feed, enrichment) with met/unmet words and the premium each unlocks, plus an `applied / not applied` badge that reads the same engine value as the receipt.
- **Hen-house card**: flock size, age band, health, housing tier, range hours today, shell-quality trend, and a cull suggestion with replacement cost and payback in weeks.
- **Egg room sale dialog**: whole-dozen steppers bounded by the lot ("you have 42 dozen"), a buyer picker showing each grade's price per dozen, a visible breaker route with its lower price, and a premium block with named lines; deliberately no price field.
- **Receipt stage inside the dialog**: gross by grade, each premium or discount line as money with the base price beside it, net, cash posted, and `Sell another buyer`; the seal stamps rather than only appearing (`action-dialog.tsx:1065-1074`).
- **Cold-chain banner** on the lot: stored N days at M °C, grade stepped A → B, with `Sell now`, `Cool` or `Discard` and the loss shown.
- Primary flow: morning Eggs tab → collect → read grade counts → pick a buyer or the breaker → preview → receipt → adjust housing or cull.

## Data and server needs

- Project `shellQualityPct` from `poultryBatchViews` (`observe-views.ts:3998-4036`) into the herd/Egg room readout with a trend, not only the sub-80 alert.
- Project grade counts, cracked/dirty/contaminated units from the collection and floor-egg state (`species-husbandry.ts:845-905`) so the tray is real.
- Add egg shell/housing premium fields and the settled grade to `SaleableLotView` (`protocol.ts:1164-1196`) so preview and settlement share one value.
- Project `HOUSING_GUIDE_MATRIX` rows (`housing.ts:188-301`) into a typed housing-guide card instead of leaving them in a tool payload.
- Replace the `credentials` blob with a typed egg/honey/certification projection (`protocol.ts:1519`).
- Persist egg settlement receipts beyond the elevator-only board (`protocol.ts:1457-1474`).
- Group egg lots into one Egg room view in the Holdings projection.
- Add breaker/carton/direct channel data with capacity and per-grade standards.

## Accessibility

- Grades and defects are text labels with counts; colour is secondary.
- Prices always show per dozen and the line total, with tabular figures.
- The tray needs a list view for narrow screens and screen readers; today the market table is the only list (`market-depth.tsx:288-364`).
- Keyboard path: Eggs tab → Collect → Grade → Sell → Review → receipt, with Escape returning focus to the egg room.
- Housing checklist items are plain met/unmet sentences, not a colour-coded table.
- Reduced motion disables collection and count-up animations and leaves the final counts; `prefers-reduced-motion` is already honoured in `global.css:216-224`.
- **Target size fails the prompt's own standard today:** the shared button system tops out at `h-9` (36 px) and the sale controls use `xs`/`sm` (24/28 px) (`button.tsx:23-30`); the quantity input is `px-2 py-1 text-xs` (`grain-sale-wizard.tsx:219-228`), not 44 px.
- At 360 px the tray and price card must not overflow, and the sale dialog must be axe-clean.

## Player mental model and learnability

- **Prerequisites:** the student owns a layer flock and has collected eggs once.
- **Likely misconception:** all eggs sell at one price, and the housing premium is automatic. The egg room must show grade counts and the guide card must show met/unmet items with the premium each unlocks.
- **First success:** collect a batch, see its grade counts, sell by grade to one buyer and read the lines on the receipt.
- **Teaching order:** collect → grade → sell → read the guide → improve housing or range → cull.
- **Safe practice:** value per buyer is shown before the sale, and a housing investment previews cost and payback before it is confirmed.

## Usability risks

- **Cracked eggs going into a carton sale** - prevention: the crack meter and breaker route sit at grading; recovery: set cracked eggs aside for the breaker, which pays less but not zero.
- **Claiming a guide premium that is not applied** - prevention: the premium shows applied or not applied from the same engine value on card and receipt; recovery: the guide card names the missing item.
- **Trusting a bare multiplier as dollars** - prevention: every multiplier shows ×, the base price and the resulting money; recovery: the receipt reconciles to net. Today `Egg housing premium 1.12` has none of that (`settlement-preview.ts:120-127`).
- **A grade with no buyer read as $0.00** - prevention: the row says "no buyer today" and points at the breaker; recovery: hold, breaker or another buyer, each with its price.
- **Investing in housing with no payback** - prevention: the manage dialog shows expected premium and payback weeks; recovery: the investment is cancellable before confirmation.
- **A disabled Sell with no visible reason** - prevention: when eggs are reserved, too old or under withdrawal, the button names the reason; recovery: the dialog offers the breaker or the discard path with its loss. Today an unavailable channel only prints "No sale channel is available right now" (`grain-sale-wizard.tsx:253-256`).
- **A stale egg lot sold as grade A** - prevention: the lot carries age and storage temperature; recovery: the cold-chain banner names the downgrade and cause.

## Emotional experience and pacing

- **Before:** the morning collection - a small ritual with the flock.
- **During:** sorting and grading should feel tidy and satisfying, not like a form.
- **After:** pride in a clean tray and a fair check.
- **Peak and ending:** the first premium line on a statement is the peak; the hen-house card at a better housing tier is the ending. Remove the feeling that shell quality is luck.

## Juice and feedback moments

- **Collection** (level 2): eggs fill the tray and grade counts tick up with cracks flagged; reduced motion: counts only; sound: today only four synthesized cues exist (`sfx.ts:4`, `:43-49`), so a soft cluck is a new cue, opt-in.
- **Statement** (level 2): grade and premium lines reveal to the net; reduced motion: full statement; sound: none.
- **Guide item met** (level 1): the checklist item flips with the premium it unlocks; reduced motion: same; sound: none.
- **Shell quality drop** (level 1): the trend line bends and a cause chip appears beside the flock card; reduced motion: number and cause text; sound: none.

## Open questions

- Do students invest in range and housing early, or only after a quality dip?
- Is the breaker understood as a real route rather than a loss?
- Which buyer mix teaches the premium best: one premium buyer or three standards?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The egg room shows grade counts, defects and value before selling.
- [ ] Every premium or discount is a named line on the statement, in money, with the base price beside it.
- [ ] Guide compliance shows what is met, what is missing and what it pays.
- [ ] A range or housing premium is claimed only if the settlement applied it, and the same value appears on the card and the receipt.
- [ ] A quality drop names a likely cause and a next action.
- [ ] A grade with no buyer reads "no buyer today", never $0.00.
- [ ] The same seed produces the same production, grades and prices.
- [ ] The sale dialog shows grade counts, premium lines and net per buyer before Review and ends in a receipt.
- [ ] At 360 px the tray and price card do not overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names that the hen-house premium equals the statement premium line.

## Core dependencies (out of scope)

- Whether the shell-quality factor and grade multiplier feed the paid egg price or only the lay rate (`poultry.ts:653-654`; `registry-livestock-sales.ts:651-652`).
- Poultry production, health and housing models that set shell quality (`poultry.ts`; `housing.ts`).
- Egg buyer standards, channel capacity and price data; no breaker channel exists.
- Egg size and dirt modelling, which do not exist in the herd state today.
