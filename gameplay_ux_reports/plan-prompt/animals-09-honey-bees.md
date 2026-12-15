# Honey-bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-09-honey-bees.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk is a real five-tab workspace with per-hive need chips, bloom windows, forage gauges, pollination overlap and siting facts, and the map and shop already treat bees as an apiary rather than livestock; but the varroa clock, the winter 15 kg line, treatment withdrawal, harvest grading, move stress and contract detail are missing or only published as raw engine fields.

## What the prompt asks for

- An apiary as a different kind of animal: established, seasonal, with bloom windows and winter stores.
- The varroa clock as the central tension: treat on time, respect the withdrawal, or lose colonies.
- Pollination as a visible service: healthy hives raise nearby crop yield, and spraying your own bloom or mowing flower strips breaks it.
- Hive moves as stressful choices, with a planned night move cheaper than a daylight move.
- A harvest to celebrate: graded honey with moisture and purity, and a winter-prep checklist.
- An Apiary card on the map with colony count and hive health; an Apiary detail screen; a bloom and weather strip; pollination-contract cards; a winter countdown.
- `manage_bees` for establish, feed, treat, split, requeen, move and harvest; `buy_livestock` for bees redirects to the apiary.
- AI establish, treat, split and harvest calls with colony outcomes.
- The loop: notice colonies, mite load, queen, stores, winter risk, bloom -> choose an action -> confirm hive cost, withdrawal, move stress, grade and fee -> see the hive update and harvest card -> prepare for winter.
- Hive count 1-30; a treatment picker naming each product with its withdrawal beside it; a day/night move showing the stress difference; pickers for hive, field and contract.
- A header with colonies of 30, health, mite load, queenless count, stores, winter risk and bloom; a hive grid, one card per hive, with population, health, mite gauge, queen chip, stores bar and last action.
- A yard/siting picker with bloom proximity, spray adjacency, water and drift, and a warning before placement.
- A health tab (mite chart with the day-190 peak marker, treatment calendar with the day-42 due date and withdrawal window, queen-failure events, requeen countdown) and a feed tab (syrup versus the 15 kg winter line, winter-risk badge).
- A harvest tab with lot cards: moisture %, purity %, smoke taint, grade A/B/C and multiplier.
- A contract card per crop with hives assigned, expected fee, yield effect and a breach warning.
- An empty state ("No hives yet. Bees are established at the apiary, not bought at the livestock shop") and warnings for rising mites before the peak, treatment due, withdrawal, queenless, low stores, frost, mown flower strips, spray on own bloom and a 31st colony.
- A crop card chip "pollination +X%" linked back to the apiary.
- A harvest dialog with kg and grade as an estimate, the multiplier and any withdrawal block; an establish dialog with cash before -> after.
- A harvest receipt lot card with kg, moisture, purity, grade and multiplier, plus "Sell lot" and "Harvest another".
- A dead colony that stays in the grid with a cause and a replace action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary desk with hive summary and per-hive facts | yes | partial | no | `ApiaryDesk` (`apiary-desk.tsx:829-953`); summary (`apiary-plan.ts:414-442`); hive facts (`apiary-desk.tsx:95-195`) |
| Apiary card on the map | yes | no | no | `ApiaryCard` (`farm-board.tsx:360-405`); summary wiring (`GameScreen.tsx:299,968-980`) |
| Hive grid with mite gauge, queen chip, stores bar, last action | partial | no | no | hive cards show health/pop/honey/forage/queen text (`apiary-desk.tsx:197-267`); mites are a raw string (`apiary-desk.tsx:110-116`) |
| Varroa clock, day-190 peak, treatment due date | no | no | no | `VARROA_BROOD_PEAK_DAY = 190` exists (`apiary-quality.ts:54`) but `predictedThresholdDay` is hard-coded `null` (`observe-views.ts:4488`); no treatment calendar |
| Treatment withdrawal blocks honey sale | partial | partial | no | `withdrawalActive` and hold fields (`apiary-plan.ts:38-78`); one need chip (`apiary-plan.ts:377-385`); `HONEY_WITHDRAWAL_ACTIVE` copy (`language.ts:32`) |
| Treatment picker naming product and withdrawal | no | partial | no | `manage_bees` form exposes only `action` and `colonyId` (`action-fields.ts:840-847`) |
| Winter stores versus 15 kg line | partial | no | no | only `winterFeedDeficitKg` and `winterRisk` text (`apiary-desk.tsx:128-137`; `apiary-plan.ts:365-371`); `DEFAULT_WINTER_FEED_TARGET_KG = 15` is engine-only (`bees.ts:93`) |
| Harvest graded lot card and receipt | partial | partial | no | harvest returns grade/moisture/purity/multiplier (`registry-apiary-harvest.ts:240-390`); the receipt is generic (`action-dialog.tsx:895-975`) |
| Pollination contracts with hives, fee, effect, breach | partial | partial | no | overlap rows (`apiary-desk.tsx:659-732`); contract list is id + label (`apiary-desk.tsx:710-729`); fee in the engine (`registry-apiary-contracts.ts:172-200,434-490`) |
| Crop card pollination chip linked back to apiary | partial | partial | no | crop badge (`crop-desk.tsx:316-327`); field pollination row (`crop-plan.ts:266-277`); no link to the apiary |
| Hive move with day/night stress comparison | no | partial | no | move plan supports `nightMove` and `healthLoss` (`registry-livestock-bees-actions.ts:1294-1382`); the form hides the fields under "More arguments" |
| Mow warning before nectar loss | no | no | no | the blackout is shown after the cut (`apiary-desk.tsx:448-476`); the 45-day window is engine truth (`apiary-quality.ts:841-864`) |
| Shop redirect for bees | yes | yes | no | the shop renders "Manage bees in the Apiary desk" instead of Buy (`shop-dialog.tsx:193-199`); `USE_APIARY_TOOL` (`language.ts:50`); herd redirect (`herd-plan.ts:1132-1138`) |
| Empty state "established, not bought" | partial | no | no | "No hives yet. Place a hive near bloom to start a forage record." (`apiary-desk.tsx:388-390`) |
| Guided objective and suggestion | partial | no | no | "Check the hives" (`tutorial.ts:139-144`); apiary-care card (`suggestions.ts:280-302`) |
| AI establish/treat/split/harvest decisions | no | no | partial | decision trace names tools only (`decision-trace-panel.tsx:70-90,135`) |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The central varroa clock is absent: the peak constant exists (`apiary-quality.ts:54`) and the season factor is shown nowhere except as a `×factor` string beside mite level (`apiary-desk.tsx:110-116`), while `predictedThresholdDay` is always null (`observe-views.ts:4488`). A student cannot see when mites will explode or when treatment is due.
- No treatment calendar and no withdrawal window: the hive card lists "Treatment withdrawal · N days left" as one chip (`apiary-plan.ts:377-385`), but there is no start/end date, no product, and no link to the harvest block.
- The treatment form does not name products: `manage_bees` exposes only `action` and `colonyId` (`action-fields.ts:840-847`), so the withdrawal length the prompt wants beside each product is invisible until after the call.
- The winter 15 kg line is missing: the engine target exists (`bees.ts:93`), but the desk shows only a deficit number and a risk chip (`apiary-desk.tsx:128-137`), with no stores bar and no checklist.
- Honey harvest is not a lot card: grade, moisture, purity, taint and multiplier are returned by the engine (`registry-apiary-harvest.ts:240-390`) but rendered as generic receipt rows (`action-dialog.tsx:895-975`), with no "Sell lot" or "Harvest another".
- Pollination contracts are a bare id/label list (`apiary-desk.tsx:710-729`) with no hives assigned, expected fee, yield effect or breach warning, and the crop pollination badge (`crop-desk.tsx:316-327`) links to nothing.
- The hive move is a hidden form: `nightMove`, `distanceKm` and the health loss are engine inputs (`registry-livestock-bees-actions.ts:1294-1382`), but the Siting tab only offers a filtered Place/Move button (`apiary-desk.tsx:806-814`) with no stress comparison.
- The mow warning is after the fact: the Bloom tab alerts once nectar is blacked out (`apiary-desk.tsx:448-476`), while the Equipment desk's `mow-forage` action (`equipment-desk.tsx:388,2541`) has no apiary caution.
- The colony cap of 30 is never shown ("Hives: N" only, `apiary-desk.tsx:865`), and the summary reports honey as 0 with no hives because `apiarySummary` always sums (`apiary-plan.ts:415-418`) - both are missing-read-as-zero failures.
- The empty state teaches placement, not establishment, and does not say bees are not bought at the livestock shop (`apiary-desk.tsx:388-390`), even though the shop redirect exists (`shop-dialog.tsx:193-199`).
- Hive actions sit only in the one selected detail card (`apiary-desk.tsx:314-362,430-432`); the grid has no quick action, and a dead colony has no cause or replace flow.
- There is no apiary surface in the AI cockpit beyond the generic decision trace, so AI treat/split/harvest timing and colony losses cannot be reviewed.

## Proposed UX

- **Apiary header**: "12 of 30 colonies · 1 queenless · mite 3.2 (rising) · winter risk high · bloom in 6 days", with a single primary action chosen by need rank.
- **Hive grid**: one card per hive with a small health ring, a mite gauge with a band, a queen chip, a stores bar against the 15 kg line and "last action day 4". Clicking opens the detail; a long-press or kebab opens Feed / Treat / Requeen / Split / Move without leaving the grid.
- **Varroa panel**: a season curve with the day-190 peak marker, the current mite point, the treatment window shaded, and a plain line: "Treat before day 190 or expect colony loss. Treating starts a 10-day honey withdrawal."
- **Treatment picker**: each product row shows its withdrawal length and whether it blocks the next harvest; a confirm shows "Withdrawal to day 214 - honey sale blocked until then".
- **Winter-prep card**: a stores bar against 15 kg, a deficit number, a checklist (feed to target, queenright, mite under band, entrance reduced) and a "Frost in N days" chip.
- **Harvest dialog**: kg and grade band as an estimate, the multiplier, moisture and purity ranges, a withdrawal block if active, and a receipt lot card with "Sell lot", "Harvest another" and "View inbox".
- **Contract card**: crop, hives assigned, expected fee, overlap days, settlement risk and "Spraying this bloom breaches the contract" with a link to the spray action.
- **Move dialog**: destination picker with bloom proximity, spray adjacency, water and drift; a day/night toggle with "Night move: -2 health; daylight: -9 health" beside each option.
- **Empty state**: "No hives yet. Bees are established at the apiary, not bought at the livestock shop" with "Establish a hive" and "Why not the shop?".

## Data and server needs

- Publish `VARROA_BROOD_PEAK_DAY` (190) and a projected threshold day per hive instead of `predictedThresholdDay: null` (`observe-views.ts:4488`), plus the treatment product list with withdrawal lengths for `treat`.
- Publish `DEFAULT_WINTER_FEED_TARGET_KG` (15) or a hive `winterFeedTargetKg` beside `syrupReserveKg`, so the desk can draw the line without hard-coding engine truth.
- Publish the honey-lot grade, moisture, purity, taint and multiplier as structured hive or harvest fields, not only in the tool response.
- Publish contract rows with colony ids, fee per hive, expected total, bloom overlap, settlement risk and breach state; the engine has them (`registry-apiary-contracts.ts:172-200,434-490`).
- Publish the forage-cut blackout window to the mow action's caution, not only to the bloom tab (`apiary-quality.ts:841-864`).
- Publish the colony cap and current count so the header can say "N of 30".
- Add `fieldId`, `nightMove` and the expected health loss to the move form's labelled inputs rather than "More arguments".

## Accessibility

- Keyboard path: map -> Apiary card -> hive card -> action; the hive card is already a button with `aria-pressed` (`apiary-desk.tsx:209-215`), but the detail must return focus to it when closed.
- Mite, queen and winter states must use icon plus text, and kg, %, prices and countdowns need tabular figures and units; the current chips do this (`apiary-desk.tsx:84-92,219-235`) but the raw mite string carries no band name and "Honey: 0 kg" has no basis label.
- A mite chart needs a text summary and a data table; no chart exists yet.
- Reduced motion: no bee-flight animation; the gate and gauge update instantly.
- At 360 px the hive grid must collapse to one card per row; it uses `md:grid-cols-2 xl:grid-cols-3` (`apiary-desk.tsx:416`), so it already stacks, but the five-tab strip (`apiary-desk.tsx:903-926`) needs to wrap without horizontal overflow.
- Axe: the mite gauge's name must include the load and band, not just a colour; the tablist needs `tabIndex` management like the herd tabs (`animals-desk.tsx:1853-1871`) rather than relying only on click.

## Player mental model and learnability

- **Prerequisites:** bees pollinate crops and make honey, and a hive is a living colony.
- **Likely misconception:** bees are bought like cattle at the livestock shop; the shop must redirect to the apiary, and the empty state must say bees are established, not bought.
- **First success:** establish one hive, treat mites before the day-190 peak and harvest a graded honey lot.
- **Teaching order:** establishing and feeding -> the varroa clock and withdrawal -> queen failures and requeening -> hive moves -> harvest grading -> winter prep.
- **Safe practice:** the "Establish -> Treat before the peak -> Harvest" guided chain with the mite chart visible before the first treatment.

## Usability risks

- **Missing the mite treatment window** - prevention: the treatment calendar shows the peak marker and the window; recovery: a rising-mite warning names the treatment and the withdrawal it starts.
- **Selling honey under withdrawal** - prevention: the harvest lot carries a withdrawal chip and the sale is blocked; recovery: "View withdrawal" shows the end date.
- **Mowing a flower strip inside regrowth** - prevention: a warning before the mow action; recovery: the forage review explains the nectar loss and the starvation.
- **Moving hives in daylight** - prevention: the move dialog shows both stress levels; recovery: the health cost is stated on the colony card after the move.
- **Stores shown as 0 when a hive was never inspected** - prevention: "not inspected" instead of 0; recovery: an inspect action fills it, labelled as today's reading.
- **A dead colony that silently vanishes** - prevention: the card stays with a cause and a replace action until dismissed; recovery: "Replace" reuses the last hive setup.

## Emotional experience and pacing

- **Before:** wonder at a quiet, humming yard.
- **During:** husbandry watchfulness - mites, queens, stores, bloom - like a slow gardening rhythm.
- **After:** harvest pride with a graded lot, and winter worry handled by the stores line.
- **Peak and ending:** the honey harvest card is the peak; the winter-prep checklist before frost is the ending. Remove helplessness - every loss should trace to a missed step.

## Juice and feedback moments

- **Honey harvest** (level 3): jars fill and the kg counts to the graded total with the multiplier; reduced motion: final lot card; sound: soft pour, opt-in.
- **Mite treatment** (level 1): the mite gauge eases down while the withdrawal chip starts; reduced motion: instant gauge change; sound: none.
- **Queenless colony** (level 1): the queen chip turns to a warning with the requeen countdown; reduced motion: same; sound: none.
- **Pollination chip** (level 2): the crop card gains "pollination +X%" linked back to the apiary; reduced motion: instant chip; sound: none.

## Open questions

- Do students grasp varroa as a clock, or does it read as one more bar to fill?
- Is the pollination contract effect visible enough to teach the service, or only the honey payday?

## Acceptance criteria

- [ ] A student can establish, treat, harvest and contract without reading JSON or a tool name.
- [ ] Establishing a hive and harvesting honey show a preview and confirmation.
- [ ] Harvests and pollination fees appear in the journal/inbox and are inspectable.
- [ ] Buying bees through the livestock shop is impossible; the shop shows a plain apiary redirect and no raw tool name appears.
- [ ] The mite treatment due date and withdrawal window are visible and enforced.
- [ ] Winter stores versus the 15 kg target are always visible in autumn.
- [ ] A queenless colony shows the population decline and the requeen action.
- [ ] Hive moves show daylight versus planned-night stress before committing.
- [ ] Honey grade and multiplier are shown at sale, with the moisture/purity reason.
- [ ] Pollination contracts show the crop yield effect and the spray breach risk.
- [ ] Mowing a flower strip inside the regrowth window is warned about before it happens.
- [ ] Every number (hive count, kg, %, days) is bounded, unit-labelled and defaulted; grade and multiplier are estimates until the lot is graded.
- [ ] The establish, treat and harvest dialogs show current state (colonies, mite load, stores) and the deal (cash before -> after, withdrawal) before commitment.
- [ ] Harvest and pollination fee results end on an in-dialog receipt and post to the journal/inbox.
- [ ] A test would fail if the mite treatment due date or the honey-sale withdrawal block disappeared.

## Core dependencies (out of scope)

- Mite growth, queen failure, winter loss, honey grade thresholds and pollination multipliers are engine calibration.
- Honey and pollination prices and contract terms are catalog/engine truth.
- Bloom calendars, weather and drift exposure come from environmental systems.
- Crop yield effects are engine seam rules; the UI shows the resulting change.
