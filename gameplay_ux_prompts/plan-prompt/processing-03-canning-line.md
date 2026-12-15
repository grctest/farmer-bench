# Canning line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-03-canning-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are filling jars. The canning line is the steady, forgiving business: cheap to build at $32,000, it keeps 90% of the input, and a sealed jar lasts 365 days. It will not make you rich at $12 a kilogram, but it turns gluts into storable goods. The fantasy is being the practical farm processor who wastes almost nothing.

## Goals

- Make canning the approachable first processing line: modest capital, high yield, long shelf life.
- Show 90% yield and 365-day shelf life as the reasons to choose it.
- Keep the $12/kg price honest and market-set.
- Let the player batch real raw lots and inspect outputs.
- Make the raw-quality carry-through visible even though the price is lower.
- Warn that even a 365-day shelf life is a clock, not forever.
- Keep failures specific and recoverable.

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build canning line" chore; Holdings -> Canning line card; Inbox "Jars aging - 30 days to expiry" (rare); suggestion "Turn this harvest glut into canned goods"; sale card.
- **Manual:** More Tools -> Value-added processing; batch form; status; sale; ledger.
- **AI cockpit:** capacity, batch queue, shelf-life countdown, spoilage risk, sale gate, NAV.

## Core loop

1. **Build** after reading the modest capital and the high yield.
2. **Pick** a raw lot, ideally a surplus or low-grade one.
3. **Preview** input -> 90% output, shelf life and value.
4. **Run** and inspect the canned lot.
5. **Store** without panic - the shelf is long.
6. **Sell** at $12/kg or hold for demand.
7. **Reconcile** and repeat across the year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop / More Tools | Line type | $32,000 charged; structure |
| Inspect | Holdings -> Canning line | - | 240 kg/day, 90% yield, 365-day shelf, $12/kg |
| Start batch | Line card -> Process | Raw lot, kg | Canned lot minted |
| Inspect | Lot -> Details | - | kg, grade, age, shelf left, value |
| Sell | Lot / Market | Lot, kg | Cash at market price |
| Hold | Lot -> Hold | - | Ages slowly |
| Status | Line card | - | Capacity, batches, next action |
| Set batch kg | Batch dialog -> kg | Whole kg, 1 to min(240 kg/day, lot kg), default the largest valid batch | In kg -> 90% out kg, 365-day shelf and estimated gross preview live |
- **Picker over id:** raw lots are listed with grade and value so a surplus lot is recognisable; outlets are a labelled list; no lot id is typed.

## Screens and panels

- **Shop card:** "$32,000. 240 kg/day. Keeps about 90% of the input. Jars last a year. Sells near $12/kg - a steady, low-waste line."
- **Build confirm:** capital, included assets and placement.
- **Line card:** capacity, batches, stock age, days to expiry, next action.
- **Batch dialog:** raw-lot picker; kg slider; preview "1,000 kg -> 900 kg canned, 365-day shelf, est. $10,800 gross".
- **Lot inspector** and **sale panel** with read-only price.
- **Empty state:** "No raw lots - harvest something first."

## Feedback and consequences

- **Before build:** capital, yield and expected value.
- **Before batch:** in/out kg, shelf life, estimated gross.
- **After:** lot id, journal, any cost.
- **Aging:** gentle amber at 45 days, red at 10 - the long shelf should still be honest.
- **Spoilage:** rare but reported clearly if it happens.
- **Sale:** $12/kg read-only; gate explained.
- **NAV:** counted once.
- **Receipt:** the batch and sale end in-dialog with the settled lines - "1,000 kg -> 900 kg canned, shelf 365 days" then "$12/kg x 900 kg = $10,800, no gate" - with "Jar another" and "Done".
- **Deal line:** Review repeats the yield and shelf beside the price - "900 kg jars - 1 year shelf - est. $10,800" - so the long hold is a visible choice, not an implied default.

## Progression and unlocks

- The recommended first processing line; unlocks with a harvest surplus.
- Tutorial: build -> batch -> sell.
- Later: use canning to smooth seasonal cash, compare with freezing, and keep stock through winter.
- Shares the six-line cap.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No cash | "The line costs $32,000; you have $18,000." | Save, borrow or sell |
| Line cap | "Six processing lines already." | Retire or upgrade |
| No raw lot | "No valid raw lot." | Harvest or buy |
| Over capacity | "Batch exceeds 240 kg/day." | Reduce or split |
| Stale | "Past shelf life - value is mostly gone." | Salvage |
| Lien-blocked | "Release the lien first." | Repay or substitute |
| Duplicate | "Already processed - no double mint." | Inspect lot |
| Caller price | No price field | Read-only |

## Workers and automation

- Processing crew affects throughput.
- Optional duty: "Keep one batch running when idle" with preview.
- No auto-sell; the player chooses when to release stock.

## Accessibility and comfort

- Keyboard path build -> batch -> sell.
- Shelf-life text plus bar.
- Units: kg, $/kg, $, days.
- Numeric field plus slider.
- Reduced motion; screen-reader labels.
- At 360 px the shop card, batch dialog and sale panel stack without horizontal overflow, and the 365-day bar keeps its text.
- 44 px targets on the slider steps; axe clean with the dialog open; the expiry text is announced, not only drawn.

## Player mental model and learnability

- **Prerequisites:** the student has a harvested raw lot and can read a capacity number.
- **Likely misconception:** a long shelf life means no clock. The line card keeps the expiry countdown visible with gentle aging thresholds even at 365 days.
- **First success:** build the $32,000 line, run one batch of a surplus lot, and sell the canned goods.
- **Teaching order:** the modest capital and high yield, batching, the long shelf, selling, then using canning to smooth seasonal cash.
- **Safe practice:** a duplicate batch is refused without a double mint, and a refused sale keeps the lot.

## Usability risks

- **Feeding the line a premium lot** - prevention: the lot picker shows grade and value so a surplus or low-grade lot is recognizable; recovery: the preview shows the estimated gross before running.
- **Ignoring the expiry because it is far away** - prevention: amber at 45 days, red at 10; recovery: spoilage is reported with kg and value if it happens.
- **Over-capacity batches** - prevention: the slider is capped at 240 kg/day; recovery: reduce or split.
- **Expecting a better price than $12/kg** - prevention: the read-only price is on the Shop card and sale panel; recovery: hold-versus-sell shows the trade-off.
- **A premium lot fed by accident** - prevention: the picker sorts surplus and low-grade first and shows the value forgone for a premium lot; recovery: the batch can be cancelled before running.
- **A far-off expiry read as "no clock"** - prevention: the line card keeps "days to expiry" visible with amber at 45 days; recovery: a stale lot offers salvage.

## Emotional experience and pacing

- **Before:** pragmatism - a glut to turn into something storable.
- **During:** easy rhythm - batch, store, no panic.
- **After:** satisfaction at almost no waste and stock that waits for demand.
- **Peak and ending:** the first sealed jar lot is the peak; a winter sale from stock is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the canned lot mints with its id and 90% output; reduced motion: static; sound: none.
- **Sale** (level 2): proceeds post once and the ledger settles; reduced motion: final figures; sound: register, opt-in.

## Open questions

- Does a 365-day shelf teach anything if the run is 365 days?
- Is $12/kg low enough that students prefer freezing, and is that the intended lesson?
- Should canning be the default first processing line in the tutorial?

## Acceptance criteria

- [ ] A student can build, batch and sell canned goods without JSON.
- [ ] 90% yield and 365-day shelf are visible before commitment.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported even on the long clock.
- [ ] Quality carries into the finished lot.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] No lot id, tool name or JSON appears on the shop card, batch dialog or receipt.
- [ ] Batch kg is bounded (1 to 240 kg/day and the lot) and defaulted; kg, $/kg and days are labelled.
- [ ] The Review step shows 90% output, shelf life and estimated gross before running; the receipt settles the sale.
- [ ] A premium lot shows its forgone value before batching; a 365-day lot still shows days to expiry.
- [ ] At 360 px no overflow, axe clean with the dialog open; a test names the 90% yield and the expiry warning.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
