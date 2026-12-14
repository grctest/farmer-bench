# Flower grading line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-07-flower-grading-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the flower grading bench, the florist A/B/C/cull ladder, vase-life decay, bouquet/wreath/dried lines and the florist buyer all exist in the engine, and the Finance desk shows a flower enterprise summary, but there is no grading table with reasons, no cooler panel, no price board, no bouquet margin preview and no per-bunch shelf-life strip, so the tactile florist-packhouse fantasy is mostly unexpressed.

## What the prompt asks for

- Make the flower grading line a complete chain: fresh intake, grading, cooling, packing, optional bouquets, pricing and sale to a florist.
- Make grades legible and fair: florist A/B/C/cull derived from actual stems and bunches, never from a label the player or a caller types.
- Make cooling and packing feel like they preserve quality rather than free degradation.
- Give each grade a trustworthy, source-set price - no caller-supplied price anywhere.
- Show how long bunches hold and how they decay on the line.
- Make labour, energy and packaging costs visible per batch.
- Make the line contribute to NAV and have resale value.
- Be honest if a piece is not in the game: show "research in progress", never a fake result.
- Provide the surfaces: Shop -> Processing -> Flower grading line, Harvest -> "Send flowers to grading", Holdings line card, wilting/bouquet Inbox, plan-queue steps, a "Florist A bunch - sell premium" suggestion and journal; Manual More Tools -> Flower grading with intake form, grading table, cooler controls, packing form, bouquet recipe, status, florist sale and ledger; and an AI-cockpit readout of grades, cooler state, shelf countdown, costs, bouquet margin and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build the grading line with its capital stated | partial | partial | no | `build_postharvest_line` is a Processing-desk quick action (`processing-desk.tsx:15-16,158-167`) in the generic form (`action-dialog.tsx:133-211`); the $3,500 profile is engine-only (`postharvest.ts:90-105`) |
| Line card: intake capacity, cooler temperature, bunches per grade, oldest age, cost per day, next action | no | no | partial | `get_postharvest_status` exposes lines and today's kg (`crop-animal-expansion.ts:136-180`); the desk slice is a count (`observe.ts:2860-2863`; `protocol.ts:950`); no grade counts or cooler state are rendered |
| Grading table with a stamp and a reason per bunch, plus an A/B/C/cull summary bar | no | no | no | Grades are engine state (`flower-quality.ts:55-81`); the desk shows a text `Grade` row (`processing-desk.tsx:97`) and storage shows a `sample grade?` badge (`storage-desk.tsx:356`); no reason line or summary bar |
| Cooler panel: temperature, capacity, decay rate, "cooling preserves grade", warm-too-long warning | partial | partial | no | Flower guidance warns about the temperature band (`lot-quality.ts:798-822`) and quality decays per night (`flower-quality.ts:136-210`); there is no cooler control or decay-rate display |
| Packing and bouquet bench with a margin preview | partial | partial | no | Bouquet ($18,000, 92%, 10-day shelf, $42/kg), wreath ($15,000, 85%, 14 d, $36/kg) and dried ($12,000, 35%, 365 d, $58/kg) exist (`value-added-processing.ts:151-205`); the wizard cannot choose a line and previews no margin (`processing-batch-wizard.tsx:33-35`; `processing-plan.ts:112-154`) |
| Price board by grade, read-only, with buyer acceptance rules | partial | partial | no | Register prices and the florist programme gate exist (`registry/markets.ts:171`; `markets-specialty.ts:1086-1130`); the Finance desk shows demand headroom but no A/B/C price board (`finance-desk.tsx:728-770`) |
| Shelf-life strip per grade: hold life, decay curve, days remaining | no | no | no | Remaining vase life is persisted (`flower-quality.ts:16-30,85-134`) and an expiry warning constant exists (`flower-enterprise.ts:951`); nothing shows a strip or decay curve |
| Cost panel: labour, cooling energy, packaging per batch, itemized | partial | partial | no | Costs are charged on commit (`value-added-processing.ts:910-935`); the preview shows no cost breakdown (`processing-plan.ts:112-154`) |
| Cull honesty: cull cannot reach the premium florist outlet | partial | partial | no | The sale gate prices from the persisted grade (`flower-quality.ts:240-255`; `market-channels.ts:143-190`); the refusal message is not explained in the UI |
| Bouquet sale margin reviewed weekly | no | no | partial | Enterprise totals are in the Finance desk (`finance-desk.tsx:728-770`; `protocol.ts:1106-1140`); no per-recipe or weekly review |
| Nav/resale value shown once | partial | partial | partial | NAV is finance-desk only (`finance-desk.tsx:225-290`); resale is in the line status tool (`registry/value-added-processing.ts:186-225`) |
| Unimplemented steps honestly disabled, never faked | partial | partial | no | Quick actions disable with a reason tooltip (`processing-desk.tsx:286-292`); no "Coming soon - research in progress" state exists |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The florist ladder is real (`FLOWER_GRADES` `flower-contract.ts:33-43`; thresholds A/B/C at 88/72/50 `flower-quality.ts:78-81`) but no screen shows the ladder, the threshold, or why a bunch landed where it did. The quality snapshot already carries `stemLengthCm`, `bloomCount`, `damagePct`, `turgorPct` (`flower-quality.ts:85-134`) from which a reason line can be built.
- The bench has no identity: the flower grading line is one of five postharvest profiles (`postharvest.ts:90-105`) surfaced through the same regex desk as cheese and canning (`processing-desk.tsx:13-17`).
- The cooler is invisible as a control. The engine models cold-chain degradation (`flower-quality.ts:136-210`) and the no-cooler defaults (`145-146`), but the player cannot set or read a cooler state.
- The bouquet bench is unreachable as a choice: the wizard picks the first matching process action (`processing-batch-wizard.tsx:33-35`) and never selects `bouquet`, `wreath` or `dried_flowers`.
- No margin preview: input grades, wrapper cost and output value are never combined before commit (`processing-plan.ts:112-154`), so "is a bouquet worth more than loose A-grade bunches?" cannot be answered.
- The shelf-life strip is absent even though vase life is persisted and decays nightly (`flower-quality.ts:16-30,153-210`); the only notice is a two-day expiry warning.
- Cost per batch is invisible until the ledger posts labour, energy and packaging (`value-added-processing.ts:910-935`).
- The flower enterprise view is finance-only (`finance-desk.tsx:728-770`); it is not linked from a lot, the line or a bouquet sale, so the weekly grade-mix review has no path.
- Cull refusals at the florist outlet are engine-enforced (`markets-specialty.ts:1086-1130`) but the UI never explains the buyer's acceptance rules.

## Proposed UX

- **Shop -> Processing -> Flower grading card**: `Florist grading bench - $3,500. 300 kg/day. Sorts stems into florist A/B/C and cull. Cooler and packing sold separately.` with a flower glyph.
- **Holdings -> Flower line card**: `Florist bench · 120 / 300 kg today · A 14 · B 8 · C 3 · cull 1 · oldest 2 d · cooler 4 °C · labour+energy $18.40 today`, a grade-mix bar, and `Next best action: pack the A-grade bunches`.
- **Grading table**: a bench of bunch cards, each with a stamp, the grade letter, and a reason line built from the snapshot: `A - stems 68 cm, 5 blooms, damage 2%`. A summary bar ticks A/B/C/cull totals.
- **Cooler panel**: `Cooler 4 °C · 60% of capacity · decay 0.3 grades/week`, the sentence `Cooling preserves grade - it does not upgrade it`, and a warm warning `Bunches are wilting - cool them now`.
- **Packing and bouquet bench**: recipe cards with `inputs by grade · wrapper $X · output value $Y · margin $Z` labelled `estimate`, and a one-line comparison against selling the same bunches loose.
- **Price board**: `Florist A $X/bunch · B $Y · C $Z · cull: compost only`, read-only, with the buyer's rule `cull never sells at premium`.
- **Shelf-life strip**: per grade, `hold 7 d`, a decay curve, `4 d left` and the kg/bunches at risk.
- **Cost panel**: labour minutes, cooling energy and packaging, itemized per batch with the total.
- **Honest states**: a step not in the build renders disabled with `Coming soon - research in progress`, and the line card lists what can be done today.
- **Primary flow:** harvest -> send bunches to grading -> read stamps and reasons -> cool -> pack or tie a bouquet -> check margin -> sell to the florist -> review the grade mix.
- **Empty state:** `No fresh flower bunches - harvest cut flowers or sunflowers.`

## Data and server needs

- Project the flower line and graded bunches into `DeskViews.postharvest` (currently `unknown`, `protocol.ts:950`) with grade, reason inputs, age, vase life left and cooler state.
- Expose `FlowerQualityState` fields on lots (`flower-quality.ts:16-30,85-134`) - they are persisted but not rendered.
- Publish the four grade thresholds and the florist price ladder to the client (`flower-quality.ts:78-81`; `market-channels.ts:143-190`).
- Require `line_id` in the batch wizard and filter lots by `flower` input compatibility (`value-added-processing.ts:151-205,220-260`).
- Return labour, energy and packaging costs in the preview result (`value-added-processing.ts:910-935`).
- Link the `flowerEnterprise` desk view (`protocol.ts:1106-1140`) from lots and sales, and expose `remainingVaseLifeDays`.
- Add florist and postharvest tools to `decision-trace.ts:20-94`; today they resolve to `other`.

## Accessibility

- Keyboard path through intake, grading table, cooler, packing and sale; every bunch card is focusable with an accessible name (`Bunch 3, Grade A, 5 days left`).
- Grades use letters plus shapes plus colour, never colour alone; the summary bar has a text total.
- Units: bunches, `$/bunch`, `$`, days, °C.
- The grading table has a list view for screen readers, and all decay and cost changes are announced as text.
- Reduced motion replaces the wilting animation with the same text and a static strip (`juice.ts:7-23`; `global.css:216-219`).

## Player mental model and learnability

- **Prerequisites:** the student knows a lot can carry a grade, that a price can depend on it, and that cut flowers are perishable.
- **Likely misconception:** a grade is a label you can set. The grading table must show the reason (`long stems, no blemish -> A`) and never offer a grade field.
- **First success:** grade one bunch, cool it, and sell it at the florist A price with the grade reason visible.
- **Teaching order:** intake freshness, grade reasons, cooling, packing, bouquet making, then the price board and buyer rules.
- **Safe practice:** the first harvest is small and the cooler slows decay, so a beginner loses at most one grade while learning.

## Usability risks

- **Leaving bunches warm** - prevention: the wilting warning and cooler panel state the decay cost; recovery: cool now and report how many grades were lost.
- **Expecting cull to sell at premium** - prevention: the price board shows buyer acceptance by grade; recovery: a lower outlet or compost, with the reason explained.
- **Reading "Coming soon" as a bug** - prevention: disable the step with `Coming soon - research in progress` and point at available steps; recovery: the line card lists what can be done today.
- **Treating the bouquet margin preview as final** - prevention: label it estimate and itemize labour, energy and wrapper cost; recovery: the receipt reconciles each cost line.

## Emotional experience and pacing

- **Before:** tactile delight - a grading table full of colour.
- **During:** focused sorting; each grade stamp is a small judgment.
- **After:** pride in the A-grade share; honest disappointment in the cull pile.
- **Peak and ending:** the first bouquet sale is the peak; the weekly grade-mix and waste review is the ending. Remove the tedium of handling every stem one by one by batching.

## Juice and feedback moments

- **Grade stamp** (level 2): the stamp lands on the bunch with its reason line and the A/B/C/cull summary bar ticks; reduced motion: instant stamp and text; sound: soft stamp, opt-in.
- **Cooler engage** (level 1): the temperature ticks down and the decay rate visibly slows; reduced motion: static values; sound: none.
- **Bouquet completed** (level 3): stems gather into the wrap and the margin preview settles on its final value; reduced motion: the finished bouquet card appears; sound: ribbon pull, opt-in.
- **Wilting warning** (level 1): a bunch's hold-life strip shrinks with a text reason; reduced motion: text only; sound: none.

## Open questions

- Should grading be automatic with an inspection option, or manual for every bunch?
- Which bouquet recipe teaches margin without demanding a spreadsheet?
- How do we make cull feel fair rather than punishing?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take fresh bunches through grading, cooling, packing and sale without JSON.
- [ ] Grades A/B/C/cull come from stem quality and are explained, never typed in.
- [ ] No screen offers a price input; every price is read-only.
- [ ] Cooling slows decay; packing preserves grade.
- [ ] Bouquet economics show inputs, costs and output value.
- [ ] Labour, energy and packaging costs are itemized.
- [ ] The line has resale/NAV value shown once.
- [ ] Unimplemented steps are honestly disabled, not faked.
- [ ] Cull cannot reach the premium florist outlet.

## Core dependencies (out of scope)

- Engine and catalog work for the flower grading line, florist grades and bouquet output where absent.
- Stem-quality derivation, grade rules, decay rates and the price table.
- Labour/energy/packaging cost model, NAV/resale, and the florist buyer outlet.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
  - batch wizard
  - florist bench
- **Still open** (this report's own Gaps):
  - The florist ladder is real (`FLOWER_GRADES` `flower-contract.ts:33-43`; thresholds A/B/C at 88/72/50 `flower-quality.ts:78-81`) but no screen shows the ladder, the threshold, or why a bunch landed where it did. The quality snapshot already carries `stemLengthCm`, `bloomCount`, `damagePct`, `turgorPct` (`flower-quality.ts:85-134`) from which a reason line can be built. - _likely addressed - verify_ (wave: "florist bench")
  - The bench has no identity: the flower grading line is one of five postharvest profiles (`postharvest.ts:90-105`) surfaced through the same regex desk as cheese and canning (`processing-desk.tsx:13-17`). - still open
  - The cooler is invisible as a control. The engine models cold-chain degradation (`flower-quality.ts:136-210`) and the no-cooler defaults (`145-146`), but the player cannot set or read a cooler state. - still open
  - The bouquet bench is unreachable as a choice: the wizard picks the first matching process action (`processing-batch-wizard.tsx:33-35`) and never selects `bouquet`, `wreath` or `dried_flowers`. - still open
  - No margin preview: input grades, wrapper cost and output value are never combined before commit (`processing-plan.ts:112-154`), so "is a bouquet worth more than loose A-grade bunches?" cannot be answered. - still open
  - The shelf-life strip is absent even though vase life is persisted and decays nightly (`flower-quality.ts:16-30,153-210`); the only notice is a two-day expiry warning. - still open
  - Cost per batch is invisible until the ledger posts labour, energy and packaging (`value-added-processing.ts:910-935`). - _likely addressed - verify_ (wave: "line cards + aging ladder")
  - The flower enterprise view is finance-only (`finance-desk.tsx:728-770`); it is not linked from a lot, the line or a bouquet sale, so the weekly grade-mix review has no path. - still open
  - Cull refusals at the florist outlet are engine-enforced (`markets-specialty.ts:1086-1130`) but the UI never explains the buyer's acceptance rules. - _likely addressed - verify_ (wave: "florist bench")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
