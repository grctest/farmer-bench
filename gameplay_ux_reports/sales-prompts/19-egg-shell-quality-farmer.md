# Egg shell quality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Eggs tab publishes eggs ready, laying head, lay multiplier and the collect tool, the collection mints a real graded egg lot from shell quality and housing, and the cold-chain pass downgrades stored lots with notices; but shell quality is never shown, there are no grade counts or crack/dirt detail, no price per dozen by grade, and the free-range housing premium exists only in an engine fixture, not on any statement.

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
| Morning collection readout | yes | yes | partial | The Eggs tab shows eggs ready, laying head, lay multiplier and the collect tool (`animals-desk.tsx:877-934`); collection is `perform_species_chore` (`action-catalog.ts:1027-1028`). |
| Shell grade, cracks, dirt, size | no | no | no | Shell quality is one persisted percent per batch (`poultry.ts:273-274`) and only raises an alert below 80 (`poultry.ts:977-981`); no count, size or dirt is read out. |
| Grade counts and price per grade | no | no | no | The collected lot carries one grade (`species-husbandry.ts:414-451`); no screen counts lots by grade or lists a per-grade price. |
| Price per dozen and premium lines | partial | partial | partial | Eggs have one catalog anchor of $3.20/dozen (`livestock.json:6-20`); the generic sale ladder shows grade discount and standing (`sale-estimate.ts:24-120`) but `A` and `free-range A` are both ×1 (`market-sale-paths.ts:745-753`). |
| Housing guide checklist and payoff | no | no | no | `HOUSING_GUIDE_MATRIX` publishes grade labels and a 1.12 egg premium (`housing.ts:193-291`), and `getHousingGuide()` (`housing.ts:293-299`) is consumed by no UI. |
| Range premium applied to eggs | no | no | no | The range premium is computed only inside the housing-pair fixture (`grazing.ts:148`, `:958`, `:1076`), not the egg sale. |
| Housing and range controls with effect | partial | partial | no | Housing actions come through the catalog; the herd page shows `Housing: {herd.housing}` (`animals-desk.tsx:2995`) with no quality or cost effect beside it. |
| Cull with replacement economics | partial | partial | no | A cull quote block exists on the Sell tab (`animals-desk.tsx:2008-2048`); no replacement or payback is computed. |
| Cold-chain and stored-age handling | partial | partial | no | Warm storage ≥7 d steps to B, ≥14 d to C; cold ≥21 d to B, each with a notice (`species-husbandry.ts:1019-1069`). |
| Buyer comparison for eggs | partial | partial | no | A generic buyer board lists counterparties, band and multiplier (`market-desk.tsx:990-1030`); no egg-specific standards or channel capacity. |
| Sale receipt with premium lines | partial | partial | partial | Generic outcome details print as a flat key/value list (`outcome-banner.tsx:596-607`); the persisted receipt board is elevator-only (`protocol.ts:1360`). |
| Empty state | no | no | no | The tab falls back to "only a layer or broiler flock publishes an egg-lay..." (`animals-desk.tsx:921-924`), not a teaching empty state. |
| History (Records → Eggs) | partial | partial | no | Herd history rows exist on the herd page; there is no egg-specific production or price history. |

## Gaps

- Shell quality is invisible. The only trace is a medium alert under 80 (`poultry.ts:977-981`), and the player never sees the 96% baseline, the molt drop to 60+ (`poultry.ts:624`) or the recovery (`poultry.ts:856`).
- The lot grade is decided at collection (`species-husbandry.ts:78-113`) but the Eggs tab never shows it; the player learns the grade only from a generic market row.
- `free-range A` and `A` pay the same multiplier (`market-sale-paths.ts:745-753`), so the "housing premium" the guide promises is not on any statement. The 1.12 multiplier is exercised only by `runHousingPairFixture` (`grazing.ts:958-1076`).
- There are no grade counts, no crack meter and no dirty-egg count; floor-egg broken and contamination shares are persisted (`species-husbandry.ts:845-894`) but surface only as notices.
- No Egg room card groups the lots; eggs appear in the generic Market lot list and Sell product dialog.
- No per-grade buyer table: carton, breaker and direct are not modelled as separate channels in the UI.
- The housing-guide checklist is absent even though the matrix is published (`housing.ts:193-291`).
- No cull-and-replace recommendation with the economics the prompt asks for.
- The cold-chain notice names the lot and says `sell_product product=eggs` (`species-husbandry.ts:1058`), but the lot row does not carry its age or storage temperature.

## Proposed UX

- **Egg room card** (Holdings / Farm desk): tray summary with grade counts (A, free-range A, B, C), cracked, dirty and "held warm" counts, total dozens, age of oldest lot, and value at today's quote per buyer; one primary `Collect eggs` verb and a secondary `Grade and pack`.
- **Housing guide card** on the hen-house page: a five-item checklist (space per hen, nest boxes, range access, feed, enrichment) with met/unmet words and the premium each item would unlock, plus an "applied / not applied" badge that reads the same engine value as the statement.
- **Hen-house card**: flock size, age band, health, housing tier, range hours today, shell-quality trend, and a cull suggestion with the replacement cost and payback in weeks.
- **Sale dialog** for eggs: dozens per grade steppers bounded by the lot ("you have 42 dozen"), a buyer picker showing each grade's price per dozen, a visible breaker route with its lower price, and a premium block with named lines; there is deliberately no price field.
- **Receipt stage inside the dialog**: gross by grade, each premium or discount line, net, cash posted, and `Sell another buyer`.
- **Cold-chain banner** on the lot: stored N days at M °C, grade stepped A → B, with `Sell now`, `Cool`, or `Discard` and the loss shown.
- Primary flow: morning Eggs tab → collect → read grade counts → pick a buyer (or breaker) → preview → receipt → adjust housing or cull.

## Data and server needs

- Project per-batch `shellQualityPct` and the bird-weighted flock grade into the herd observation; the state already holds it (`poultry.ts:273-274`) and the herd snapshot drops it.
- Project the housing row (`gradeLabel`, `eggPremiumMultiplier`, feed, predation, welfare points) from `HOUSING_GUIDE_MATRIX` so the guide card and statement cannot disagree (`housing.ts:193-299`).
- Either apply the housing premium at egg settlement or stop labelling `free-range A` as a premium grade; today only the grade multiplier exists (`market-sale-paths.ts:745-753`).
- Publish cracked, dirty and contaminated egg counts from the floor-egg state (`species-husbandry.ts:845-894`) and the food-safety gate (`food-safety.ts:514`, `:560`).
- Add an egg-specific buyer/channel projection with standards, capacity and price per grade; the generic counterparty row is not enough (`protocol.ts:1060-1100`).
- Extend `SaleableLotView` with the egg premium and its source, and the lot age/temperature, so the preview can print what settlement pays (`protocol.ts:1060`).
- Persist egg settlement receipts beyond the elevator board (`protocol.ts:1360-1410`).
- Group egg lots into one Egg room view in the Holdings projection.

## Accessibility

- Grades and defects are text labels with counts; colour is secondary.
- Every price shows per dozen and the line total, with a documented unit and tabular figures.
- The tray has a list view for narrow screens and screen readers; steppers are 44 px.
- Keyboard path: Eggs tab → Collect → Grade → Sell → Review → receipt, with Escape returning focus to the egg room.
- Housing checklist items are plain met/unmet sentences.
- Reduced motion disables collection and count-up animations and leaves the final counts.
- At 360 px the tray and price card must not overflow horizontally, and the sale dialog must be axe-clean.

## Player mental model and learnability

- **Prerequisites:** the student owns a layer flock and has collected eggs once.
- **Likely misconception:** all eggs sell at one price, and the housing premium is automatic. The egg room must show grade counts and the guide card must show met/unmet items with the premium each unlocks.
- **First success:** collect a batch, see its grade counts, sell by grade to one buyer and read the lines on the receipt.
- **Teaching order:** collect → grade → sell → read the guide → improve housing or range → cull.
- **Safe practice:** value per buyer is shown before the sale, and a housing investment previews cost and payback before it is confirmed.

## Usability risks

- **Cracked eggs going into a carton sale** - prevention: the crack meter and the breaker route sit at grading; recovery: set cracked eggs aside for the breaker, which pays less but not zero.
- **Claiming a guide premium that is not applied** - prevention: the premium shows applied or not applied from the same engine value on card and statement; recovery: the guide card names the missing item.
- **A grade with no buyer read as $0.00** - prevention: the row says "no buyer today" and points at the breaker; recovery: hold, breaker or another buyer, each with its price.
- **Investing in housing with no payback** - prevention: the manage dialog shows expected premium and payback weeks; recovery: the investment is cancellable before confirmation.
- **A stale egg lot sold as grade A** - prevention: the lot carries age and storage temperature; recovery: the cold-chain banner names the downgrade and the cause.

## Emotional experience and pacing

- **Before:** the morning collection - a small ritual with the flock.
- **During:** sorting and grading should feel tidy and satisfying, not like a form.
- **After:** pride in a clean tray and a fair check.
- **Peak and ending:** the first premium line on a statement is the peak; the hen-house card at a better housing tier is the ending. Remove the feeling that shell quality is luck.

## Juice and feedback moments

- **Collection** (level 2): eggs fill the tray and grade counts tick up with cracks flagged; reduced motion: counts only; sound: a soft cluck, opt-in.
- **Statement** (level 2): grade and premium lines reveal to the net; reduced motion: full statement; sound: none.
- **Guide item met** (level 1): the checklist item flips with the premium it unlocks; reduced motion: same; sound: none.
- **Shell quality drop** (level 1): the trend line bends and the likely cause chip appears beside the flock card; reduced motion: number and cause text; sound: none.

## Open questions

- Do students invest in range and housing early, or only after a quality dip?
- Is the breaker understood as a real route rather than a loss?
- Which buyer mix teaches the premium best: one premium buyer or three standards?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The egg room shows grade counts, defects and value before selling.
- [ ] Every premium or discount is a named line on the statement.
- [ ] Guide compliance shows what is met, what is missing and what it pays.
- [ ] A range or housing premium is claimed only if the settlement applied it.
- [ ] A quality drop names a likely cause and a next action.
- [ ] A grade with no buyer reads "no buyer today", never $0.00.
- [ ] The same seed produces the same production, grades and prices.
- [ ] The sale dialog shows grade counts, premium lines and net per buyer before Review and ends in a receipt.
- [ ] At 360 px the tray and price card do not overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names that the hen-house premium equals the statement premium line.

## Core dependencies (out of scope)

- Whether the shell-quality factor and grade multiplier feed the paid egg price or only the lay rate (`poultry.ts:653-654`; `market-sale-paths.ts:745-753`).
- Whether the housing and range premiums reach egg settlement at all (`grazing.ts:958-1076`).
- Poultry production, health and housing models that set shell quality (`poultry.ts`; `housing.ts`).
- Egg buyer standards, channel capacity and price data.
- Egg size and dirt modelling, which do not exist in the herd state today.
