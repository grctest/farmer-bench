# Cheese processing line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-01-cheese-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are turning the farm's milk into wheels of cheese. It is the big bet of your operation: $90,000 for a creamery, a slow 11% yield, but $85 a kilogram at the end. The fantasy is owning a real value-added business - sourcing raw milk, running batches, watching the aging clock, and deciding when to sell a scarce, valuable product.

## Goals

- Make the cheese line a clear, exciting capital decision with an honest payback picture.
- Make the batch real: a raw lot goes in, a processed lot comes out, and the player can inspect it.
- Make the 60-day shelf life a visible clock, not a surprise.
- Make the $85/kg sale price feel market-set and trustworthy - the player never types a price.
- Teach that raw quality carries into the finished lot.
- Make a bad batch, a stale lot or a blocked sale recoverable.

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build cheese line" plan-queue chore; Holdings -> Cheese line card; Inbox "Cheese is aging - 12 days left"; suggestion "You have milk and idle capacity"; sale card.
- **Manual:** More Tools -> Value-added processing; build form; batch form with a raw-lot entity picker; line status; finished-goods sale; ledger.
- **AI cockpit:** line capacity, batch queue, input/output lots, shelf-life countdown, spoilage risk, sale gate and NAV contribution.

## Core loop

1. **Decide** to build the line and see the $90,000 cost and the economics.
2. **Build** with a confirmation that shows capital, throughput and payback estimate.
3. **Pick** a raw milk lot for a batch.
4. **Preview** the batch: input kg, 11% yield, output kg, shelf life, expected sale value.
5. **Run** the batch and receive a processed lot with a readable id.
6. **Watch** the 60-day shelf-life clock; sell or hold.
7. **Sell** at the market price and reconcile the ledger.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop or More Tools | Line type | $90,000 charged once; structure appears in Holdings |
| Inspect line | Holdings -> Cheese line | - | Capacity 120 kg/day, yield 11%, shelf 60 days, price $85/kg |
| Start batch | Line card -> Process batch | Raw lot, quantity within capacity | Processed lot minted; raw lot drawn down |
| Inspect batch | Processed lot -> Details | - | kg, quality, age, shelf life, estimated value |
| Sell | Lot -> Sell, or Market | Lot, kg | Cash at the market price; gate checked |
| Hold | Lot -> Hold | - | Lot ages; spoilage risk rises |
| Read status | Line card | - | Capacity, batches, age, next action |
| Set batch kg | Batch dialog -> kg | Whole kg, 1 to min(120 kg/day, raw lot kg), default the largest valid batch | In kg -> out kg, shelf life and estimated gross preview live |
- **Picker over id:** the raw-lot picker lists only valid lots with kg, grade and age beside each; buyers come from the outlet list; no lot id or batch id is ever typed.

## Screens and panels

- **Shop card:** "Cheese line - $90,000. Turns milk into cheese. 120 kg/day, about 11 kg cheese per 100 kg milk, 60-day shelf life, sells near $85/kg." With a small "payback at current prices" estimate and a caution it is an estimate.
- **Build confirm:** exact capital, what is included, where it appears, and a "this cannot be undone quickly" note.
- **Line card:** capacity gauge, batches in progress, oldest stock age, days to spoilage, a "next best action" line.
- **Batch dialog:** raw-lot picker (only valid lots), kg slider capped by capacity, live preview: in kg -> out kg, quality carried, expected shelf life, estimated gross.
- **Lot inspector:** batch id, source lot, made-on day, age, shelf life remaining, kg, grade, value.
- **Sale panel:** read-only $85/kg, buyer list, net proceeds, gate status.
- **Empty state:** "No raw milk lots available - harvest or buy milk first."

## Feedback and consequences

- **Before build:** $90,000 from cash, resulting structure value and expected daily throughput.
- **Before batch:** in/out kg, quality carried, shelf life, estimated gross and the fact that the price is market-set.
- **After batch:** ledger (if any cost), processed lot id, journal "Made 132 kg of cheese from 1,200 kg milk - batch VAL-BATCH-…".
- **Aging warnings:** amber at 15 days left, red at 5, with the kg at risk.
- **Spoilage:** "18 kg of cheese passed its shelf life and lost most of its value." Never silent.
- **Sale:** price is read-only; a lien-blocked sale explains how to release the lien.
- **NAV:** the line and its stock appear once in net worth; no double counting.
- **Receipt:** the batch ends in-dialog - "Batch settled: 1,200 kg milk -> 132 kg cheese, shelf 60 days", with the id in Details - and the sale receipt shows $85/kg x kg, net proceeds and the lien line, with "Run another batch" and "Done".
- **Deal line:** Review restates the shop-card arithmetic at the point of spend - "$90,000 capital, 120 kg/day, payback about N days at $85/kg (estimate)" - so the estimate is labelled where the decision is made.

## Progression and unlocks

- Unlocks when the player has a dairy or a steady milk supply and enough capital.
- First objective: build, run one batch, sell it, and read the profit line.
- Later: run three batches without spoilage, reach a target margin, and compare cheese with selling milk raw.
- A line cap (six processing lines) makes each build a strategic choice.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Not enough cash | "The line costs $90,000; you have $60,000." | Save, borrow, or sell assets |
| Line cap reached | "You already run 6 processing lines." | Retire one or improve the others |
| No raw lot | "No valid raw milk lot." | Harvest/buy milk or use another lot |
| Over capacity | "This batch exceeds 120 kg/day capacity." | Reduce kg or split into days |
| Stale lot | "This lot is past its shelf life - value is mostly gone." | Sell for salvage or discard |
| Lien-blocked sale | "This stock is pledged. Release the lien first." | Repay or substitute collateral |
| Duplicate batch | "This source lot was already processed - no double mint." | Inspect the finished lot |
| Caller price | No price field in the UI | Read-only market price |

## Workers and automation

- Processing crew staffing affects daily throughput; the crew panel shows assignments.
- Optional duty: "Run a batch whenever capacity is idle and a raw lot exists" with a preview and a stop condition (never auto-sell).
- The cheese maker contact can recommend batch size; the player confirms.

## Accessibility and comfort

- Keyboard path: Shop -> build confirm -> batch -> sell.
- Shelf-life clock has text ("12 days left") plus a bar; color-blind-safe.
- Units: kg, $/kg, total $, days.
- The kg slider has a numeric field and step buttons.
- Reduced motion on the aging animation; screen-reader labels on the capacity and shelf-life gauges.
- At 360 px the shop card, batch dialog and sale panel stack without horizontal overflow, and the kg slider keeps its numeric field on one row with 44 px steps.
- Axe clean with the batch dialog open; the shelf-life bar's accessible name matches its text ("12 days left"); the processed lot id sits in a disclosure, not in the card's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student has milk or can buy it, knows a lot is a unit of stock, and can read a cost line.
- **Likely misconception:** processing multiplies milk into cheese. The Shop card states 11 kg cheese per 100 kg milk, so the small yield is understood before the $90,000 build.
- **First success:** pick a raw milk lot, preview the batch, run it, and sell 132 kg of cheese with the ledger reconciled.
- **Teaching order:** the build cost and payback estimate, batching, the yield preview, the shelf-life clock, then selling.
- **Safe practice:** a duplicate batch is refused without a double mint, and a lien-blocked sale explains how to release it.

## Usability risks

- **Building the line without understanding payback** - prevention: the Shop card shows a payback estimate with a caution that it is an estimate; recovery: the build confirm repeats capital and throughput.
- **Letting cheese age past 60 days** - prevention: amber at 15 days, red at 5, with kg at risk; recovery: a salvage sale is offered for a stale lot.
- **Batching more than capacity** - prevention: the kg slider is capped at 120 kg/day and the preview validates; recovery: reduce kg or split into days.
- **Typing a price that the market ignores** - prevention: $85/kg is read-only everywhere; recovery: the sale panel shows the enforced price and net proceeds.
- **The payback estimate read as a promise** - prevention: "payback at current prices - estimate, not a quote" with the assumptions named; recovery: the line card shows the actual margin after the first sale.
- **A batch dialog that traps after a capacity error** - prevention: the error sits on the kg field with the cap named, Escape closes with a discard guard and focus returns to the line card; recovery: the draft kg is kept.

## Emotional experience and pacing

- **Before:** ambition - a real value-added business.
- **During:** operational focus - source milk, run batches, watch the aging clock.
- **After:** pride in a scarce product and a clean margin.
- **Peak and ending:** the first sale at $85/kg is the peak; the aging-clock decision to hold or sell is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears in Holdings with the capital posted once; reduced motion: instant card; sound: construction thud, opt-in.
- **Batch complete** (level 2): the processed lot id appears and the raw lot draws down; reduced motion: static lot card; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with days and kg at risk; reduced motion: static warning; sound: none.
- **Sale** (level 3): the net proceeds count to the exact value and the ledger settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is $90,000 reachable in a first season, and if not, what should the card say about saving?
- Do students value the 60-day clock as a decision or treat it as a timer to ignore?
- Should cheese vs raw milk be compared side by side in the tutorial?

## Acceptance criteria

- [ ] A student can build the line, run a batch and sell cheese without JSON.
- [ ] The $90,000 cost and the 11% yield are shown before commitment.
- [ ] The batch preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and enforced at every outlet.
- [ ] Shelf life and spoilage are visible before loss and reported after.
- [ ] Raw-lot quality carries into the finished lot.
- [ ] The line and stock contribute to NAV exactly once.
- [ ] Every failure is specific, non-destructive and recoverable.
- [ ] No tool name, JSON or raw lot id appears on the shop card, batch dialog or receipt; the batch id lives in Details.
- [ ] Batch kg is a bounded whole number (1 to 120 kg/day and the lot's available kg) defaulting to a valid batch, and every figure carries kg, $/kg or days.
- [ ] The Review step shows in kg -> out kg, shelf life and estimated gross before the batch runs, and the receipt settles the actual lot.
- [ ] The payback figure is labelled an estimate with its assumptions; a stale lot shows salvage value, not zero.
- [ ] At 360 px no overflow, axe clean with the dialog open; a test names the capacity cap and the receipt stage.

## Core dependencies (out of scope)

- Exact line capital, throughput, yield, shelf-life and price tables.
- Spoilage share past shelf life, batch-minting rules and id formats.
- Sale-gate enforcement across outlets, lien checks and NAV computation.
