# Honey-bee apiary - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-09-honey-bees.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The single strongest current surface is a genuine `ApiaryDesk` with hive cards, a needs ranking, a bloom calendar, a forage tab, a pollination overlap tab and a siting tab (`src/_astro/src/components/game/apiary-desk.tsx:830-954`, tabs at `:37-42`), fed by a pure `apiary-plan.ts` projection that already names varroa treatment windows, withdrawal countdowns, winter-feed deficits and queen state (`src/_astro/src/game/apiary-plan.ts:348-402`). That covers most of the *reading* half of the prompt. The *doing* half is still generic: every verb is the single `manage_bees` tool behind an `action` picker plus a free-text `colonyId` (`src/_astro/src/game/action-fields.ts:876-882`), so there is no first-hive establishment dialog, no per-treatment product picker with withdrawal length, no day/night move comparison, no honey-grade receipt, and no bee-specific shop redirect. The empty state even teaches the wrong mental model: "Place a hive near bloom to start a forage record" (`apiary-desk.tsx:385-392`), not "bees are established, not bought." The pollination tab explicitly says weather risk and contracts are largely unpublished (`apiary-desk.tsx:680-684`, `:714-726`), so the service lesson cannot land yet.

## What the prompt asks for

- An Apiary card on the farm map with colony count and hive health, and a dedicated Apiary detail screen.
- A varroa clock: treatment window, a due date, and a withdrawal that blocks honey sale.
- Pollination as a visible service: a crop card chip linked back to the apiary, plus pollination-contract cards with a fee and breach warning.
- Hive moves as a stressed choice: planned night move versus daylight, with the health difference stated.
- Honey harvest that ends in a graded lot receipt (kg, moisture, purity, grade, multiplier).
- A winter-prep checklist: stores against a 15 kg line and a winter-risk badge.
- Manual `manage_bees` verbs (establish, feed, treat, split, requeen, move, harvest) and a `buy_livestock` redirect for bees.
- Bounded controls: hive count 1-30, treatment picker with withdrawal beside each product, day/night two-option, entity pickers not ids.
- Warnings for mite rise, treatment due, withdrawal, queenless, low stores, frost, mowed flower strip, 31st colony.
- AI cockpit view of establish/treat/split/harvest timing and colony losses.
- Accessibility: keyboard path, icon+text states, tabular figures, chart text summary, 360 px single column, axe clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Apiary desk with colony/health/bloom/honey header | yes | partial | no | header badges `apiary-desk.tsx:864-877`; `StatStrip` `:879-888`; summary `apiary-plan.ts:409-431` |
| Hive grid with population, health, mite, queen, stores | partial | partial | no | `HiveCard` `apiary-desk.tsx:200-267`; `hiveNeeds` `apiary-plan.ts:348-402`; "cards are engine readings, not projections" `:413` |
| Varroa treatment window and withdrawal countdown | partial | partial | no | `hiveNeeds` pushes `mite-window` `apiary-plan.ts:382-383`; withdrawal with days left `:372-380`; `MiteDynamicsReadout` `:205-216` |
| Pollination service / crop chip | partial | no | no | `PollinationTab` `apiary-desk.tsx:660-733`; "No pollination overlap published" `:680-684`; `pollinationRows` `apiary-plan.ts:517-543` |
| Pollination contracts with fee and breach warning | partial | no | no | raw contract id rows `apiary-desk.tsx:713-726`; no fee or breach field in `PollinationRow` `apiary-plan.ts:100-124` |
| Honey harvest lot with grade/moisture/purity | partial | no | no | `honeyKg` on card `apiary-desk.tsx:246`; `HONEY_PRODUCT_ID` `apiary-plan.ts:551`; grade fields parsed `:149-196` but no harvest dialog |
| Winter stores vs 15 kg and winter risk | partial | partial | no | `winterFeedDeficitKg` need `apiary-plan.ts:360-363`; `winterRisk` chip `apiary-desk.tsx:223-227`; 15 kg line not published |
| Siting: bloom proximity, spray adjacency, water, drift | partial | partial | no | `SitingTab` `apiary-desk.tsx:735-828`; hazard/drift/water facts `:769-798`; "water stressed" chip `:763-765` |
| Mown flower-strip warning | partial | no | no | "Mown forage: nectar is blacked out" `apiary-desk.tsx:461`; no pre-mow warning action |
| Establish / feed / treat / requeen / split / harvest verbs | partial | partial | no | one `manage_bees` chore `action-catalog.ts:1097-1103`; `action` picker + free-text colony `action-fields.ts:876-882` |
| Shop redirect for buying bees | no | no | no | `buy_livestock` exists `action-catalog.ts:389` with no bee branch; empty state says "Place a hive near bloom" `apiary-desk.tsx:390` |
| Receipt stage for harvest | partial | partial | no | generic `Stage = 'step' | 'preview' | 'receipt'` `action-dialog.tsx:115` and `ReceiptStage` `:493`; no apiary-specific receipt lines |
| AI cockpit establish/treat/harvest timing | no | no | partial | tool-name trace only `decision-trace-panel.tsx:86-103`, `:142-160` |
| Bounded controls and pickers | partial | partial | no | hive count not in `action-fields.ts:876-882`; `colonyId` hint is "Optional colony id" `:880` |

## Gaps

- The empty state teaches the wrong model. It reads "No hives yet. Place a hive near bloom to start a forage record" (`apiary-desk.tsx:385-392`); the prompt requires "Bees are established at the apiary, not bought at the livestock shop." There is no shop redirect: `buy_livestock` is catalogued generically (`action-catalog.ts:389`) and `decision-trace.ts:8,27` knows only an `animals` domain.
- "Establish a hive" has no dedicated control. `manage_bees` publishes an `action` option picker and a free-text `colonyId` whose hint is "blank uses the first colony" (`action-fields.ts:876-882`); there is no bounded 1-30 count stepper and no estimate of hive cost before commitment.
- Treatment is one opaque action. The variety/withdrawal choice the prompt wants is absent; `action-fields.ts:876-882` publishes no treatment picker, and the only withdrawal readout is a need chip ("Treatment withdrawal · N days left", `apiary-plan.ts:372-380`) after the fact.
- Pollination cannot teach the service. `apiary-plan.ts:100-124` (`PollinationRow`) carries overlap days and settlement risk but no fee, yield effect or breach risk; the desk prints "weather risk unavailable" and raw contract ids (`apiary-desk.tsx:680-726`).
- Crop cards carry no "pollination +X%" chip. No projection joins `pollinationRows` (`apiary-plan.ts:517-543`) into `crop-plan.ts` field views; `apiaryChannel` (`:585-621`) is a channel view, not a field-card chip.
- The 15 kg winter line is not published as a line. The UI only shows a derived deficit ("Winter feed short N kg", `apiary-plan.ts:360-363`) and a risk band chip (`apiary-desk.tsx:223-227`); there is no stores-against-target bar or winter checklist.
- Honey grade is never resolved at harvest. Grade/taint fields are parsed as *readings* (`apiary-desk.tsx:149-196`) and honey is only a kg total (`:246`, `:868`); no dialog shows kg → grade A/B/C → multiplier.
- A mowed flower strip is reported after the fact ("nectar is blacked out", `apiary-desk.tsx:461`) with no pre-mow warning action; the mow action lives in field tools, not the apiary.
- Move stress has no day/night comparison. `SitingTab` only filters actions by `/place|move|repos|site/` (`apiary-desk.tsx:807-815`); the two-option stress read is not published.
- No AI view of colony outcomes. The cockpit parses tool names only (`decision-trace-panel.tsx:86-103`, `:142-160`), so treat/split/harvest timing and colony loss are invisible.

## Proposed UX

- **Apiary card on the farm map** and **Apiary desk header** (reuse `apiary-desk.tsx:864-888`): colonies of 30, average health, mite load band, queenless count, stores versus the 15 kg line, winter risk, bloom active. Each chip is text+icon, not colour.
- **Hive grid** (reuse `HiveCard`): keep the needs chips from `hiveNeeds`, but add a stores bar against 15 kg and a "not inspected" state instead of 0. Sort by "needs attention" as today, with a "honey" toggle.
- **Establish dialog**: a bounded hive-count stepper (1-30, default 1), cash before → after, the colony record it will write, and a plain note "Bees are established here, not bought at the livestock shop." The shop entry (`buy_livestock`) becomes a link that opens this dialog.
- **Health tab / treatment dialog**: a product picker naming each treatment with its withdrawal days beside it, current mite load with the day-190 peak marker, "treat by day 42" and the withdrawal end date. Receipt: "Treatment applied · honey sales blocked until day X · reason: withdrawal."
- **Feed tab**: a syrup-kg input with the 15 kg winter line drawn on the gauge and a "winter risk" badge; receipt shows stores before → after.
- **Yard / siting dialog**: a two-option day/night move control showing the health-cost difference before commitment, plus bloom proximity, spray adjacency, water and drift facts already parsed in `SitingTab`.
- **Harvest dialog → lot receipt** (reuse the `action-dialog.tsx` preview/receipt stages at `:115`, `:493`): an estimate band first ("kg ~, grade band, multiplier ~"), then a settled receipt card with kg, moisture %, purity %, smoke-taint flag, grade A/B/C, multiplier, "Sell lot" and "Harvest another", also posted to the journal/inbox.
- **Pollination tab**: contract cards with field, hives assigned, expected fee, yield effect and breach warning; a "pollination +X%" chip belongs on the crop card and links back to this tab. When the engine withholds a factor, say "weather risk unavailable" (already done) and keep the fee lesson visible.
- **AI cockpit**: a job card listing establish/treat/split/harvest decisions with dates and the resulting colony outcomes, at juice level 0-1.

## Data and server needs

- Publish a bee-specific redirect on `buy_livestock` refusal (a plain message + link), rather than the generic `animals` trace domain (`decision-trace.ts:8`).
- Publish the establish profile (hive cost, 30-colony cap, current colonies) to the chore so the buy dialog can show current state and cash before → after; `action-fields.ts:876-882` currently exposes only `action` and `colonyId`.
- Publish treatment products with withdrawal days and the day-190 peak/42-day due markers as a structured `miteDynamics` extension of `apiary-plan.ts:205-216`; the desk already reads `withdrawalUntilTick`.
- Publish pollination fee, yield effect and breach condition on `PollinationRow` (`apiary-plan.ts:100-124`) and join it to field cards; do not invent a multiplier.
- Publish the 15 kg winter target as a field on the hive readout alongside `winterFeedDeficitKg` (`apiary-plan.ts:311-313`).
- Publish harvest grade inputs (moisture, purity, taint) as a pre-commit estimate and a settled lot receipt; today they are readings on the hive card (`apiary-desk.tsx:149-196`).
- Publish a day/night move health delta for the move control; today only place/move actions are filtered (`apiary-desk.tsx:807-815`).
- Redaction: hive ids and colony ids may appear only as hover titles; visible labels are colony name/placement, matching the prompt's "pickers, never ids."

## Accessibility

- Keyboard path: farm map → Apiary desk tablist (`apiary-desk.tsx:904-927`, proper `role="tab"`/`aria-controls`) → hive card button (`:212-218`) → action → dialog; focus returns to the hive card on close (`action-dialog.tsx:264` Escape, `:312-314` dialog role).
- Mite, queen, bloom and winter states must remain icon+text; the chips at `apiary-desk.tsx:222-236` and `:257-259` already carry words.
- `MetricGauge` exposes `aria-valuetext` with a target marker (`components/common/game-ui.tsx:138-202`, `:192`); the new stores bar should read "X kg of 15 kg target (winter risk: high)."
- kg, %, days and prices use `tabular-nums`; the hive facts grid already formats units (`apiary-desk.tsx:98-198`).
- The mite chart needs a text summary and data table; the desk already prints "cards are engine readings, not projections" (`:413`), which is a good honesty cue to keep.
- Reduced motion disables any bee-flight effect; at 360 px the hive grid is already one card per row, but the header badges (`:864-888`) and tablist need to wrap without overflow. Axe must be clean on the desk and harvest dialog.

## Player mental model and learnability

- **Prerequisites:** bees pollinate crops and make honey; a hive is a living colony with a queen, stores and mites.
- **Likely misconception:** bees are bought like cattle. The shop must redirect to the apiary and the empty state must say "established, not bought" (today it does not — `apiary-desk.tsx:390`).
- **First success:** establish one hive, read the varroa treatment-window chip (`apiary-plan.ts:382`), treat before the peak, then harvest a graded honey lot.
- **Teaching order:** establishing and feeding → varroa clock and withdrawal → queen failure and requeening → night moves → harvest grading → winter prep. The tab order at `apiary-desk.tsx:37-42` (Hives, Bloom, Forage, Pollination, Siting) should become Hives, Health, Feed, Harvest, Contracts, Siting.
- **Safe practice:** a guided "Establish → Treat before the peak → Harvest" chain, with the mite need chip visible before the first treatment; no colony loss in the first season.

## Usability risks

- **Missing the treatment window** - prevention: the desk already surfaces "Varroa treatment window open" (`apiary-plan.ts:382`); add a due date and peak marker; recovery: a rising-mite warning names the treatment and withdrawal.
- **Selling honey under withdrawal** - prevention: harvest lot carries a withdrawal chip and sale is disabled (need chip exists at `:372-380`); recovery: "View withdrawal" shows the end tick converted to days.
- **Mowing a flower strip inside regrowth** - prevention: warn before the mow action, currently only an after-the-fact blackout line (`apiary-desk.tsx:461`); recovery: a forage review explains the nectar loss.
- **Moving hives in daylight** - prevention: show both stress levels in the move dialog; recovery: state the health cost on the hive card.
- **Stores shown as 0 when never inspected** - prevention: "not inspected" instead of 0; recovery: an inspect action labelled as today's reading.
- **Trust risk — pollination fee and grade shown as settled** - prevention: label fee and grade band as estimates until the contract/lot settles; recovery: journal shows the settled fee/grade. The desk's "not projections" note (`apiary-desk.tsx:413`) should be inverted for these estimate rows.
- **A dead colony silently vanishing** - prevention: keep the card with a cause and a Replace action; recovery: Replace reuses the last setup.

## Emotional experience and pacing

- **Before:** wonder at a quiet, humming yard; a small worry when the mite chip turns amber.
- **During:** husbandry watchfulness — mites, queens, stores, bloom — a slow gardening rhythm.
- **After:** harvest pride with a graded lot; winter worry handled by the stores line.
- **Peak and ending:** the graded honey receipt is the peak; the winter-prep checklist before frost is the ending. Remove helplessness — every loss should trace to a missed step, which the `hiveNeeds` labels make possible.

## Juice and feedback moments

- **Honey harvest receipt** (level 3): jars fill and kg counts to the graded total with the multiplier; reduced motion: final lot card; sound: soft pour, opt-in.
- **Mite treatment** (level 1): the mite gauge eases down while the withdrawal chip starts; reduced motion: instant gauge change; sound: none.
- **Queenless colony** (level 1): the queen chip turns to a warning with the requeen countdown; reduced motion: same; sound: none.
- **Pollination chip on a crop card** (level 2): "pollination +X%" appears and links to the apiary; reduced motion: instant chip; sound: none. No celebration until the fee actually settles.

## Open questions

- Do students read varroa as a clock, or as one more bar to fill, given the need chips are already ranked (`apiary-plan.ts:128-134`)?
- Is the pollination service legible when the weather factor is explicitly "unavailable" (`apiary-desk.tsx:680-684`)?
- How harsh should a first winter loss be before it stops teaching rather than punishing?

## Acceptance criteria

- [ ] A student can establish, treat, harvest and contract without reading JSON or a tool name.
- [ ] Establishing a hive and harvesting honey show a preview and confirmation (`action-dialog.tsx:115`, `:493`).
- [ ] Harvests and pollination fees appear in the journal/inbox and are inspectable.
- [ ] Buying bees through the livestock shop is impossible and shows a plain-sentence apiary redirect.
- [ ] The mite treatment due date and withdrawal window are visible and enforced (`apiary-plan.ts:372-383`).
- [ ] Winter stores versus the winter target are always visible in autumn.
- [ ] A queenless colony shows the population decline and the requeen action.
- [ ] Hive moves show daylight versus planned-night stress before committing.
- [ ] Honey grade and multiplier are shown at sale with moisture/purity reason.
- [ ] Pollination contracts show the crop yield effect and breach risk of spraying.
- [ ] Every number (hive count, kg, %, days) is bounded, unit-labelled and defaulted; grade/multiplier are estimates until graded.
- [ ] Dialogs show current state (colonies, mite load, stores) and the deal (cash before → after, withdrawal) before commitment.
- [ ] At 360 px the hive grid and dialogs have no horizontal overflow and axe is clean.
- [ ] A test would fail if the treatment window chip or the withdrawal block disappeared.

## Core dependencies (out of scope)

- Mite growth, queen failure, winter loss, honey grade thresholds and pollination multipliers are engine calibration (`src/farmbench/engine/bees-mite-constants.ts`, `bees-winter-storage.ts`, `src/farmbench/catalog/apiary.ts`).
- Honey and pollination prices, contract terms and the 15 kg line are catalog/engine truth.
- Bloom calendars, weather and drift exposure come from environmental systems; the UI shows the published factors, e.g. "siting hazard ×N" (`apiary-desk.tsx:769-798`).
- Crop yield effects are engine seam rules; the UI can only show the resulting change, not set it.
