# Honey-bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-09-honey-bees.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - every bee verb exists as a specialist tool and the engine already projects mites, winter risk, bloom windows, drift geometry and contracts, but the dashboard has no Apiary card, hive grid, mite clock, stores line or pollination chip, and the shop silently omits bees instead of redirecting.

## What the prompt asks for

- An Apiary card and detail screen: colonies (of 30), average health, mite load, queenless count, stores, winter risk and bloom status.
- Bees established at the apiary, not bought: a `buy_livestock` attempt for bees shows an apiary redirect.
- A hive grid, one card per hive, with population, health, mite gauge, queen chip, stores and last action.
- A yard/siting picker with bloom proximity, spray-zone adjacency, water access and drift exposure, and a warning before placement.
- Feed syrup toward a 15 kg winter line with a winter-risk badge.
- The varroa clock: mite chart with the day-190 peak marker, treatment calendar with the day-42 due date and a withdrawal window that blocks honey sale.
- Requeen (25-day recovery), split when ready, move day vs night, and harvest graded honey (moisture, purity, smoke taint, grade, multiplier).
- Pollination contracts: hives assigned, expected fee, crop yield effect, and a breach warning for spraying the bloom or mowing strips.
- Warnings for rising mites, treatment due, withdrawal, queenless, low stores, frost, mowed flower strip, spray on bloom and the 31st colony.
- Harvest cards, pollination fee lines, colony-loss notices, and dead colonies leaving the grid with a cause and a replace action.
- A tutorial chain, splits/requeening/contracts after the first harvest, chores as work orders, and an AI cockpit view of treat/split/harvest decisions.
- Keyboard path, icon + text states, tabular units, a mite chart text/table alternative and reduced motion.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Establish a hive at the apiary (max 30) | partial | partial | partial | `manage_bees` is a specialist tool (`apiary.ts:46-53`); apiary records appear only as generic records in the Animals tab (`office-dialog.tsx:76-77`) |
| Buy-bees redirect from the livestock shop | no | no | no | The `buy_livestock` schema filters bees out (`livestock.ts:115`); the engine would answer `USE_APIARY_TOOL` (`registry-livestock-sales.ts:1870-1880`); the copy exists (`language.ts:29`) but no UI path shows it; the shop's Animals tab is one generic button (`shop-dialog.tsx:114-123`) |
| Apiary card and hive grid | no | no | no | No apiary component; the only apiary render is a scalar strip in the Neighbours desk (`neighbours-desk.tsx:285-291`) |
| Apiary header: colonies, mite, queenless, stores, risk, bloom | partial | no | no | The projection carries health, population, honey, mite level, queen status, withdrawal, bloom, winter risk and forage (`observe-views.ts:3722-3800`); only price/supply/hive/forage/honey scalars are shown (`neighbours-desk.tsx:285-291`) |
| Mite chart with peak marker and treatment calendar | no | partial | no | `get_bee_treatment_guard` reports mite load, withdrawal and whether a forced treatment condemns supers (`bees.ts:23-80`); the projection has `miteDynamics` but `predictedThresholdDay: null` (`observe-views.ts:3826-3829`); no chart |
| Feed syrup and winter stores vs the 15 kg line | partial | partial | partial | `manage_bees` feed action; winter risk is derived (`observe-views.ts:3794`, `bees.ts:336-365`); no stores bar or winter line |
| Requeen / split / move day vs night | partial | partial | partial | `manage_bees` actions; `splitReady` and `splitBlockers` are projected (`observe-views.ts:3792-3793`) but no hive card shows them; no stress comparison |
| Harvest graded honey lots | partial | partial | partial | `manage_bees` harvest plus contract tools (`registry-apiary-harvest.ts`); honey lots show as generic inventory rows (`holdings-card.tsx:119-138`); no grade reason |
| Pollination contracts and breach risk | partial | partial | partial | Contracts appear in the Neighbours desk (`neighbours-desk.tsx:289-291`, `:644-670`); `bloomOverlapDays`, `deliveryBasis` and `settlementRisk` are projected per colony (`observe-views.ts:3840-3850`); no crop-side yield chip |
| Warnings and dead-colony grid state | partial | partial | no | Storage taint/hold and bloom-spray alerts exist (`observe-alerts.ts:1466-1486`, `:2512-2552`); the Alerts tab is plain text (`journal-panel.tsx:346-362`); dead colonies have no grid state |
| Beekeeping chores as work orders | partial | partial | no | `speciesChoreView` is projected (`species-husbandry.ts:771-792`) and unread in `_astro`; `workforce-panel.tsx` has no apiary coverage |
| AI treat/split/harvest decisions | no | no | no | The AI screen lists runs and links to transcripts (`AIScreen.tsx:969-1007`); no apiary decision view |

## Gaps

- The apiary is projected (`desks.apiary`, `protocol.ts:936`; `observe-views.ts:3722-3850`) but rendered only as a filtered scalar strip and a contract list inside the Neighbours desk (`neighbours-desk.tsx:285-291`) - the hives, mites, queens, stores and winter risk never reach a player.
- The shop's Animals tab never mentions bees (`shop-dialog.tsx:114-123`), and the redirect copy (`language.ts:29`) is dead because the schema excludes bees (`livestock.ts:115`).
- `action-catalog.ts` has no apiary verbs at all; `manage_bees` and `get_bee_treatment_guard` are tool-index entries only.
- `miteDynamics.predictedThresholdDay` is published as `null` (`observe-views.ts:3813-3822`), so the promised day-190 peak marker has no data behind it yet.
- No hive grid, no dead-colony card with a cause and a replace action, no stores bar, no winter-prep checklist.
- No pollination chip on a crop card and no spray-on-own-bloom warning in the apiary flow (the only hive-aware spray warning lives in the pest triage wizard, `pest-triage-wizard.tsx:194-199`).
- `suggestions.ts:97-341` has no mite-clock or winter-stores nudge; `tutorial.ts:70-107` has no apiary objective.
- No autonomy label on AI-chosen treatments, splits or harvests.

## Proposed UX

- **Apiary card (Animals desk, above the herd board):** "Apiary · 7 of 30 colonies", average health band, mite-load band with a bee glyph, queenless count, stores against the winter line, a winter-risk badge and a bloom icon with the active window. Empty state: "No hives yet. Bees are established at the apiary, not bought at the livestock shop."
- **Apiary screen header:** the same summary plus a bloom/weather strip (forage index, nectar window) and one primary action chosen by season (Establish, Treat, Feed, Harvest, Winter prep).
- **Hive grid:** one compact card per hive - population, health, mite gauge with the threshold band, queen chip (queenright / queenless + requeen countdown), stores bar against the winter line, split-ready chip with blockers, and the last action. Dead hives stay visible with a cause and a Replace action until dismissed.
- **Health tab:** a mite chart with the season curve and the treatment threshold marker, the treatment calendar with the due date and the withdrawal end (text + table), and a "forced treatment condemns the supers" warning from `get_bee_treatment_guard`.
- **Feed tab:** stores bar against the 15 kg line, a winter-risk badge with the contributing reasons (feed short, mites, survivors) and a feed-ETA sentence.
- **Yard tab:** a placement picker that shows drift exposure (nearest sensitive neighbour distance and exposure factor), bloom proximity and water stress before placement; the move dialog shows daylight versus planned-night stress side by side.
- **Harvest tab:** honey lot cards with kg, moisture %, purity %, smoke-taint flag, grade and multiplier; a withdrawal chip blocks the Sell button with days remaining and a "View withdrawal" link.
- **Contracts tab:** one card per crop with hives assigned, expected fee, yield-effect chip, bloom overlap and settlement risk; a breach warning when a spray or mow would break it.
- **Shop redirect:** the Animals tab gains a quiet row "Bees live at the apiary -> Open apiary", so the omission is explained rather than silent.
- **Primary flow:** establish -> site -> feed -> treat on the mite clock -> split/requeen -> harvest -> contract -> winter prep.

## Data and server needs

- Render `desks.apiary` (`protocol.ts:936`) through a typed view: colonies, mite dynamics, winter risk, bloom calendar, water stress, drift geometry, storage quality and contracts (`observe-views.ts:3722-3850`).
- Project the hive-level split readiness and blockers, and a treatment threshold day so the chart has a real marker (`observe-views.ts:3784-3785`, `:3813-3822`).
- Link apiary contracts to crop ids so the crop card can show "pollination +X%" and the breach warning.
- Add honey lot grade, multiplier, moisture, purity and hold to the inventory lot view or a dedicated market view.
- Emit harvest results, colony losses and pollination fees as `InboxEntryView` entries with cause and numbers.
- Surface `speciesChoreView` (`species-husbandry.ts:771-792`) for beekeeping work orders.
- Make the bees redirect reachable: either a client-side shop row or a typed `USE_APIARY_TOOL` result in the standard error envelope.

## Accessibility

- Keyboard path: Animals desk -> Apiary card -> hive card -> action; establish and harvest dialogs trap focus.
- Mite, queen and winter states use icon + text, never colour alone.
- kg, %, prices and countdowns use tabular figures with units.
- The mite chart has a text summary and a data table.
- Reduced motion disables the bee-flight animation; sound is never required.

## Player mental model and learnability

- **Prerequisites:** the student knows bees pollinate crops and make honey, and that a hive is a living colony.
- **Likely misconception:** bees are bought like cattle at the livestock shop, and mite treatment is a free improvement. The shop must redirect to the apiary, and the treatment card must show the withdrawal it starts, not just the mite reduction.
- **First success:** establish one hive, treat mites before the peak, and harvest a graded honey lot.
- **Teaching order:** establishing and feeding -> the varroa clock and withdrawal -> queen failures and requeening -> hive moves -> harvest grading -> winter prep.
- **Safe practice:** the "Establish -> Treat before the peak -> Harvest" chain in practice mode, with the mite chart visible before the first treatment.

## Usability risks

- **Missing the mite treatment window** - prevention: the treatment calendar shows the due date, the threshold marker and the withdrawal it starts; recovery: a rising-mite warning names the treatment and its withdrawal.
- **Selling honey under withdrawal** - prevention: the lot carries a withdrawal chip and the sale is blocked with days remaining; recovery: "View withdrawal" shows the end date.
- **Mowing a flower strip inside regrowth** - prevention: a warning before the mow action; recovery: the forage review explains the nectar loss and the colony starvation.
- **Moving hives in daylight** - prevention: the move dialog shows both stress levels side by side; recovery: the health cost is stated on the colony card after the move.
- **Reading the harvest grade as the sale price** - prevention: grade, moisture and multiplier are lot attributes and the price is a separate estimate until settlement; recovery: the lot card shows the settled price with units (kg, %, ¢/lb).

## Emotional experience and pacing

- **Before:** wonder at a quiet, humming yard.
- **During:** husbandry watchfulness - mites, queens, stores, bloom - a slow gardening rhythm.
- **After:** harvest pride with a graded lot, and winter worry handled by the stores line.
- **Peak and ending:** the honey harvest card is the peak; the winter-prep checklist before frost is the ending. Remove helplessness - every loss should trace to a missed step.

## Juice and feedback moments

- **Honey harvest** (level 3, milestone): jars fill and the kg counts to the graded total with the multiplier; reduced motion: final lot card; sound: soft pour, opt-in.
- **Mite treatment** (level 1, decision): the mite gauge eases down while the withdrawal chip starts; reduced motion: instant gauge change; sound: none.
- **Queenless colony** (level 1): the queen chip turns to a warning with the requeen countdown; reduced motion: same; sound: none.
- **Pollination chip** (level 2): the crop card gains "pollination +X%" linked back to the apiary; reduced motion: instant chip; sound: none.

## Open questions

- Do students grasp varroa as a clock, or does it read as one more bar to fill?
- Is the pollination contract effect visible enough to teach the service, or only the honey payday?
- How harsh should a first winter loss be before it stops teaching?
- Is the 15 kg winter line a target or a hard survival threshold, and does the UI say which?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Buying bees through the livestock shop is impossible and shows the apiary redirect.
- [ ] The mite treatment due date and withdrawal window are visible and enforced.
- [ ] Winter stores versus the 15 kg target are visible in autumn.
- [ ] A queenless colony shows population decline and the requeen action.
- [ ] Hive moves show daylight versus planned-night stress before committing.
- [ ] Honey grade and multiplier are shown with the moisture/purity reason.
- [ ] Pollination contracts show the crop yield effect and the spray breach risk.

## Core dependencies (out of scope)

- Mite growth, queen failure, winter loss, honey grade thresholds and pollination multipliers are engine calibration.
- Honey and pollination prices and contract terms are catalog/engine truth.
- Bloom calendars, weather and drift exposure come from environmental systems.
- Crop yield effects are engine seam rules; the UI shows the resulting change.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - pond/wildlife/beneficial cards
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - The apiary is projected (`desks.apiary`, `protocol.ts:936`; `observe-views.ts:3722-3850`) but rendered only as a filtered scalar strip and a contract list inside the Neighbours desk (`neighbours-desk.tsx:285-291`) - the hives, mites, queens, stores and winter risk never reach a player. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - The shop's Animals tab never mentions bees (`shop-dialog.tsx:114-123`), and the redirect copy (`language.ts:29`) is dead because the schema excludes bees (`livestock.ts:115`). - _likely addressed - verify_ (wave: "shop species cards")
  - `action-catalog.ts` has no apiary verbs at all; `manage_bees` and `get_bee_treatment_guard` are tool-index entries only. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - `miteDynamics.predictedThresholdDay` is published as `null` (`observe-views.ts:3813-3822`), so the promised day-190 peak marker has no data behind it yet. - still open
  - No hive grid, no dead-colony card with a cause and a replace action, no stores bar, no winter-prep checklist. - still open
  - No pollination chip on a crop card and no spray-on-own-bloom warning in the apiary flow (the only hive-aware spray warning lives in the pest triage wizard, `pest-triage-wizard.tsx:194-199`). - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - `suggestions.ts:97-341` has no mite-clock or winter-stores nudge; `tutorial.ts:70-107` has no apiary objective. - _likely addressed - verify_ (wave: "pond/wildlife/beneficial cards")
  - No autonomy label on AI-chosen treatments, splits or harvests. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
