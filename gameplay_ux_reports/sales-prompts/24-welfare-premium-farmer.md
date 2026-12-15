# Animal welfare premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/24-welfare-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - each herd tile shows its welfare band, score and price multiplier plus the component scores and concerns, the engine computes per-herd and farm welfare with a 65 premium floor, a 50 minimum standard and an 8% maximum premium, processor delivery enforces a welfare floor with a price multiplier, and the Certification desk carries a welfare certification card. But there is no Welfare card with the 50/65 thresholds drawn, no care drawer showing cost and expected gain, no welfare line on the sale preview or receipt, and no processor minimum-standard stamp before the load is sent.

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
| Score with band, thresholds and trend | partial | partial | no | The herd tile shows `Welfare {band} {score} · ×{multiplier}` (`animals-desk.tsx:2961-2980`) and the readout parses band, score and multiplier (`herd-plan.ts:1661-1710`); the 50/65 markers are not drawn. |
| Top positive and negative factors | partial | partial | no | Component values and issues print as text (`animals-desk.tsx:3002-3025`) from the engine's space/housing/health/bedding/SCC/care/procedure/facility scores (`livestock-welfare.ts:96-230`). |
| Care actions with cost and expected gain | partial | partial | no | Care due items show day, bedding age and headroom (`animals-desk.tsx:2135-2175`); the care wizard picks a herd and an operation but shows no cost or expected score change (`animal-care-wizard.tsx:11-162`). |
| Premium or penalty on the sale preview | no | no | no | No sale surface reads welfare (`sale-estimate.ts:24-120`; `market-desk.tsx:952-1030`); the multiplier exists only on the herd tile. |
| Minimum standard enforced and explained | partial | partial | no | The engine marks `meetsMinimumStandard` and the processor gate rejects below the floor (`livestock-welfare.ts:41-58`; `livestock-processing.ts:1000-1010`); the block is not explained on a herd card. |
| Processor acceptance shown before sending | no | no | no | Acceptance reasons and the welfare price multiplier are computed (`livestock-processing.ts:1000-1030`) but no delivery screen shows them. |
| Receipt with welfare line and before → after | partial | partial | partial | The sale result prints flat details (`outcome-banner.tsx:596-607`); there is no welfare line or score change. |
| Herd meter with a below-minimum chip | partial | partial | no | The tile is a badge, not a meter, and has no below-minimum chip (`animals-desk.tsx:2961-2980`); farm aggregation exists (`livestock-welfare.ts:243-285`) but is not surfaced. |
| Standards explained in dollars | no | no | no | The 65/50/8% constants are engine values (`livestock-welfare.ts:24-30`); no screen turns them into dollars on a typical load. |
| A new herd reads "not scored" | partial | partial | no | A herd with no welfare record renders no badge at all (`animals-desk.tsx:2961-2963`), which is not the same as "not scored". |
| Empty state | no | no | no | No welfare empty state exists. |

## Gaps

- The 50 and 65 thresholds are not drawn anywhere, so the score is a number with a vague band rather than two meaningful lines (`livestock-welfare.ts:24-30`, `:67-95`).
- The multiplier is on the herd tile but no dollar value follows it: neither the premium nor the penalty is shown on a load.
- Care actions show no cost, expected gain range or cooldown, although the prompt's care drawer depends on them (`animal-care-wizard.tsx:11-162`).
- The processor welfare floor and welfare multiplier (`livestock-processing.ts:1000-1030`, `:1138`) never reach a delivery preview; a rejection on welfare grounds is discovered after the truck leaves.
- The sale preview and receipt carry no welfare line, so the score is not connected to the price in the player's view.
- `farmWelfare` and `farmMeetsWelfareStandard` (`livestock-welfare.ts:243-295`) are not shown as a farm-level card or meter.
- The welfare certification card exists (`certification-desk.tsx:294-355`) but is separate from the herd score and does not explain the 65/50 bands.
- A herd with no welfare record renders no badge (`animals-desk.tsx:2961-2963`) instead of "not scored" with the bands drawn.
- The processor card has no minimum-standard stamp or list of lots that would be rejected today.

## Proposed UX

- **Welfare card** in the Farm desk's Needs-you column: big score, band name, trend arrow, a meter with markers labelled "penalty below 50" and "premium above 65", the top three factors helping or hurting, and the farm average when several herds exist.
- **Herd meter**: one bar per herd with score, band and a chip for animals below the minimum standard, plus `Inspect` and `Care` verbs.
- **Care drawer**: each care action as a row with its cost in money or chore hours, expected gain as a labelled range and its cooldown; unavailable rows say the cooldown in text.
- **Sale preview**: base price, welfare multiplier or penalty line, processor acceptance odds and net, with the 50/65 bands drawn on the same scale.
- **Processor card**: a minimum-standard stamp and the lots that would be rejected today, each with `Improve care` or `Hold` beside it.
- **Receipt**: score before → after, the factors that moved it, the welfare premium or penalty line with the base price, and `Care again` or `Sell another lot`.
- Primary flow: Welfare card → herd → Care → confirm with expected gain → score moves → Sell → preview with the welfare line → receipt.

## Data and server needs

- Project the per-herd welfare report and the farm aggregate into the herd and farm desks; the engine already returns score, band, premium multiplier, eligibility, components and issues (`livestock-welfare.ts:96-230`, `:243-285`; `observe-views.ts:4082`).
- Publish the 50/65 thresholds and the 8% cap so the meter labels come from the engine, not the UI (`livestock-welfare.ts:24-30`).
- Add the welfare multiplier and minimum-standard flag to `SaleableLotView` so the preview can print the same line settlement pays (`protocol.ts:1060`).
- Project processor acceptance (welfare floor, price multiplier, reasons) into the delivery action (`livestock-processing.ts:1000-1030`).
- Project care-action cost, expected gain band and cooldown for the care drawer (`animal-care-wizard.tsx:11-162`).
- Persist welfare score history and receipts so the before → after and the cause can be shown.
- Publish the farm-level average and below-standard count from `farmWelfare` (`livestock-welfare.ts:243-285`).

## Accessibility

- Score bands use text and threshold markers, not red/green alone.
- The meter has a numeric label and a plain-language band name; its accessible name is the score with the band ("72, premium band").
- Money premiums are shown with the base price so the multiplier is understandable.
- Keyboard path: herd card → Welfare → Care → action → Confirm, with focus returned to the herd.
- Reduced motion disables animal mood animations; mood is also stated in text.
- At 360 px the welfare meter and sale preview stack with no horizontal overflow, and care rows and steppers are 44 px.
- Axe must be clean with the sale dialog open.

## Player mental model and learnability

- **Prerequisites:** the student owns animals, can read a herd card, and understands that a sale price can carry adjustments.
- **Likely misconception:** welfare is a pass/fail "happy animals" badge. It is a score with bands - premium above 65, penalty below 50 - plus a minimum standard for delivery.
- **First success:** improve one herd with a care action, watch the score cross into the premium band, and sell a load with the welfare premium on the receipt.
- **Teaching order:** score and bands → care actions → premium and penalty on a sale → the minimum standard at the processor → sustaining care across the season.
- **Safe practice:** a first-herd lesson with the three bands drawn, a care drawer with cost and expected gain, and a hold option before any penalized sale.

## Usability risks

- **Reading 50 as a target instead of a floor** - prevention: threshold markers labelled "penalty below 50" and "premium above 65"; recovery: the sale preview shows the exact penalty before selling.
- **Delivering an animal below the minimum standard** - prevention: a herd-meter chip and the processor card stamp; recovery: `Improve care` or `Hold until the score recovers`.
- **Assuming a care action's effect is guaranteed** - prevention: expected gain shown as a range with the cooldown; recovery: score history shows what the last action actually did.
- **Trusting the premium as a flat bonus** - prevention: multiplier and base price shown together on preview and receipt; recovery: the band explanation states the dollars on a typical load.
- **A care action disabled by cooldown with no reason** - prevention: the row states the cooldown and its remaining time in text; recovery: another action or a wait is offered, with the expected gain.
- **A herd with no score read as zero** - prevention: a new herd shows "not scored" with the bands drawn, never 0 in the penalty band; recovery: the first inspection action sits on the herd card.

## Emotional experience and pacing

- **Before:** responsibility and affection for the herd.
- **During:** a care-taking rhythm with mild worry as the season changes.
- **After:** pride when the premium lands; constructive, not preachy, when the penalty hits.
- **Peak and ending:** the score crossing the premium line is the peak; the receipt with the welfare line is the ending. Remove guilt-tripping: name the cause and one action.

## Juice and feedback moments

- **Score crosses a band** (level 2): the meter passes the 65 marker and the band label flips; reduced motion: label and number change; sound: none.
- **Care action confirm** (level 1): the expected gain ghost-fills on the meter, then settles; reduced motion: instant update; sound: soft barn ambience, opt-in.
- **Sale receipt welfare line** (level 2): the premium or penalty line reveals with the base price beside it; reduced motion: same; sound: none.
- **Animal mood** (level 1): mood animation on herd cards; reduced motion: a text mood label; sound: none.

## Open questions

- Is the 65/50 framing motivating, or does it invite score-gaming at exactly 66?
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

- Welfare scoring weights, the exact thresholds, premium and penalty multipliers and minimum-standard rules are engine calibration (`livestock-welfare.ts:24-30`, `:67-95`).
- Care-action costs and effects are livestock-system rules.
- Processor acceptance policy comes from the processing system (`livestock-processing.ts:1000-1030`).
- How welfare enters the sale price at each outlet is engine settlement; the UI only presents it.
