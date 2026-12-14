# Animal welfare premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/24-welfare-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the welfare score is real, derived per herd, projected into the observation and priced into every livestock sale, and a `get_welfare_report` tool exists. But the dashboard buries it behind health, shows no thresholds, no premium or penalty line, no care economics and no processor minimum-standard warning.

## What the prompt asks for

- A Welfare card in the farm state column: big score, band, trend, threshold markers at 50 and 65, and the top three factors helping or hurting.
- A per-herd meter with band and a chip for animals below the minimum standard.
- A care drawer where each action shows cost, expected score gain and cooldown.
- A sale preview with base price, welfare multiplier or penalty, processor acceptance odds and net.
- A processor card with a minimum-standard stamp and the lots that would be rejected today.
- A standards view explaining the 65 premium, the 50 penalty floor and the delivery minimum in plain language.
- Warnings when a penalty band starts, when a lot is below the minimum, and when acceptance drops.
- A teaching hover that turns the score into dollars on a typical load.
- A welfare drop that always names its cause with one recommended action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare card with score, band, trend, 50/65 markers, top factors | no | no | no | The right column holds Hud, Workforce, Suggestions, Objectives, Achievements and Journal only (`islands/GameScreen.tsx:924-1008`); no welfare card exists. |
| Per-herd welfare meter and below-minimum chip | no | no | no | `HerdTile.welfareBand` is parsed (`game/view-model.ts:175-215`) but the farm board never renders it (`components/game/farm-board.tsx:102-115`); the herd page's condition band prefers health and only falls back to welfare (`game/herd-plan.ts:486-521`). |
| Care drawer with cost, expected gain, cooldown | partial | partial | partial | Husbandry actions exist (feed, water, bedding, clean, vaccinate, deworm, shear, inspect, vet, dispose - `tools/registry/animal-care.ts:339-360`; `game/action-catalog.ts:354-390`) with real costs and care cooldowns, but no welfare gain preview or cooldown display. |
| Sale preview with welfare multiplier or penalty and net | no | no | no | `SaleableLotView` has no welfare field (`_elysia/app/src/protocol.ts:646-673`); the preview ticket is base/haircut/net (`game/sale-estimate.ts:14-44`). The multiplier is applied at settlement (`tools/livestock/registry-livestock-sales.ts:1068-1085,1238-1241`). |
| Processor minimum-standard stamp and today's rejections | no | no | no | The acceptance gate and welfare floor are engine-only (`engine/livestock-processing.ts:481,931-1015`); no processor card exists in the frontend. |
| Standards view in plain language | no | no | no | Constants exist (`engine/livestock-welfare.ts:24-35`; `engine/livestock-constants.ts:7`), but the glossary has no welfare entry - only a generic "Premium" (`game/glossary.ts:260-265`). |
| Warnings: penalty band, below minimum, acceptance drop | no | no | no | No welfare alert is surfaced; the herd observation carries score, band, multiplier and eligibility (`engine/observe-alerts.ts:3648-3653`) but nothing consumes them as a warning. |
| Teaching hover: band in dollars | no | no | no | No surface shows the welfare band at all. |
| Cause naming with one recommended action | partial | partial | partial | `WelfareReport.issues` is returned by the tool (`livestock-welfare.ts:41-60`; `animal-care.ts:872-900`), but the UI never displays it. |
| Read the welfare report | yes | yes | yes | `Read the welfare report` (`action-catalog.ts:734-739`) over `get_welfare_report` (`animal-care.ts:858-904`). |
| Farm-level average and below-standard count | partial | partial | partial | Computed in `farmWelfare` (`livestock-welfare.ts:243-286`) and returned by the tool; not persisted as a card.
| Empty state | no | n/a | n/a | No welfare surface exists to carry "No livestock yet".

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- The score is projected but hidden: `welfare` reaches the herd observation (`engine/observe-views.ts:3463`; `engine/observe-alerts.ts:3648-3653`) and the tile parser keeps only the band (`view-model.ts:175-215`), which no component renders (`farm-board.tsx:102-115`). Health always wins in the herd page (`herd-plan.ts:486-496`).
- The thresholds are invisible. 65 (premium floor), 50 (minimum standard and premium floor of the penalty curve) and 8% (max premium) are engine constants (`livestock-welfare.ts:24-35`) with no UI, and the glossary does not define them (`glossary.ts` has no welfare topic).
- The premium/penalty never appears before a sale, and the settled multiplier is not itemized after one. The result data carries `welfareScore` and `welfareMultiplier` (`registry-livestock-sales.ts:1637`), but the outcome banner shows only code and message (`components/game/outcome-banner.tsx:194-240`).
- Processor acceptance - weight, welfare floor, quarantine, withdrawal, capacity - is decided in the engine (`livestock-processing.ts:931-1015`) and never previewed, so a below-standard load is a surprise rejection.
- Care actions are generic husbandry forms: the player pays a cost but sees no expected welfare gain, no cooldown and no history of what the last action did.
- No herd meter, no chip for animals below the minimum, no farm-level average card.
- The welfare report tool returns rich data - components, issues, procedure and facility scores - that the dashboard drops.
- No trend or history exists, so the player cannot see whether bedding and feed are moving the score.
- Mood is not represented at all; the herd tiles show heat, bedding and withdrawal alerts but no welfare expression (`farm-board.tsx:102-115`).

## Proposed UX

- **Welfare card** in the right column: a score dial with the band word, a trend arrow over the last readings, tick markers labelled "penalty below 50" and "premium above 65", and three factor rows (`+ bedding`, `- crowding`, `- dirty pen`) each linking to a care action.
- **Herd welfare meter** on the herd page: score, band, a below-minimum chip when `eligible` is false, and a `Care` button that opens the drawer.
- **Care drawer**: one row per action with cost, expected gain as a range (not a promise), cooldown and last-result history; the best action for this herd is sorted first with a reason.
- **Sale preview**: base price, welfare line (`+3.2% premium` or `-4.1% penalty`), processor acceptance chip (accepted / likely rejected / rejected) and net; every line labelled `estimate` until settlement.
- **Processor card**: a minimum-standard stamp, today's capacity, and a list of lots that would be rejected today with the reason and a fix link.
- **Standards panel**: three plain sentences - "Above 65 earns up to +8%. Below 50 loses value and can be refused at delivery. Below the minimum standard an animal cannot be delivered as normal."
- **Penalty/acceptance warnings** in the journal and inbox, with one recommended action.
- **Empty state**: "No livestock yet. Welfare pricing starts when you have animals to sell."

Primary flow: welfare card → herd meter → care drawer → preview gain and cost → confirm → score moves → sell with the welfare line previewed → receipt line → sustain across the season.

## Data and server needs

- Keep the existing herd welfare projection (`observe-views.ts:3463`, `observe-alerts.ts:3648-3653`) and add a farm-level aggregate card slice from `farmWelfare` (`livestock-welfare.ts:243-286`).
- Add the welfare multiplier and minimum-standard flag to the sale quote projection for every livestock product (`registry-livestock-sales.ts:1068-1085`), so preview and receipt share one source.
- Project processor acceptance inputs and the result (reasons, next slot) into a processor desk slice (`livestock-processing.ts:62-176,931-1015`).
- Expose each care action's welfare effect and cooldown from the care/husbandry helpers (`engine/care.ts`; `animal-care.ts:339-360`) rather than re-deriving in the client.
- Publish the threshold constants and band labels as named fields, not raw multipliers.
- Add a welfare glossary entry and surface `issues` as cause lines.

## Accessibility

- Bands use text and threshold markers, never red/green alone; the band word is always present.
- The meter has a numeric label and a plain-language band name, with `aria-valuetext` on the progress element.
- Money premiums are shown with the base price so the multiplier is understandable.
- Care rows are a real table/list with keyboard order; the expected gain is announced when it changes.
- Reduced motion disables animal mood animations; mood is also stated in text.
- The processor stamp states its result in words in addition to the icon.

## Player mental model and learnability

- **Prerequisites:** the student owns animals, can read a herd card, and understands that a sale price can carry adjustments.
- **Likely misconception:** welfare is a pass/fail "happy animals" badge. It is a score with bands - premium above 65, penalty below 50 - plus a minimum standard for delivery.
- **First success:** improve one herd with a care action, watch the score cross into the premium band, and sell a load with the welfare line on the receipt.
- **Teaching order:** score and bands → care actions → premium and penalty on a sale → the minimum standard at the processor → sustaining care across the season.
- **Safe practice:** a first-herd lesson with the bands drawn, a care drawer that shows cost and expected gain, and a hold option before any penalised sale.

## Usability risks

- **Reading 50 as a target instead of a floor** - prevention: markers labelled "penalty below 50" and "premium above 65"; recovery: the sale preview shows the exact penalty before selling.
- **Delivering an animal below the minimum standard** - prevention: a herd chip and the processor stamp; recovery: `Improve care` or `Hold until the score recovers`.
- **Assuming a care action's effect is guaranteed** - prevention: expected gain as a range with the cooldown; recovery: score history shows what the last action actually did.
- **Trust risk - the premium is treated as a flat bonus** - prevention: multiplier and base price together on preview and receipt; recovery: the band explanation states the dollars on a typical load.

## Emotional experience and pacing

- **Before:** responsibility and affection for the herd.
- **During:** a care-taking rhythm with mild worry as the season changes.
- **After:** pride when the premium lands; constructive, not preachy, when the penalty hits.
- **Peak and ending:** the score crossing the premium line is the peak; the receipt with the welfare line is the ending. Remove guilt-tripping - name the cause and one action.

## Juice and feedback moments

- **Score crosses a band** (level 2): the meter passes the 65 marker and the band label flips; reduced motion: label and number change; sound: none.
- **Care action confirm** (level 1): the expected gain ghost-fills on the meter, then settles; reduced motion: instant update; sound: soft barn ambience, opt-in.
- **Sale receipt welfare line** (level 2): the premium or penalty line reveals with the base price beside it; reduced motion: same; sound: none.
- **Animal mood** (level 1): mood on herd cards; reduced motion: a text mood label; sound: none.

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

## Core dependencies (out of scope)

- Welfare scoring weights, the exact thresholds, premium and penalty multipliers and minimum-standard rules are engine calibration.
- Care-action costs and effects are livestock-system rules.
- Processor acceptance policy comes from the processing system.
- A welfare trend history would need persisted score readings.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The score is projected but hidden: `welfare` reaches the herd observation (`engine/observe-views.ts:3463`; `engine/observe-alerts.ts:3648-3653`) and the tile parser keeps only the band (`view-model.ts:175-215`), which no component renders (`farm-board.tsx:102-115`). Health always wins in the herd page (`herd-plan.ts:486-496`).
  - The thresholds are invisible. 65 (premium floor), 50 (minimum standard and premium floor of the penalty curve) and 8% (max premium) are engine constants (`livestock-welfare.ts:24-35`) with no UI, and the glossary does not define them (`glossary.ts` has no welfare topic).
  - The premium/penalty never appears before a sale, and the settled multiplier is not itemized after one. The result data carries `welfareScore` and `welfareMultiplier` (`registry-livestock-sales.ts:1637`), but the outcome banner shows only code and message (`components/game/outcome-banner.tsx:194-240`).
  - Processor acceptance - weight, welfare floor, quarantine, withdrawal, capacity - is decided in the engine (`livestock-processing.ts:931-1015`) and never previewed, so a below-standard load is a surprise rejection.
  - Care actions are generic husbandry forms: the player pays a cost but sees no expected welfare gain, no cooldown and no history of what the last action did.
  - No herd meter, no chip for animals below the minimum, no farm-level average card.
  - The welfare report tool returns rich data - components, issues, procedure and facility scores - that the dashboard drops.
  - No trend or history exists, so the player cannot see whether bedding and feed are moving the score.
  - Mood is not represented at all; the herd tiles show heat, bedding and withdrawal alerts but no welfare expression (`farm-board.tsx:102-115`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
