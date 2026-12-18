# Animal welfare premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/24-welfare-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - each herd card shows its welfare band, score and price multiplier plus component scores and concerns, the engine computes per-herd and farm welfare with a 65 premium floor, a 50 minimum standard and an 8% maximum premium, the multiplier settles into livestock sales, and processor delivery enforces the welfare floor. The Certification desk's welfare card even shows per-herd meets/below-standard with a bar. But the 50/65 thresholds are never drawn, care actions show no cost or expected gain, the sale preview and structured receipt carry no welfare line, and a delivery rejected on welfare grounds does not tell the player why.

## What the prompt asks for

- Welfare as a visible score with two honest thresholds: premium above 65 and penalty below 50.
- Care actions connected to the score, and the score connected to the sale price.
- The minimum standard enforced on delivery: an animal below it cannot be sold as normal.
- Processor acceptance as part of the outcome, not a surprise rejection.
- Improvement celebrated: a welfare-first farm should feel different from a rushed one.
- Guided Farm: a Welfare card in the farm state column, a per-herd welfare meter, the livestock sale preview and the processor card.
- Manual: animal-care tool forms, the welfare readout and the livestock-product sale form.
- AI cockpit: care decisions, score changes and the premium or penalty applied at each sale.
- Failure states: below minimum, processor rejection, score below 50 with the exact penalty, a drop that names its cause.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Score with band, thresholds and trend | partial | partial | no | The herd card shows `Welfare {band} {score} · ×{multiplier}` (`animals-desk.tsx:3046-3070`) parsed from the welfare record (`herd-plan.ts:1664-1691`); no 50/65 markers or trend exist. |
| Top positive and negative factors | partial | partial | no | Components and issues print as text (`animals-desk.tsx:3091-3104`) from the engine's space/housing/health/bedding/SCC/care/procedure/facility scores (`livestock-welfare.ts:38-56`); components are unranked and unscaled. |
| Care actions with cost and expected gain | partial | partial | no | Care-due items show due day, bedding age and headroom (`animals-desk.tsx:2243-2285`); the care wizard previews herd state and warnings (`animal-care-wizard.tsx:30-92`; `season-plan.ts:240-339`) but no cost, score gain or cooldown. |
| Premium or penalty on the sale preview | no | no | no | The sale estimate reads only lot fields (`sale-estimate.ts:36-144`); `SaleableLotView` carries no welfare value (`protocol.ts:1164-1196`). |
| Minimum standard enforced and explained | partial | partial | no | The engine marks `meetsMinimumStandard` (`livestock-welfare.ts:43`, `:212-213`) and the processor gate rejects below the floor (`livestock-processing.ts:975-977`, `:1133-1152`); the Certification welfare card states meets/below with a bar (`certification-desk.tsx:377-398`), but the herd card never renders `eligible` even though it is parsed (`herd-plan.ts:1670`, `:1687`; `animals-desk.tsx:3052-3070`). |
| Processor acceptance shown before sending | no | no | no | Acceptance reasons and the welfare price multiplier are computed (`livestock-processing.ts:966-1024`) but no delivery screen shows them before the call. |
| Receipt with welfare line and before → after | partial | partial | partial | Sale details carry `welfareScore` and `welfareMultiplier` (`markets.ts:1994-2006`; `registry-livestock-sales.ts:1602`), but they render as flat rows (`outcome-banner.tsx:596-609`), are capped (`manager.ts:337-351`) and have no before → after. |
| Herd meter with a below-minimum chip | partial | partial | no | The card shows a badge, not a meter, and has no below-minimum chip (`animals-desk.tsx:3046-3070`); `farmWelfare` exists (`livestock-welfare.ts:243-285`) but no frontend consumes it. |
| Standards explained in dollars | no | no | no | The 65/50/8% constants are engine values (`livestock-welfare.ts:21-27`); no screen turns them into dollars on a load. |
| A new herd reads "not scored" | partial | partial | no | A herd with no welfare record renders no badge at all (`animals-desk.tsx:3052-3054`), which is not the same as "not scored". |
| Empty state | no | no | no | No welfare empty state exists. |

## Gaps

- **The 50 and 65 thresholds are not drawn anywhere**, so the score is a number with a band name rather than two meaningful lines (`livestock-welfare.ts:21-27`, `:64-71`). The band flips at 65 but the multiplier is exactly 1.00 at 65: the 8% premium is gradual above it (`:74-90`), and the UI never shows the dollars.
- **The multiplier is on the herd card but no dollar value follows it**: neither the premium nor the penalty is shown on a load (`animals-desk.tsx:3063-3068`).
- **Care actions show no cost, expected gain range or cooldown** (`animal-care-wizard.tsx:30-92`; `season-plan.ts:240-339`). The care-due row prints the engine tool name in mono and withdrawal in raw ticks (`animals-desk.tsx:2254-2277`).
- **The processor welfare floor and welfare multiplier never reach a delivery preview** (`livestock-processing.ts:966-1024`, `:1133-1152`); a rejection on welfare grounds is discovered after the call.
- **A welfare rejection does not explain itself.** `reasons` is an array that the web layer drops (`manager.ts:337-351`), and `DELIVERY_WELFARE_BELOW_FLOOR` has no plain-language entry, so `explainCode` falls back to the code words "Delivery welfare below floor." (`language.ts:1064-1078`).
- **The sale preview and structured receipt carry no welfare line**, so the score is not connected to the price where the player decides (`sale-estimate.ts:36-144`; `action-dialog.tsx:1043-1109`).
- **`farmWelfare` and the farm average/below-standard count are not surfaced** (`livestock-welfare.ts:243-285`).
- **The welfare certification card is separate from the herd score** and does not explain the 65/50 bands (`certification-desk.tsx:295-407`).
- **A herd with no welfare record renders no badge** instead of "not scored" with the bands drawn (`animals-desk.tsx:3052-3054`).
- **The processor card has no minimum-standard stamp or list of lots that would be rejected today.**
- **The sale multiplier is not the herd you are looking at.** For product sales it is a head-weighted average over every welfare herd (`registry-livestock-sales.ts:1056-1073`), and for chicken meat the worst processed lot; the UI shows per-herd badges but never the aggregate that prices the sale.
- **Component scores have no scale or maximum.** "Welfare parts: space 20 · housing 12 · health 18" (`animals-desk.tsx:3091-3098`) tells the player nothing about whether 20 is good.
- **The band word can read as a moral verdict.** `cruel` is a band name (`livestock-welfare.ts:30-35`, `:64-71`) shown on a player's herd; the prompt asks for constructive, not preachy, feedback.

## Proposed UX

- **Welfare card** in the Farm desk's Needs-you column: big score, band name, trend arrow, a meter with markers labelled "penalty below 50" and "premium above 65", the top three factors helping or hurting, and the farm average when several herds exist.
- **Herd meter**: one bar per herd with score, band and a chip for animals below the minimum standard, plus `Inspect` and `Care` verbs.
- **Care drawer**: each care action as a row with its cost in money or chore hours, expected gain as a labelled range and its cooldown; unavailable rows say the cooldown in text.
- **Sale preview**: base price, welfare multiplier or penalty line, processor acceptance odds and net, with the 50/65 bands drawn on the same scale.
- **Processor card**: a minimum-standard stamp and the lots that would be rejected today, each with `Improve care` or `Hold` beside it.
- **Receipt**: score before → after, the factors that moved it, the welfare premium or penalty line with the base price, and `Care again` or `Sell another lot`.
- Primary flow: Welfare card → herd → Care → confirm with expected gain → score moves → Sell → preview with the welfare line → receipt.

## Data and server needs

- Project the per-herd welfare report and the farm aggregate into the herd and farm desks; the engine already returns score, band, premium multiplier, eligibility, components and issues (`livestock-welfare.ts:38-56`, `:243-285`; `observe-alerts.ts:4197-4216`).
- Publish the 50/65 thresholds and the 8% cap so meter labels come from the engine, not the UI (`livestock-welfare.ts:21-27`).
- Add the welfare multiplier and minimum-standard flag to `SaleableLotView` so the preview can print the same line settlement pays (`protocol.ts:1164-1196`).
- Project processor acceptance (welfare floor, price multiplier, reasons) into the delivery action and keep the reasons readable (`livestock-processing.ts:966-1024`; `manager.ts:337-351`).
- Project care-action cost, expected gain band and cooldown for the care drawer (`animal-care-wizard.tsx:30-92`).
- Persist welfare score history and receipts so the before → after and the cause can be shown.
- Publish the farm-level average and below-standard count from `farmWelfare` (`livestock-welfare.ts:243-285`).

## Accessibility

- Score bands use text and threshold markers, not red/green alone.
- The meter has a numeric label and a plain-language band name; its accessible name is the score with the band ("72, premium band").
- Money premiums are shown with the base price so the multiplier is understandable.
- Keyboard path: herd card → Welfare → Care → action → Confirm, with focus returned to the herd.
- Reduced motion disables animal mood animations; mood is also stated in text. The reduced-motion block exists (`global.css:216-224`).
- At 360 px the welfare meter and sale preview stack with no horizontal overflow, and care rows and steppers are 44 px. Shared buttons are 24-36 px today (`button.tsx:23-30`).
- Axe must be clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student owns animals, can read a herd card, and understands that a sale price can carry adjustments.
- **Likely misconception:** welfare is a pass/fail "happy animals" badge. It is a score with bands - premium above 65, penalty below 50 - plus a minimum standard for delivery.
- **First success:** improve one herd with a care action, watch the score cross into the premium band, and sell a load with the welfare premium on the receipt.
- **Teaching order:** score and bands → care actions → premium and penalty on a sale → the minimum standard at the processor → sustaining care across the season.
- **Safe practice:** a first-herd lesson with the three bands drawn, a care drawer with cost and expected gain, and a hold option before any penalized sale.

## Usability risks

- **Reading 50 as a target instead of a floor** - prevention: threshold markers labelled "penalty below 50" and "premium above 65"; recovery: the sale preview shows the exact penalty before selling.
- **Delivering an animal below the minimum standard** - prevention: a herd-meter chip and the processor card stamp; recovery: `Improve care` or `Hold until the score recovers`. Today the rejection reason is not shown.
- **Assuming a care action's effect is guaranteed** - prevention: expected gain shown as a range with the cooldown; recovery: score history shows what the last action actually did.
- **Trusting the premium as a flat bonus** - prevention: multiplier and base price shown together on preview and receipt; recovery: the band explanation states the dollars on a typical load.
- **A care action disabled by cooldown with no reason** - prevention: the row states the cooldown and its remaining time in text; recovery: another action or a wait is offered, with the expected gain.
- **A herd with no score read as zero** - prevention: a new herd shows "not scored" with the bands drawn, never 0 in the penalty band; recovery: the first inspection action sits on the herd card.
- **A unit read wrong** - prevention: withdrawal shows days, not ticks; every number carries its unit. `Withdrawal 120t` does not (`animals-desk.tsx:2254-2256`).

## Emotional experience and pacing

- **Before:** responsibility and affection for the herd.
- **During:** a care-taking rhythm with mild worry as the season changes.
- **After:** pride when the premium lands; constructive, not preachy, when the penalty hits.
- **Peak and ending:** the score crossing the premium line is the peak; the receipt with the welfare line is the ending. Remove guilt-tripping: name the cause and one action, and avoid the band word `cruel` on the player's own herd.

## Juice and feedback moments

- **Score crosses a band** (level 2): the meter passes the 65 marker and the band label flips; reduced motion: label and number change; sound: none.
- **Care action confirm** (level 1): the expected gain ghost-fills on the meter, then settles; reduced motion: instant update; sound: a soft barn ambience, opt-in (new cue; current cues are success/failure/milestone/click, `sfx.ts:4`).
- **Sale receipt welfare line** (level 2): the premium or penalty line reveals with the base price beside it; reduced motion: same; sound: none.
- **Animal mood** (level 1): mood animation on herd cards; reduced motion: a text mood label; sound: none.

## Open questions

- Is the 65/50 band framing motivating, or does it invite score-gaming at exactly 66?
- Do students understand the processor's minimum standard before their first rejection?
- Which care action do they try first, and does the drawer make the best one obvious?

## Acceptance criteria

- [ ] A player can see the welfare score, the 65 and 50 thresholds and the current band in plain language.
- [ ] Care actions show cost and expected score change before the player commits.
- [ ] A sale in the premium band shows the premium on the preview and the receipt.
- [ ] A sale in the penalty band shows the penalty on the preview and the receipt.
- [ ] An animal below the minimum standard cannot be delivered as normal, and the block explains why.
- [ ] Processor acceptance or rejection is shown before the load is sent.
- [ ] The score's top positive and negative factors are always inspectable.
- [ ] The result appears in the journal and inbox and links to the herd and the receipt.
- [ ] The score is always shown with its band name and the 50/65 thresholds; a herd with no score reads "not scored", never 0.
- [ ] Care actions show cost and expected gain as a labelled range before Confirm, and end in a receipt with the actual change and its factors.
- [ ] A sale preview shows the premium or penalty line and processor acceptance before Confirm, and the receipt repeats the same line.
- [ ] At 360 px the meter and sale preview do not overflow, care rows are 44 px, and axe is clean with the sale dialog open.
- [ ] A test names that an animal below the minimum standard cannot be delivered and the block shows the reason.

## Core dependencies (out of scope)

- Welfare scoring weights, the exact thresholds, premium and penalty multipliers and minimum-standard rules are engine calibration (`livestock-welfare.ts:21-90`).
- Care-action costs and effects are livestock-system rules.
- Processor acceptance policy comes from the processing system (`livestock-processing.ts:966-1024`).
- How welfare enters the sale price at each outlet is engine settlement; the UI only presents it.
