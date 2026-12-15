# Freezing line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-04-freezing-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are running the big freezer: the line that can take almost anything and keep 97% of it. At 300 kg a day it is the workhorse of your processing yard, and at $15 a kilogram it turns volume into steady income. The fantasy is industrial competence - no waste, no drama, just throughput.

## Goals

- Make freezing the throughput champion: 300 kg/day and 97% yield.
- Show the $56,000 capital and 180-day shelf as the trade-off for that speed.
- Keep the $15/kg price market-set and consistent.
- Encourage the player to plan volume, not one-off batches - an idle freezer is wasted capital.
- Make raw quality carry through and spoilage visible.
- Keep every failure specific and recoverable.

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build freezing line" chore; Holdings -> Freezing line card with a throughput gauge; Inbox "Freezer idle" / "Stock aging"; suggestion "You have 400 kg ready - freeze it"; sale card.
- **Manual:** More Tools -> Value-added processing; batch form; status; sale; ledger.
- **AI cockpit:** throughput utilization, batch queue, shelf-life countdown, spoilage risk, sale gate, NAV.

## Core loop

1. **Build** after reading capital, throughput and yield.
2. **Line up** raw lots to keep the line busy.
3. **Preview** a large batch: kg in, 97% out, shelf life, value.
4. **Run** and inspect the frozen lot.
5. **Monitor** utilization and aging.
6. **Sell** at $15/kg.
7. **Reconcile** and refill the line.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop / More Tools | Line type | $56,000 charged; structure |
| Inspect | Holdings -> Freezing line | - | 300 kg/day, 97% yield, 180-day shelf, $15/kg |
| Start batch | Line card -> Process | Raw lot, kg | Frozen lot minted |
| Inspect | Lot -> Details | - | kg, grade, age, shelf left, value |
| Sell | Lot / Market | Lot, kg | Cash at market price |
| Hold | Lot -> Hold | - | Ages |
| Status | Line card | - | Utilization, batches, next action |

- The batch dialog uses a raw-lot picker (crop, kg, grade - never a lot id), a whole-kg number field with a slider bounded to the lesser of the lot's kg and today's remaining 300 kg/day, the unit chip "kg", and a default at that maximum; the $/kg line is read-only text, not an input.

## Screens and panels

- **Shop card:** "$56,000. 300 kg/day. Keeps about 97%. 180-day shelf. Sells near $15/kg - the volume line."
- **Build confirm:** capital, included assets, placement.
- **Line card:** a throughput gauge (used/total today), batches, stock age, days to expiry, "line is idle - feed it" prompt.
- **Batch dialog:** raw-lot picker; big kg slider; preview "2,000 kg -> 1,940 kg frozen, 180-day shelf, est. $29,100 gross".
- **Lot inspector** and **sale panel** with read-only price.
- **Empty state:** "Freezer empty - harvest or buy a raw lot."

## Feedback and consequences

- **Before build:** capital, throughput, yield and expected value.
- **Before batch:** in/out kg, shelf life and estimated gross.
- **After:** lot id, journal, any cost.
- **Utilization:** "Line used 45% today - idle capacity costs you."
- **Aging:** amber at 30 days, red at 7.
- **Spoilage:** reported with kg and value lost.
- **Sale:** $15/kg read-only; gate explained.
- **NAV:** once.
- **The deal before the trigger:** the batch dialog states raw lot, kg in, kg out at 97%, shelf date, estimated gross and cash effect in one block before confirm - the est. $29,100 is labelled "estimate" and never styled as settled.
- **In-dialog receipt:** after the batch, the dialog keeps the settled figures (kg frozen, shelf date, lot reference as a human label) with "Start another" and "Done"; the sale receipt repeats $15/kg read-only and the net cash line.

## Progression and unlocks

- Unlocks when the player has reliable harvest volume and capital.
- Tutorial: build -> keep the line busy for three days -> sell.
- Later: hit a utilization target, compare with canning, and use freezing to hold stock across a price dip.
- Shares the six-line cap.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No cash | "The line costs $56,000; you have $40,000." | Save, borrow or sell |
| Line cap | "Six processing lines already." | Retire or upgrade |
| No raw lot | "No valid raw lot." | Harvest or buy |
| Over capacity | "Batch exceeds 300 kg/day." | Reduce or split |
| Stale | "Past shelf life - value mostly gone." | Salvage |
| Lien-blocked | "Release the lien first." | Repay or substitute |
| Duplicate | "Already processed - no double mint." | Inspect lot |
| Caller price | No price field | Read-only |

## Workers and automation

- Processing crew affects throughput.
- Optional duty: "Keep the freezer fed when idle" with preview and a minimum-stock guard.
- No auto-sell.

## Accessibility and comfort

- Keyboard path build -> batch -> sell.
- Utilization and shelf life have text plus bars.
- Units: kg, kg/day, $/kg, $, days.
- Numeric field plus slider.
- Reduced motion; screen-reader labels.
- The kg slider and number field are one labelled control group ("Batch size, kg") reachable by Tab with arrow-key stepping; the lot picker opens with Enter and the selected lot is announced.
- At 360 px the batch dialog stacks picker, slider, preview and footer with no horizontal overflow, the slider thumb and buttons are 44 px, and axe is clean with the dialog open; the accessible names match the visible labels ("Start batch", "Sell").

## Player mental model and learnability

- **Prerequisites:** the student has reliable harvest volume, knows a lot is stock, and has read a capacity gauge.
- **Likely misconception:** build it and profit follows. The line card shows utilization and says idle capacity costs you, so keeping the freezer fed is the job.
- **First success:** run a large batch (2,000 kg -> 1,940 kg), sell it, and keep the line busy for three days.
- **Teaching order:** capital, throughput and yield, batching, utilization, the 180-day shelf, then comparing with canning.
- **Safe practice:** no auto-sell, and a duplicate batch is refused without a double mint.

## Usability risks

- **Building the line with nothing to feed it** - prevention: the unlock requires reliable volume and the card shows a "line is idle - feed it" prompt; recovery: the empty state points to harvest or buying a raw lot.
- **Ignoring the 180-day shelf** - prevention: amber at 30 days, red at 7, with kg at risk; recovery: spoilage is reported with kg and value.
- **Over-capacity batches** - prevention: the slider is capped at 300 kg/day; recovery: reduce or split.
- **Treating throughput as automatic** - prevention: the utilization gauge reads "used 45% today"; recovery: an optional duty can keep it fed with a preview and a minimum-stock guard.
- **A lot greyed out in the picker with no reason** - prevention: each disabled lot row says why ("already frozen", "past shelf life", "reserved"); recovery: the row links to inspect or salvage.
- **A missing shelf date or grade read as fine** - prevention: an unpriced or ungraded lot shows "not graded" / "shelf date unknown", never a blank or a zero; recovery: the lot inspector offers the salvage or grading step.
- **The batch dialog trapping focus** - prevention: Escape closes with a discard guard and focus returns to the "Start batch" button; recovery: the draft survives and reopens with the same kg.

## Emotional experience and pacing

- **Before:** industrial ambition - a big freezer and steady income.
- **During:** logistics focus - line up lots, keep utilization high.
- **After:** satisfaction at volume moved without waste.
- **Peak and ending:** a fully utilized day is the peak; the price-dip hold decision is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Big batch complete** (level 2): 97% output mints with its lot id; reduced motion: static; sound: none.
- **Utilization gauge** (level 1): the gauge fills through the day with a text percentage; reduced motion: static number; sound: none.
- **Sale** (level 3): proceeds count to the exact value and settle; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is 300 kg/day too much capacity for the early game, making the line idle by default?
- Does the utilization nudge feel helpful or nagging?
- Should freezing or canning be the recommended first line for a steady income strategy?

## Acceptance criteria

- [ ] A student can build, batch and sell frozen goods without JSON.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.
- [ ] The batch dialog shows raw lot, kg in, kg out, shelf date, estimated gross and cash effect before confirm, with the gross labelled "estimate".
- [ ] The batch kg is whole, bounded by the lot and today's 300 kg/day, unit-labelled, and defaulted; the $15/kg price is read-only text.
- [ ] The line card, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.
- [ ] At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 97% in/out preview.
- [ ] A disabled lot in the picker shows its reason and a missing grade or shelf date reads "not graded" / "unknown", never zero.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
