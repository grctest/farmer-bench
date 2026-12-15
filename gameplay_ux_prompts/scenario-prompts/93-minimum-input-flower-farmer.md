# Minimum-input flower farmer (low-cost cut-stem min/max) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/93-minimum-input-flower-farmer.md`. Focus: the Guided Farm experience of running a cut-flower stand on the cheapest seed, no plugs, almost no spray or fertilizer, hand labour and a lean cooler - and finding out whether saving money really pays.

## Player fantasy

You are the thrift artist. You buy the cheapest seed that will grow, you skip the plug nursery, you spray almost nothing, you pull weeds by hand, and you hold your stems in the cheapest space you can. You want to prove that careful frugality beats expensive inputs - or learn, honestly, that it does not. The fantasy is a visible ledger of every dollar saved next to every stem lost.

## Goals

- **See the cheapest path before buying**: the cheapest eligible seed lots, the stand's quality state, which inputs you can skip, and what the next step costs - without spending anything to find out.
- **Establish cheaply**: direct-seed instead of buying plugs, with the seed deposit, possible short fill, and seed unit all shown, and with "no plugs" being a real path rather than a hidden convenience.
- **Withhold inputs on purpose and see the truth**: skip spray and fertilizer work orders, scout instead, and watch whether pest pressure, daily quality and heat stress actually degrade - not just a log line saying they might.
- **Cut by hand**: harvest with owner hours and a real per-cut labour charge, and see fatigue and feasibility honestly.
- **Grade lean**: process lots with little or no postharvest line, and see the grade you actually get when inputs were skipped.
- **Hold frugally**: store stems without a cooler and see the shelf life you really have, with no hidden cooler requirement blocking a sale.
- **Sell cheap and compare**: sell lower-grade bunches through direct channels and compare the realized margin against a high-input baseline under the same seed.

## Where it appears

- **Guided Farm:** a Flower desk with a **Frugal plan card** (seed choice, inputs skipped, saved dollars to date), a **Stand card** with a stress trend, a **Hand-cut panel**, a **Lean cooler strip**, a **Direct sale** panel, and a **Compare** drawer that puts the low-input margin beside a high-input baseline. Suggestion cards, journal and inbox.
- **Manual:** the inputs, crop, postharvest and market tool groups - `get_input_market`, `order_input`, `plant_field`, `scout_field`, `harvest_field`, `process_harvest_lot`, `get_storage_status`, `sell_direct` - as schema-driven forms. Brief here.
- **AI cockpit:** a flower job view listing orders, cuts, graded lots, sales and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Frugal plan card and Stand card: dollars saved, current stress chips, grade trend, and the next decision.
2. **Choose** the next cheap move: buy the cheapest seed, skip this spray, scout, hand-cut, grade lean, sell now.
3. **Confirm** after a preview that shows the cost saved, the risk accepted ("skipping spray raises pest pressure; expected grade loss 1 band"), and what the sale is likely to clear.
4. **See** the result: stress updated, grade minted, a lot with shelf life, and a sale ticket.
5. **Plan** the next cut or the next comparison on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the input market | Flower desk > Shop | Crop | Cheapest eligible seed lots with price and unit |
| Buy cheap seed | Shop > seed lot | Lot, quantity | Deposit posted; delivery next morning; short fill shown if any |
| Direct-seed | Stand > Plant | Field, seed rate | Creates the stand without plugs; shows seed used per acre |
| Scout | Stand > Scout | Field | Records pest and weed pressure against thresholds |
| Hand-weed | Stand > Weed | Crew | Removes weeds with owner hours instead of a spray |
| Skip an input | Suggestion card | Spray or fertilizer | Records the deliberate skip and what it may cost |
| Hand-cut | Stand > Cut | Stand fraction | Mints a stem lot with a per-cut labour charge |
| Grade lean | Grading panel | Lot | Produces graded bunches, possibly at lower grade |
| Hold | Cooler strip | Lot | Shows shelf life without cooling and any decay |
| Sell | Direct sale | Lot, quantity, buyer | Settles at the engine price; posts cash |
| Compare | Compare drawer | Season | Low-input versus high-input margin under the same seed |

- **Pickers over ids:** seed lots, fields, lots and buyers are chosen from named rows carrying price/lb, acres, grade, shelf life and standing - a typed lot id is never required; the skip control names the input and the work order it cancels.
- **Bounded numbers:** seed quantity is whole pounds within the lot's remaining stock, priced per lb, defaulting to the cheapest eligible lot; the hand-cut fraction is a percentage with an hours-needed readout; every sale price is read-only with "set by the market".

## Screens and panels

- **Frugal plan card:** seed chosen and price, inputs skipped with a running "saved" total, and one line of what that has cost in grade or loss so far.
- **Stand card:** bloom stage, stress chips (pest, heat, moisture), grade trend, and a small "inputs applied this season: 1 spray, 0 fertilizer" readout.
- **Hand-cut panel:** hours available, hours this cut needs, fatigue before and after, and the labour cost line.
- **Lean cooler strip:** each lot with stems, grade, days of shelf life left without a cooler, and a decay warning.
- **Direct sale panel:** buyers, standing, quantity they will take, grade they accept, and the settled price.
- **Compare drawer:** two columns - low input and high input - with seed, inputs, labour, spoilage, revenue and margin, each labeled as estimate or settled.
- **Empty state:** "No stand yet. Cheapest seed first; you can skip the nursery and plant straight into the field."

## Feedback and consequences

- **Before commitment:** seed price and unit, the expected stand, the cost of an input you are about to skip and the risk that comes with it, the cut cost, and the sale estimate.
- **After commitment:** "Bought 40 lb seed at $3.10/lb (cheapest eligible); planted 12 acres direct"; "Skipped fungicide - pest pressure rose from low to moderate"; "Cut 640 stems by hand, 5.5 owner hours, $88 labour"; "Sold 22 bunches at 2.90, grade B".
- **Warnings:** pest pressure above threshold after a skip; heat stress in bloom; shelf life under two days without cooling; grade below what the buyer accepts.
- **Never hide:** that a saved input may have cost grade, that a sale price is settled by the engine, or that a no-cooler lot has a shorter life.
- **In-dialog receipt:** a buy, skip, cut or sale ends in place - seed lb and deposit, the saved amount beside the risk accepted, stems and owner hours, the settled price - with "Do another".
- **Deal visible before commitment:** before a skip or a sale, one block shows the cost saved, the risk accepted ("expected grade loss 1 band" labelled as an estimate), the no-cooler shelf life and the grade the buyer accepts, so the frugal trade is legible.

## Progression and unlocks

- **New player:** one stand, cheapest seed, one hand cut, one low-price sale.
- **Mid game:** deliberate skips with a visible trade-off, lean grading, and the compare drawer unlocked after the first sale.
- **Later:** a second low-input cycle, a side-by-side comparison with a high-input block, and a season recap on saved versus lost.

## Failure and recovery

- "The seed you want is out of stock; the next cheapest is $3.40/lb." -> the list shows it.
- "Your hand-cut crew is short: 5.5 hours needed, 3 available. The cut will finish tomorrow." -> the queue.
- "This lot has 1 day of shelf life and no cooler. Sell or cull now." -> both actions.
- "The buyer accepts grade A or better; this lot is grade B." -> the grade and the alternative buyer.
- "No postharvest line: grade is capped at B. Build a line or sell B." -> both options with cost.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Cutting is hand labour; the panel shows owner hours and any hired cutter, with fatigue and a per-cut charge.
- There is no automation by design in this persona; any owned equipment is shown honestly with its condition and cost, and the manual path is never hidden.
- Standing care duties appear in the crew panel if any worker is assigned; what is skipped is named.

## Accessibility and comfort

- Full keyboard path: Flower desk -> Stand card -> decision -> confirm; focus is trapped and restored.
- No color-only stress or grade: each chip has an icon and a word.
- Units always: "$3.10/lb", "12 acres", "640 stems", "22 bunches", "2.90/bunch", "1 day left".
- The compare drawer has a text summary and a table toggle.
- Reduced motion stops count-ups; final numbers appear.
- 8th-grade copy; "direct seed", "grade band", "vase life" and "margin" are explained on first use.
- At 360 px the Frugal plan card, stress chips and Compare drawer stack with no horizontal overflow; skip and cut controls keep 44 px targets and each chip keeps its word ("pest: moderate").
- Axe is clean (no serious/critical) on the desk with the skip preview and the sale dialog open, and each control's accessible name matches its visible label ("Skip this spray", not the tool name).

## Player mental model and learnability

- **Prerequisites:** inputs cost money and may help; flowers are cut and sold; cheap is not the same as profitable.
- **Likely misconception:** that skipping inputs is free money. The correction is the Frugal plan card pairing every skip with its observed cost in grade or loss.
- **First success:** a first hand-cut lot sold at a price that covers its seed and labour.
- **Teaching order:** cheapest seed, then hand-cut and sell, then a deliberate skip with its trade-off, then lean grading, then holding, then the comparison.
- **Safe practice:** practice mode; skips are labeled as experiments and can be reversed next season; nothing irreversible without confirm.

## Usability risks

- **Saved dollars are read as profit** - prevention: the Frugal card always shows saved *and* lost side by side; recovery: the compare drawer reconciles both.
- **Grade loss is blamed on luck** - prevention: each stress chip names the skipped input that likely caused it; recovery: apply the input and see the next cut.
- **A no-cooler sale is assumed blocked** - prevention: the sale panel says whether cooling is required for this outlet; recovery: the cull or quick-sale action.
- **An estimated margin is trusted as settled** - prevention: estimate and settled markers on every compare row; recovery: the receipt.
- **Saved dollars shown without their cost** - prevention: the skip preview always pairs the saved amount with the observed or expected grade loss and a "may not be modelled" note when the engine has no effect; recovery: the stress trend and the Compare drawer reconcile saved against lost.
- **A no-cooler lot read as having no shelf life** - prevention: the lean cooler strip shows days remaining or "not tracked", never a blank that reads as zero; recovery: the sell-now or cull action on the same row.

## Emotional experience and pacing

- **Before:** a gambler's optimism - I can do this on a shoestring.
- **During:** focused frugality, with a small thrill each time a skip is confirmed and a small worry as stress rises.
- **After:** vindication when margin beats the baseline; honest disappointment when it does not.
- **Peak and ending:** the peak is the first sale where saved inputs and decent grade meet; the ending is the comparison that says what frugality was worth. Remove the feeling of being punished by invisible systems: every loss has a named cause.

## Juice and feedback moments

- **Seed purchased cheap** (level 1): the price line settles with a small "cheapest" tag; reduced motion: static tag; sound: none.
- **Skip confirmed** (level 2): the saved total ticks up while a risk note appears; reduced motion: static note; sound: a soft pencil check, opt-in.
- **Hand-cut lot minted** (level 2): the stem count ticks into the lot and the fatigue bar fills partway; reduced motion: final numbers; sound: a snip, opt-in.
- **Comparison beats baseline** (level 3): the two margin columns settle and the low-input column lifts with its number; reduced motion: final columns; sound: a quiet satisfied tone, opt-in.

## Open questions

- Does a student accept a lower grade as a fair trade for saved inputs, or do they feel cheated without a clear explanation?
- Is the high-input baseline a fair comparison when the two runs use different field quality?
- How much of the "skip" lesson should be taught before the first season ends?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cheapest eligible seed is identifiable without buying anything.
- [ ] Direct seeding is presented as a real path with its seed unit and rate shown.
- [ ] Skipping an input shows the saved cost and an honest statement of the risk, and the stand's stress visibly responds if the engine models it.
- [ ] A hand cut posts a real labour charge and shows hours and fatigue.
- [ ] A no-cooler lot shows its actual shelf life, and a hidden cooler requirement never blocks the sale.
- [ ] The sale price is engine-settled and the ticket shows grade and quantity.
- [ ] The compare drawer labels every row as estimate or settled and reconciles saved against lost.
- [ ] Each stage (orientation, establishment, tending, cutting, grading, holding, sale) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or lot id appears on the Frugal plan card, Stand card or sale ticket; seed lots, fields, lots and buyers are picked from named lists.
- [ ] A skip preview shows the saved cost and the risk in the same block before it is confirmed, and the receipt states what was saved and what was lost so far.
- [ ] The cheapest seed is marked on its row with its unit price, and any short fill is shown, not hidden.
- [ ] The no-cooler shelf life is always a labelled value ("not tracked" when unknown, never 0), and no sale is blocked by a hidden cooler requirement.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Whether low-input choices actually change pest pressure, quality and price is engine modeling; the UI shows the engine's effect and an honest "no modeled effect" state if it is absent.
- A no-cooler holding path, a no-line grading path and a stem unit are catalog/engine capabilities; the UI must not simulate them.
- Direct-channel premiums, standing and capacity are engine truth.
- If the engine cannot produce a high-input baseline for the same seed, the compare drawer shows "baseline unavailable" instead of inventing one.
