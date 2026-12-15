# Macro coupling - gameplay UX prompt

> Adapted from `prompts/sales-prompts/06-macro-coupling-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a farmer who understands that the whole economy is connected: when grain prices move, the price of the fuel and fertilizer used to grow it moves too, and the margin is what is left in the middle.

## Goals

- Show that input quotes are linked to commodity moves through a per-input sensitivity, in plain language.
- Teach the difference between an input's headline price and its effective cost after the market adjustment.
- Make the margin consequence visible: a higher grain price is not automatically a better year if inputs rise too.
- Be honest about missing links (for example, no energy index yet) instead of faking a number.
- Let the player compare buying now versus later with the current linkage, and pick enterprises that survive both sides of the move.
- Keep the explanation inspectable: every adjusted quote can be traced back to its reference price and move.

## Where it appears

- **Guided Farm:** the Margin card, the Shop quote drawer's "linked to markets" line, a "Why did this cost change?" coach card and the journal Alerts tab.
- **Manual:** the input market quote read, the enterprise economics report, and Records → Inputs → Price links.
- **AI cockpit:** a decision card showing the model reading a commodity move, the coupled input quote and the resulting purchase or enterprise choice.

## Core loop

1. **Notice.** "Corn is up 5% today, so fertilizer quotes are up too" appears on the Margin card.
2. **Read.** The quote drawer shows reference commodity, move, sensitivity (beta), adjusted price and the base price.
3. **Compare.** The player sees which inputs are coupled, which are not, and the margin effect per enterprise.
4. **Choose.** Buy now, wait, substitute, or switch enterprises; the order preview shows the adjusted price.
5. **Confirm.** The order dialog lists the adjusted unit price and its source.
6. **See.** A receipt and a journal line; the link history records the move and the applied adjustment.
7. **Do next.** The player sets a price-link alert or re-plans the rotation.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read linked prices | Records → Inputs → Price links | product, window | Reference, beta, adjusted quote history |
| Open a quote | Shop card → Details | product | Base, commodity move, beta adjustment, final |
| Explain a cost change | Quote drawer → Why? | none | Plain sentence with the numbers |
| Order inputs | Shop → Order | product, quantity, delivery | Preview with the adjusted price |
| Read enterprise margin | HUD → Margin card | enterprise | Revenue, coupled input cost, margin |
| Set a link alert | Quote drawer → Alert | product, threshold | Inbox alert when the adjusted price crosses |
| Compare enterprises | Margin card → Compare | 2–3 enterprises | Margin under the current coupling |

- **Order quantity:** a bounded number in the product's unit (1 to available stock, step 1), defaulted to the plan's need, with the adjusted unit price and total updating live.
- **Product:** a picker listing each input with its unit, reference commodity and beta in words ("Fertilizer - linked to corn, moves 0.18% per 1% corn"); the "hide coupling" toggle is a display switch that visibly leaves the final price unchanged.
- **Link alert:** threshold is a bounded price unit-labelled by the product, defaulted to the current adjusted quote, with the direction as two words.

## Screens and panels

- **Linked-price chip.** On a Shop card: "Linked to corn · beta 0.18" with an info action.
- **Quote breakdown.** Base price, reference commodity move ("corn +5%"), sensitivity line ("fertilizer moves 0.18% for each 1% corn move"), adjusted price, and a total. Each line has a source badge.
- **Why card.** "Fertilizer rose $2.40/ton because corn rose 5%. The link is 0.18. If corn falls back, this quote is expected to follow."
- **Unlinked state.** "Diesel is not linked to an energy index in this version." Shown as a neutral note, never a fake 0% move presented as real.
- **Margin compass.** Enterprises plotted or listed by margin now versus margin at ±10% commodity move, with a "fragile" label where the margin flips.
- **Link history.** A small table per product: date, reference move, beta, adjusted quote.

## Feedback and consequences

- Before buying: the adjusted price, the reference move and the beta that produced it.
- After buying: the receipt keeps the exact lines used, so the price is reproducible.
- Margin changes are attributed: "Corn +5% raised revenue by $X and fertilizer cost by $Y, net +$Z".
- If a commodity move is large, a caution line says the link is historical tendency, not a rule.
- Nothing is adjusted silently: the unadjusted base is always one tap away.
- In-dialog receipt after an order: base price, reference move, beta line, adjusted unit price, total and cash after, with the as-of day, plus `Do another`; the link history gains the row immediately.
- Deal before commitment: the order preview repeats the adjustment lines that produced the final price, and the Why card's sentence sits beside the quantity, so the player sees why the number is what it is before paying it.

## Progression and unlocks

- First input purchase: a simple quote with no coupling explanation.
- After the first market report: the linked-price chip and the Why card.
- After the first margin squeeze: the Margin compass and enterprise comparison.
- Later: alerts and forward buying around expected moves.

## Failure and recovery

- **No reference price:** the quote shows "not linked today" and uses the base price; no invented move.
- **Zero or missing energy leg:** the diesel card says so plainly and offers no fake explanation.
- **Stale move:** the quote is marked with the as-of day and cannot be presented as live.
- **Cash short after an adjustment:** the order shows the shortfall and offers a smaller quantity.
- **Player disagrees with the beta:** the Why card shows the number and the source, and a "hide coupling" display toggle exists for clarity without changing the price.

## Workers and automation

- A "margin watch" automation can alert when an enterprise margin crosses a threshold, with the coupling lines attached.
- A procurement duty can pre-approve orders inside a price band, with a confirmation and a log.
- The accountant duty can add a monthly "input cost vs output price" summary to the Inbox.

## Accessibility and comfort

- Betas are always expressed as a sentence with an example, not only a decimal.
- Up/down moves use arrow plus word; no color-only signals.
- Tables have a card view on narrow screens and a full keyboard path.
- The Why card can be read in plain-language mode with jargon defined.
- Reduced motion disables any chart tween.
- Keyboard path: Shop card → quote drawer → Why card → order form → Review → receipt, with Escape closing the drawer and focus returning to the card; the margin compass is a list reachable by arrow keys.
- At 360 px the quote breakdown and link history render as a card list with no horizontal overflow, steppers keep 44 px targets, and axe is clean for serious/critical; beta is read aloud as its sentence, not only the decimal.

## Player mental model and learnability

- **Prerequisites:** the student has seen a commodity price move and bought an input.
- **Likely misconception:** the input price is independent of the grain price, or a higher grain price is always better. The Why card must show that corn up raises both revenue and fertilizer cost.
- **First success:** open a linked quote, read the beta in a sentence, and see one enterprise's margin change on both sides.
- **Teaching order:** linked-price chip, quote breakdown, Why card, margin compass, then a link alert.
- **Safe practice:** the quote and margin card are read-only, and "hide coupling" only hides the explanation, never changes the price.

## Usability risks

- **Reading beta as a guarantee** - prevention: beta is phrased with an example ("moves 0.18% for each 1% corn move") and a caution for large moves; recovery: the link history shows what actually happened.
- **Assuming diesel is linked to energy** - prevention: the unlinked state says so plainly; recovery: it uses the base price and offers no fake explanation.
- **Losing the base price under the adjustment** - prevention: the unadjusted base stays one tap away in the breakdown; recovery: the receipt keeps every line used.
- **An unlinked input shown with a 0% adjustment** - prevention: the diesel card says "not linked to an energy index in this version" as a neutral note and shows only the base price, never a fake "0.0%"; recovery: the Why card explains the absence instead of inventing a source.
- **Hiding coupling mistaken for a discount** - prevention: the toggle is labelled "hide explanation only - price unchanged" and the final price stays pinned beside it; recovery: the receipt always lists the adjustment actually applied.

## Emotional experience and pacing

- **Before:** curiosity - why did fertilizer move today?
- **During:** an "aha" as the connection is explained, not a fog of numbers.
- **After:** insight - the margin is what is left in the middle.
- **Peak and ending:** the Why card that explains a cost change is the peak; the margin compass after a move is the ending.

## Juice and feedback moments

- **Linked-price chip** (level 1): the chip names the reference commodity and beta; reduced motion: same; sound: none.
- **Why card** (level 1): one plain sentence with the numbers and a source badge; reduced motion: same; sound: none.
- **Margin compass shifts** (level 2): the enterprise marker moves toward fragile; reduced motion: static list with labels; sound: none.

## Open questions

- Is a beta understandable without a chart, or does the sentence plus example suffice?
- Do students trust the coupling more or less when unlinked diesel is shown honestly?
- Should hiding coupling persist across sessions for clarity, or reset each visit?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every adjusted quote shows its reference commodity, move, beta and final price.
- [ ] An unlinked input (such as the energy leg) is labeled honestly, never filled with a fake zero-move claim.
- [ ] The margin card shows the two-sided effect of a commodity move.
- [ ] Hiding the coupling explanation never changes the price the player pays.
- [ ] The same seed produces the same reference moves and the same adjusted quotes.
- [ ] No raw tool id, JSON or product id appears on the Shop card or dialog; each input reads by its name and unit.
- [ ] The order preview shows base, reference move, beta and final price together, and the receipt repeats the exact lines.
- [ ] An unlinked input is labeled honestly with no fabricated zero move, and hiding the coupling visibly leaves the price unchanged.
- [ ] Quantity and alert thresholds are bounded and unit-labelled, and the Why card is reachable from the order dialog.
- [ ] At 360 px the quote breakdown and margin list have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The reference-price series and the evening close that the coupling reads.
- The per-input beta table and the calibrated reference baseline.
- Whether an energy index exists; if not, the energy leg is out of scope and the UI must say so.
- The live input quote path that applies the adjustment to the supplier price.
