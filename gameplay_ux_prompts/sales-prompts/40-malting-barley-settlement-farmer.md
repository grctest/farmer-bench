# Malting barley settlement - gameplay UX prompt

> Adapted from `prompts/sales-prompts/40-malting-barley-settlement-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Grow barley that actually meets the maltster's spec - protein, moisture, germination - and watch the contract price beat the feed price, or bring in a wet, over-nitrogened lot and see it settle at feed value with a clear explanation.

## Goals

- Make the three specs (protein, moisture, germination) visible as bands the player can aim for, not hidden numbers.
- Connect growing decisions - nitrogen rate, timing, harvest moisture - to the specs so the player feels cause and effect.
- Show two prices side by side: malting contract and feed fallback, with the premium or discount explicit.
- Make claim status a readable gate: claimable, not yet sampled, out of spec, contract full, window closed.
- Teach that quality is grown and remembered; a bad lot is a lesson, not a bug.

## Where it appears

- **Guided Farm:** a "Malting contract" card on the Market board during the contract window; a quality card on the barley lot; suggestion cards ("Protein is high - consider feed", "Dry your barley below 13.5% before delivery"); settlement in the inbox.
- **Manual:** Barley lot detail > Quality, and Market > Malting contract.
- **AI cockpit:** a barley quality trace showing the model's nitrogen and harvest decisions, the resulting specs and the claim outcome.

## Core loop

1. **Notice** the malting contract card with its window, specs and premium.
2. **Plan** the crop: choose nitrogen and timing with a spec forecast band.
3. **Harvest** and **dry** to the moisture band; the lot quality report updates.
4. **Read** the quality report: each spec as in-band, marginal or out, with the cause.
5. **Claim** the malting contract and see the claim status and reason.
6. **Settle** and compare malting versus feed in the ticket.
7. **Adjust** next season from the report - the rotation memory keeps the lesson.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sign a malting contract | Market > Malting contract | Contract, acreage, delivery window | Reserves the contract terms for this crop |
| View quality report | Barley lot > Quality | Lot | Protein, moisture and germination with bands |
| Dry barley | Lot detail > Dry | Target moisture | Moisture changes; drying cost posted |
| Sample lots | Lot detail > Sample | Lab request | Formal spec result the claim uses |
| Claim malting contract | Contract detail > Claim | Lot, quantity | Claim status and reason |
| Accept feed fallback | Settlement preview | - | Settles at feed price with the discount shown |
| Deliver to elevator | Market > Spot | Lot, quantity | Standard sale, no malting premium |

## Screens and panels

- **Quality report:** three horizontal spec bands with a marker for the lot - protein (target band), moisture (max), germination (min) - each with a one-line "what moves this" hint and a cause note ("High nitrogen 140 lb/ac pushed protein to 13.1%").
- **Contract card:** malting price, feed price, premium per bushel, window countdown, specs, and a "your barley qualifies" badge.
- **Claim panel:** claim status chip (claimable / out of spec / not sampled / window closed), the gate reason, and the enabling action.
- **Settlement preview:** two columns, malting and feed, with quantity, price, premium/discount and net; the difference is highlighted.
- **Settlement ticket:** final price basis, the spec results that decided it, and a link to the quality report.
- **Empty state:** "No barley lot yet. Malting contracts open after planting; feed value is always available."

## Feedback and consequences

- **Before commitment:** the forecast band shows where the current crop is heading, the drying cost to reach the moisture band, and both possible settlement prices.
- **After commitment:** journal lines ("Malting contract settled: 1,800 bu at $7.20, premium $1.10/bu over feed") or ("Out of spec (protein 13.1% > 12.5%): settled at feed, -$0.40/bu").
- **Warnings:** "Moisture 15.2% is above the 13.5% contract max - dry before delivery", "Germination 91% is below the 95% minimum", "This lot was grown after barley - the rotation memory lowered your germination".
- **Never hide:** which spec failed, the feed alternative, or the effect of a previous crop on this year's quality.

## Progression and unlocks

- **New player:** the first barley crop sells as feed; the malting contract is introduced with one spec band (moisture) and a simple premium.
- **Mid game:** protein and germination gates appear; the player can dry, sample and compare contracts.
- **Later:** multiple maltsters with different specs, contract quotas, and a rotation planner that shows how last season's barley affects this season's quality.
- **AI cockpit:** the quality trace unlocks after the player uses AI mode for a barley sale.

## Failure and recovery

- "This lot has not been sampled. The maltster needs a lab result before a claim." -> button "Request sample".
- "Protein is 13.1%; the contract maximum is 12.5%. You can still sell at feed value." -> buttons "Sell as feed" and "See next season's nitrogen plan".
- "Moisture is 15.2%. Drying to 13.5% costs about $X and may bring the lot into spec." -> button "Dry barley".
- "The contract window closed on day 240. This lot can go to the elevator." -> button "Find a buyer".
- The failure card stays on the lot until resolved and the feed alternative is always one click away.

## Workers and automation

- Drying and hauling appear as work orders; the crew panel shows who is assigned and the drying cost per bushel.
- A grain dryer automation, when owned, shows its condition and last run on the lot screen but never hides the manual dry action.
- AI mode: the cockpit shows the nitrogen decision, the harvest moisture and the claim the model did or did not make.

## Accessibility and comfort

- Keyboard path from the crop lot to the quality report, claim and settlement preview; dialogs trap focus.
- Spec bands use text and pattern ("in band", "above", "below"), not only green/red.
- All prices show unit and tabular figures; protein and moisture always carry % and germination carries %.
- The two-price comparison has a text summary line: "Malting pays $2,300 more than feed for this lot."
- Reduced motion disables the band-fill animation.

## Acceptance criteria

- [ ] A student can see protein, moisture and germination for a barley lot and understand which band each is in.
- [ ] Nitrogen, timing and drying decisions visibly change the predicted and actual specs.
- [ ] The malting and feed prices are shown together before the player claims or sells.
- [ ] An in-spec lot settles at the malting price, and an out-of-spec lot settles at feed, each with a reason.
- [ ] The settlement ticket reconciles to the preview and states the spec result that decided the price.
- [ ] The claim gate cannot be bypassed by a caller-supplied status; the UI offers only valid actions.
- [ ] A rejected claim leaves the lot sellable at feed and explains the next action.
- [ ] Rotation memory is visible as a note on the quality report, not a hidden modifier.

## Core dependencies (out of scope)

- The exact protein/moisture/germination bands, malting premium and feed discount are catalog and engine values; the UI displays them.
- Nitrogen-to-protein and rotation-memory models are engine calibration; the UI only shows their reported effects.
- Lab sampling turnaround and drying physics are engine rules.
- Maltster contract quotas and buyer-specific specs depend on the contract model; the UX assumes they arrive as published terms.
