# Peach orchard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/perennial-03-peach-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The peach block and its frost-injury model are real in the engine, but the dashboard never shows frost exposure on the block: the desk's frost-watch badge can only fire from record fields the block projection does not carry, so the feature's defining tension - a tender tree and one cold night - is invisible.

## What the prompt asks for

- The peach block framed as a mid-priced, mid-horizon asset: $15,000 an acre, three years to bearing, 15,000 lb at 50¢.
- 800 chill hours taught, with the early wake-up that makes peaches frost-tender.
- The prune window 350-60 and the thin band treated as seasonal appointments.
- Frost exposure visible on the block and in the harvest outlook.
- The moderate biennial swing shown so the player plans for an off year.
- NAV and block history kept honest across a run that cannot sell peaches.
- Guided Farm: Shop > Perennials peach profile, a Peach block card, a frost-watch chip in the weather rail, prune/thin alerts, a NAV card.
- Manual: the perennial tools, the block picker, Records > Fields > Orchard.
- An AI trace of establish/prune/thin choices and the frost note.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Profile card: 800 chill, year 3, $15,000/ac, 15,000 lb at 50¢, window 350-60 | no | partial | partial | constants at `perennial-blocks.ts:147-162`; only `get_perennial_profiles` exposes them (`registry/perennial-blocks.ts:461-515`); no Perennials shop (`shop-dialog.tsx:8-15`) |
| Establish with field, acres and training | no | partial | partial | schema form (`registry/perennial-blocks.ts:141-238`); cost and structure at `perennial-blocks.ts:399-510`; no preview of cost, NAV or years |
| Prune in the dormant window 350-60 | no | partial | partial | engine guard `perennial-blocks.ts:513-565`; alert `:1649-1700`; no calendar band in the UI |
| Thin inside the band, once | no | partial | partial | engine `perennial-blocks.ts:567-646` accepts 0-100 (`:580-582`); target 60 (`:156`); no dial |
| Inspect: age, load, chill, frost exposure, NAV | partial | partial | partial | Age/Bearing `perennial-plan.ts:151-159`, `243-282`; crop load `:204-232`; frost scan `:284-312`; chill and NAV absent from the projection (`observe.ts:1072-1093`) |
| Frost-watch chip in the weather rail | no | no | no | weather shows only high/low/rain (`farm-summary.tsx:83-87`) or the Manual weather card; no frost chip exists |
| Winter-injury alert with a recovery path | partial | partial | partial | alert at `perennial-blocks.ts:1720-1748`; injury stamps `:697-780`; prune clears it `:557-560`; the block projection omits `frostInjuryPct` |
| Harvest with "not bearing yet" | partial | partial | partial | `harvest_perennial_block` (`registry/perennial-blocks.ts:337-375`); `NOT_BEARING` at `perennial-blocks.ts:987-992`; no copy (`language.ts:3-30`) |
| Remove with salvage | no | partial | partial | `remove_perennial_block` (`registry/perennial-blocks.ts:437-458`); salvage `perennial-blocks.ts:1339-1459`; no remove card |
| Off-year biennial note | no | no | no | strength 0.12 (`perennial-blocks.ts:155`), factor `:1504-1509`; no copy anywhere |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **Frost exposure never reaches the block card.** `blockPlan` looks for keys matching `/frost|freeze/` or a sub-zero temperature field (`perennial-plan.ts:284-312`), but `perennialBlockView` publishes no frost field (`observe.ts:1072-1093`). The `Frost watch` badge (`perennial-desk.tsx:218-219`, `253`) is therefore always off for real blocks.
- **The frost alert is buried.** `perennial:frost:<field>` with `% winter injury` goes to the generic alert list (`perennial-blocks.ts:1720-1748`) where the journal shows ten plain lines (`journal-panel.tsx:346-361`).
- **No weather rail exists.** The only weather in Guided Farm is one summary line (`farm-summary.tsx:83-87`); the prompt's "frost-watch chip in the weather rail" has no home.
- **Block identity is lost.** The nested block record is named from `cropId` (`records.ts:99-122`), so two peach blocks become one `perennialBlock:peach` card with no field id.
- **The band is inconsistent.** The prompt teaches 90-150%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 60 (`:156`).
- **Chill hours are missing.** 800 chill is a constant, but no accrual is projected (`observe.ts:1072-1093`), so the meter has nothing to show.
- **NAV and resale are merged.** `blockPlan` reads a single field matching `/nav|resale|assetValue|valueCents/` (`perennial-plan.ts:234-241`), and the block record has none; the structure's resale value lives in the Equipment desk (`equipment-desk.tsx:1617-1619`).
- **Establishment has no preview and no training comparison.** `cropId` gets options from the annual crop catalog (`entity-options.ts:60`), which excludes orchard ids by design (`registry/perennial-blocks.ts:149-151`), and training is free text.
- **The off-year is never explained.** The biennial factor is applied at harvest (`perennial-blocks.ts:1504-1509`) with no note anywhere.
- **No tutorial, hint or glossary entry for the orchard.** Tutorial objectives omit it (`tutorial.ts:74-107`), hints omit it (`hints.ts:3-35`), and the glossary has no crop-load or bearing entry (`glossary.ts:53-57`, `223-228`).

## Proposed UX

- **Peach block card** in a Perennials hub, titled `Peach orchard · F4 · 4 ac`, with chips `Year 1 of 3`, `Chill 410/800 h`, `Frost watch` (word + snowflake icon), `Thin due`, `NAV $60,000`.
- **Frost-watch strip** on the card, not in an absent rail: a five-day spring strip with risk bands in words (`Low`, `Watch`, `Hard frost likely`), the forecast minimum in °C, and a plain note: "Peaches bloom early; a hard frost can cost the year's fruit." It reads from the same weather data the water desk already uses (`water-desk.tsx:358-359`).
- **Profile card** with the one-liner, a `Bears in year 3` ribbon, a `No peach sale this run` chip, and the training comparison with yield and cost deltas (`perennial-blocks.ts:243-253`).
- **Establish flow**: field picker, acres, training cards, preview (`Total cost $60,000`, `NAV added`, `Frost exposure: moderate on this site`, `First fruit in year 3`), confirm, tile, NAV posting.
- **Block card sections**: age tracker, chill meter, frost chip, crop-load dial capped at 100 with the 60% target, prune/thin chips with windows, NAV beside removal resale, next action.
- **Harvest row** disabled with "First peaches in year 3 - this run ends first".
- **Off-year note** after a heavy harvest in a later run: "A heavy year is followed by a lighter one; plan cash for it."
- **Window card**: "Prune window opens in 5 days (day 350)" with `Schedule`.
- **Empty state**: "No peach block yet. Peaches are tender and need a well-drained site."

## Data and server needs

- Extend `perennialBlock` (`observe.ts:1072-1093`) with `fieldId`, `acres`, `trainingSystem`, chill accrued/required, windows, `targetCropLoadPct`, `frostInjuryPct`, a five-day `frostRisk` band and minimum temperature, `establishmentCostCents` and `salvageValueCents`.
- Project the weather minimum through the existing weather view (`TurnContext.weather`) rather than inventing a second source; the water desk already reads `tMinC` (`water-desk.tsx:358-359`).
- A `desks.perennial` projection folding `get_perennial_status` and `get_perennial_profiles` (`registry/perennial-blocks.ts:461-600`).
- Expose the winter-injury alert as a typed card with `prune_perennial_block` as the action.
- Keep cents in the payload and format dollars in the view; do not merge NAV and resale.

## Accessibility

- Frost risk uses words, an icon and a shape, never colour alone.
- The crop-load control is a numeric input plus a dial, with the band and target in words.
- Windows are calendar bands with text dates, not day numbers alone.
- Chill hours show a value, a bar with `aria-valuetext`, and a sentence.
- The frost strip is a text list of days ("Day 78: low -2 °C, hard frost") with the graphic as a supplement.
- Reduced motion stops the blossom animation; the frost state remains static text.
- Block cards keep button semantics and `aria-pressed` (`perennial-desk.tsx:274-286`).

## Player mental model and learnability

- **Prerequisites:** the student has read a perennial profile and understands that chill hours accumulate through winter.
- **Likely misconception:** a blossoming tree is a safe one. The frost strip and the chip explain that peaches bloom early and one cold night can cost the year.
- **First success:** establish a block and prune it once inside the 350-60 window while the frost strip is visible.
- **Teaching order:** profile and cost → establishment → the prune window → the thin target → the chill meter → frost exposure.
- **Safe practice:** a failed establishment posts nothing (`perennial-blocks.ts:399-510`), and the frost strip can be read every day without cost.

## Usability risks

- **Reading a blossom as a sure crop** - prevention: the frost strip pairs risk words with the plain note; recovery: the harvest outlook shows the exposure and the prune recovery is offered after injury.
- **Missing the shorter thin window** - prevention: alerts on open and near-close; recovery: the block card shows what remains and `Schedule` queues it.
- **Pruning outside the window** - prevention: the action is disabled with the window dates; recovery: `Schedule` queues it.
- **Treating the off-year as a bug** - prevention: the biennial note explains the lighter year after a heavy one; recovery: planning is framed around it.
- **Trusting a frost warning that never appears** - prevention: the frost chip is driven by the same weather the settlement uses; recovery: the winter-injury alert names the damage and the paid prune path.

## Emotional experience and pacing

- **Before:** tenderness - soft fruit, thin margins, a fragile tree.
- **During:** vigilance - prune, thin, watch the frost strip in spring.
- **After:** relief if the frost passes; a handled lesson if it does not.
- **Peak and ending:** surviving a frost night is the peak; the NAV and history review is the ending.

## Juice and feedback moments

- **Establish block** (level 2): the peach tile appears and the NAV figure settles; reduced motion: instant; sound: a planting thud, opt-in.
- **Frost-watch chip** (level 1): the chip changes word and icon with the band, never colour alone; reduced motion: same; sound: none.
- **Prune in window** (level 1): the chip turns done; reduced motion: static; sound: shears, opt-in.
- **Winter injury cleared** (level 2): the frost chip retracts once as the prune receipt posts; reduced motion: static removal; sound: none.

## Open questions

- Does frost exposure feel like weather the player can respond to, or like bad luck?
- Is the 90-150% band distinct enough from apple and cherry without a comparison?
- Should frost protection appear in the tutorial or only after the first frost loss?
- Is an off-year note useful in a one-year run, or is it a later-save feature?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Cost, NAV and years to bearing appear before commitment.
- [ ] No peach sale is implied inside a single 365-day run.
- [ ] Frost exposure is visible and explained.
- [ ] Prune and thin obey window and once-per-year rules.
- [ ] Alerts are actionable and history persists.
- [ ] Removal is a single posting and clears NAV.

## Core dependencies (out of scope)

- The yield-factor curve, biennial strength, grade thresholds and chill requirement are engine math (`perennial-blocks.ts:147-162`, `1470-1520`).
- Frost exposure and hardiness come from the weather and water-rights systems; the UI shows the signal.
- NAV basis versus resale is a scoring detail.
- The bearing-age gate and the run horizon are engine rules.
- Whether frost protection (wind machines, irrigation) is modelled is an engine question; the prompt asks for it, the registry has no such tool.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - **Frost exposure never reaches the block card.** `blockPlan` looks for keys matching `/frost|freeze/` or a sub-zero temperature field (`perennial-plan.ts:284-312`), but `perennialBlockView` publishes no frost field (`observe.ts:1072-1093`). The `Frost watch` badge (`perennial-desk.tsx:218-219`, `253`) is therefore always off for real blocks. - still open
  - **The frost alert is buried.** `perennial:frost:<field>` with `% winter injury` goes to the generic alert list (`perennial-blocks.ts:1720-1748`) where the journal shows ten plain lines (`journal-panel.tsx:346-361`). - still open
  - **No weather rail exists.** The only weather in Guided Farm is one summary line (`farm-summary.tsx:83-87`); the prompt's "frost-watch chip in the weather rail" has no home. - still open
  - **Block identity is lost.** The nested block record is named from `cropId` (`records.ts:99-122`), so two peach blocks become one `perennialBlock:peach` card with no field id. - still open
  - **The band is inconsistent.** The prompt teaches 90-150%, the engine rejects above 100 (`perennial-blocks.ts:580-582`), and the target is 60 (`:156`). - still open
  - **Chill hours are missing.** 800 chill is a constant, but no accrual is projected (`observe.ts:1072-1093`), so the meter has nothing to show. - still open
  - **NAV and resale are merged.** `blockPlan` reads a single field matching `/nav|resale|assetValue|valueCents/` (`perennial-plan.ts:234-241`), and the block record has none; the structure's resale value lives in the Equipment desk (`equipment-desk.tsx:1617-1619`). - still open
  - **Establishment has no preview and no training comparison.** `cropId` gets options from the annual crop catalog (`entity-options.ts:60`), which excludes orchard ids by design (`registry/perennial-blocks.ts:149-151`), and training is free text. - still open
  - **The off-year is never explained.** The biennial factor is applied at harvest (`perennial-blocks.ts:1504-1509`) with no note anywhere. - still open
  - **No tutorial, hint or glossary entry for the orchard.** Tutorial objectives omit it (`tutorial.ts:74-107`), hints omit it (`hints.ts:3-35`), and the glossary has no crop-load or bearing entry (`glossary.ts:53-57`, `223-228`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
