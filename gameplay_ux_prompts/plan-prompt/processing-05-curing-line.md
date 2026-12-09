# Curing line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-05-curing-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are running the curing shed: slow air, careful timing, small lots. At 90 kg a day it is the least hurried line on the farm, but $30 a kilogram rewards patience and quality. The fantasy is craft - the premium product that takes time and rewards a grower who does not rush.

## Goals

- Make curing feel deliberate: small throughput, 72% yield, 90-day shelf life, premium price.
- Show the $68,000 capital honestly against the slow payback.
- Let the player inspect quality development, not just kilograms.
- Keep the $30/kg price market-set and consistent.
- Make a stale or badly timed lot visible and recoverable.
- Encourage choosing curing for the right raw lots (quality over volume).

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build curing line" chore; Holdings -> Curing line card; Inbox "Curing batch ready" / "Stock nearing expiry"; suggestion "This premium lot suits curing"; sale card.
- **Manual:** More Tools -> Value-added processing; batch form; status; sale; ledger.
- **AI cockpit:** capacity, batch age, quality curve, shelf-life countdown, spoilage risk, sale gate, NAV.

## Core loop

1. **Build** after reading capital, throughput and value.
2. **Pick** a high-quality raw lot rather than a bulk one.
3. **Preview** the small output and the premium value.
4. **Run** and inspect the cured lot.
5. **Watch** the 90-day shelf and quality.
6. **Sell** at $30/kg.
7. **Reconcile** and decide whether the slow line earns its space.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop / More Tools | Line type | $68,000 charged; structure |
| Inspect | Holdings -> Curing line | - | 90 kg/day, 72% yield, 90-day shelf, $30/kg |
| Start batch | Line card -> Process | Raw lot, kg | Cured lot minted |
| Inspect | Lot -> Details | - | kg, grade, age, shelf left, value |
| Sell | Lot / Market | Lot, kg | Cash at market price |
| Hold | Lot -> Hold | - | Ages |
| Status | Line card | - | Capacity, batches, next action |

## Screens and panels

- **Shop card:** "$68,000. 90 kg/day. Keeps about 72%. 90-day shelf. Sells near $30/kg - a small-batch premium line."
- **Build confirm:** capital, included assets, placement and a payback caution.
- **Line card:** capacity, batches, stock age, days to expiry, next action.
- **Batch dialog:** raw-lot picker showing quality, kg slider, preview "500 kg -> 360 kg cured, 90-day shelf, est. $10,800 gross".
- **Lot inspector:** source, made-on, age, shelf left, kg, grade, value.
- **Sale panel** with read-only price.
- **Empty state:** "No suitable raw lots - curing rewards quality."

## Feedback and consequences

- **Before build:** capital, throughput, yield and expected value.
- **Before batch:** in/out kg, quality carried, shelf life, estimated gross.
- **After:** lot id, journal, any cost.
- **Aging:** amber at 20 days, red at 5.
- **Spoilage:** kg and value lost, never silent.
- **Sale:** $30/kg read-only; gate explained.
- **NAV:** once.

## Progression and unlocks

- Unlocks with capital and a quality raw crop.
- Tutorial: build -> first premium batch -> sell.
- Later: achieve a premium margin, keep spoilage at zero for a season, and compare curing with freezing on the same raw lot.
- Shares the six-line cap.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No cash | "The line costs $68,000; you have $50,000." | Save, borrow or sell |
| Line cap | "Six processing lines already." | Retire or upgrade |
| No raw lot | "No valid raw lot." | Harvest or buy |
| Over capacity | "Batch exceeds 90 kg/day." | Reduce or split |
| Stale | "Past shelf life - value mostly gone." | Salvage |
| Lien-blocked | "Release the lien first." | Repay or substitute |
| Duplicate | "Already processed - no double mint." | Inspect lot |
| Caller price | No price field | Read-only |

## Workers and automation

- Processing crew affects throughput.
- Optional duty: "Run a curing batch when a premium lot is available" with a quality floor and preview.
- No auto-sell.

## Accessibility and comfort

- Keyboard path build -> batch -> sell.
- Aging text plus bar.
- Units: kg, kg/day, $/kg, $, days.
- Numeric field plus slider.
- Reduced motion; screen-reader labels.

## Player mental model and learnability

- **Prerequisites:** the student can read a raw lot (crop, kg, quality, age) and understands that processing turns one lot into another.
- **Likely misconception:** more kilograms in means more money out. The line keeps only 72%, so 500 kg becomes 360 kg; the batch preview must show in/out kg beside the premium value.
- **First success:** run one premium raw lot through the curing line and sell the cured lot at $30/kg with the gross shown on the ticket.
- **Teaching order:** what quality means, the 72% yield, the 90-day shelf, the premium price, then spoilage timing.
- **Safe practice:** the first batch can be small, the batch dialog previews the output before commit, and the line card shows the 90-day clock without penalty until the player sells.

## Usability risks

- **Feeding the line a bulk lot** - prevention: the raw-lot picker sorts by quality and marks premium lots as "suits curing"; recovery: cancel before commit and show the gross the premium lot would have earned.
- **Missing the 90-day shelf** - prevention: days-to-expiry on every lot card, amber at 20 days and red at 5; recovery: a salvage sale that reports the kg and value lost, never a silent disappearance.
- **Expecting the $68,000 line to pay back fast** - prevention: the build confirm states the payback caution from 90 kg/day x $30/kg; recovery: the line card keeps cumulative margin beside the capital spent.
- **Trusting the estimated gross as final** - prevention: label the batch preview "estimate"; recovery: the sale ticket reconciles estimate and actual.

## Emotional experience and pacing

- **Before:** patient, craft-minded curiosity - which lot deserves the slow line?
- **During:** deliberate and calm; the small batch makes each choice feel considered.
- **After:** pride when the premium ticket prints; a mild, honest sting when a lot spoils.
- **Peak and ending:** selling the first premium lot is the peak; the season's margin review - did the slow line earn its space? - is the ending. Remove spreadsheet anxiety from the comparison.

## Juice and feedback moments

- **Batch start** (level 2): the curing shed closes over the lot, the batch card fills, and the quality meter holds steady; reduced motion: instant status change; sound: soft fan hum, opt-in.
- **Premium sale** (level 3): the $30/kg ticket counts to the exact value with the premium delta against a commodity lot; reduced motion: final numbers with a highlight; sound: cash chime, opt-in.
- **Shelf-life warning** (level 1): the lot's expiry band turns amber at 20 days; reduced motion: same static text and colour; sound: none.

## Open questions

- Is a $30/kg premium enough for a student to feel the quality-over-volume trade without a spreadsheet?
- Should the curing line show quality developing during the batch, or only at the end?
- What makes a student choose curing over freezing for the same raw lot?

## Acceptance criteria

- [ ] A student can build, batch and sell cured goods without JSON.
- [ ] 72% yield, 90 kg/day, 90-day shelf and $30/kg are visible before commitment.
- [ ] The line's slow payback is shown honestly.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Quality development during curing, spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
