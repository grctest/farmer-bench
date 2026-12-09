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

## Acceptance criteria

- [ ] A student can build, batch and sell frozen goods without JSON.
- [ ] 97% yield and 300 kg/day are visible before commitment.
- [ ] Idle capacity is surfaced as an economic nudge.
- [ ] The sale price is read-only and consistent.
- [ ] Spoilage is warned and reported.
- [ ] Quality carries through.
- [ ] NAV counts line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and ids.
- Sale gates, lien checks and NAV.
