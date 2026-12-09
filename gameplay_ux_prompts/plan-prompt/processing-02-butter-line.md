# Butter processing line - gameplay UX prompt

> Adapted from `prompts/plan-prompt/processing-02-butter-line.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are churning cream into golden blocks of butter. It is a small, precious output - only about 4.5 kg of butter per 100 kg of milk - but it sells for $95 a kilogram and has to move within 45 days. The fantasy is a boutique dairy product: tiny batches, high value, tight timing.

## Goals

- Make the low yield understandable up front: lots of raw input, little output, high per-kg value.
- Make the $45,000 build and the 45-day shelf life honest parts of the decision.
- Let the player run, inspect and sell real batches.
- Show that raw quality carries into the finished butter.
- Enforce the market price at every outlet; no player-typed price.
- Make spoilage and sale blocks visible and recoverable.

## Where it appears

- **Guided Farm:** Shop -> Processing; "Build butter line" chore; Holdings -> Butter line card; Inbox shelf-life warning; suggestion "Cream is ready to churn"; sale card.
- **Manual:** More Tools -> Value-added processing; batch form; line status; sale; ledger.
- **AI cockpit:** batch trace, input/output kg, aging, spoilage risk, sale gate, NAV.

## Core loop

1. **Build** the line after reading cost and throughput.
2. **Choose** a raw milk/cream lot.
3. **Preview** the batch - see the large input required for a small butter output.
4. **Run** the batch and inspect the finished lot.
5. **Watch** the 45-day clock.
6. **Sell** at the read-only price.
7. **Reconcile** margin and decide whether to run another.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Build line | Shop or More Tools | Line type | $45,000 charged; structure in Holdings |
| Inspect line | Holdings -> Butter line | - | 180 kg/day, 4.5% yield, 45-day shelf, $95/kg |
| Start batch | Line card -> Process | Raw lot, kg | Processed lot minted; raw lot drawn |
| Inspect | Lot -> Details | - | kg, grade, age, shelf left, estimated value |
| Sell | Lot or Market -> Sell | Lot, kg | Cash at market price; gate checked |
| Hold | Lot -> Hold | - | Ages; risk rises |
| Status | Line card | - | Capacity, batches, oldest age, next action |

## Screens and panels

- **Shop card:** "$45,000. 180 kg/day. About 4.5 kg butter per 100 kg milk. Sells near $95/kg. Best for small, high-value batches."
- **Build confirm:** capital, included assets, placement and a warning that this is a big commitment.
- **Line card:** capacity, batches, stock age, days to spoilage, a "next best action" sentence.
- **Batch dialog:** valid raw-lot picker; kg slider capped at capacity; preview "1,000 kg milk -> 45 kg butter, shelf 45 days, est. gross $4,275".
- **Lot inspector:** source, made-on, age, shelf left, kg, grade, value.
- **Sale panel:** $95/kg read-only, buyer list, net proceeds, gate status.
- **Empty state:** "No cream lots - your dairy or a purchase is needed first."

## Feedback and consequences

- **Before build:** $45,000, throughput, yield and expected value.
- **Before batch:** the dramatic input-to-output ratio stated plainly, shelf life and estimated gross.
- **After:** lot id, journal line and any cost.
- **Aging:** amber at 10 days, red at 3, with kg at risk.
- **Spoilage:** "9 kg of butter expired and lost most of its value."
- **Lien:** "This stock is pledged - release the lien to sell."
- **NAV:** line plus stock counted once.

## Progression and unlocks

- Unlocks with a dairy/milk supply and capital.
- Tutorial: build -> first batch -> sell.
- Later: three profitable batches before spoilage, and a comparison of butter versus cheese on the same milk.
- Shares the six-line cap, so the choice between dairy lines matters.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No cash | "The line costs $45,000; you have $25,000." | Save, borrow or sell |
| Line cap | "Six processing lines already." | Retire or upgrade another |
| No raw lot | "No valid cream lot." | Get milk first |
| Over capacity | "Batch exceeds 180 kg/day." | Reduce or split |
| Stale | "Past shelf life - value mostly gone." | Salvage sale |
| Lien-blocked | "Release the lien first." | Repay or substitute |
| Duplicate | "Already processed - no double mint." | Inspect finished lot |
| Caller price | No price field | Read-only price |

## Workers and automation

- Processing crew affects throughput; assignments in the crew panel.
- Optional duty: "Run a butter batch when idle and a raw lot exists", with preview and no auto-sell.
- Butter maker contact can suggest batch size.

## Accessibility and comfort

- Keyboard path build -> batch -> sell.
- Shelf-life text plus bar; color-blind-safe.
- Units: kg, $/kg, $, days.
- Numeric kg field plus slider.
- Reduced motion; screen-reader gauge labels.

## Acceptance criteria

- [ ] A student can build, batch and sell butter without JSON.
- [ ] The 4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after.
- [ ] Quality carries from raw lot to finished lot.
- [ ] NAV counts the line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behavior, lot minting and id format.
- Sale gates, lien checks and NAV.
