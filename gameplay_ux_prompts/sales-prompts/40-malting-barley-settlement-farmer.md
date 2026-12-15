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

- Target moisture is a bounded percentage (minimum a floor, maximum the wet-grain limit, step 0.1, default the contract max) with a % unit chip and the drying cost updating live; the contract and the lot are pickers showing barley variety, quantity and current moisture/protein, never a contract or lot id.
- Nitrogen and timing are chosen from bounded ranges in the planning step, with the spec forecast band updating as they change; none of the spec values (protein, moisture, germination) is typeable on the quality report.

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
- **In-dialog receipt:** the settlement ends on a ticket stage inside the dialog - malting or feed basis, quantity, price, premium or discount and net, with the spec results that decided it and "Do another lot" and "Done"; the ticket is not only an inbox line.
- **Deal visible before commitment:** the settlement preview shows the quantity, the malting price and the feed price side by side, the premium or discount per bushel, and both nets before Claim or Accept feed; the spec results shown are the formal sample's, and an unsampled lot shows "estimate from the quality report" on each figure.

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
- At 360 px the three spec bands each keep their label, value and state word on one wrapped row, the two-price comparison stacks its columns, and there is no horizontal overflow.
- Axe is clean for serious/critical violations with the claim panel open; each band's accessible name carries the number and the state ("Protein 13.1%, above the 12.5% maximum"), and the claim status chip's text matches its visible label.
- The drying cost and both settlement prices are read aloud with their units and are never represented only by a colored band.

## Player mental model and learnability

- **Prerequisites:** the student can grow barley, read a lot quality card and dry grain.
- **Likely misconception:** a barley lot is either malting or feed by luck. Protein, moisture and germination come from nitrogen, timing and drying decisions the player makes.
- **First success:** grow a barley crop, read the three spec bands, dry to the moisture band, sample and claim a contract with the premium shown against feed.
- **Teaching order:** moisture band, feed fallback, protein, germination, sampling, claiming, rotation memory.
- **Safe practice:** the first barley crop sells as feed; the malting contract arrives with one spec band; the feed fallback is always one click away.

## Usability risks

- **Claiming without a lab sample** - prevention: the claim panel shows "not sampled" as a blocked state; recovery: "Request sample" from the same panel.
- **Ignoring protein over the maximum** - prevention: the quality report marks each spec in-band, marginal or out, with a cause note; recovery: "Sell as feed" or "See next season's nitrogen plan".
- **Delivering wet barley** - prevention: "Moisture 15.2% is above the 13.5% contract max"; recovery: "Dry barley" with the cost before confirming.
- **Trusting a claim as guaranteed** - prevention: the claim status chip names the gate reason; recovery: the settlement ticket states the spec result that decided the price.
- **A spec with no sample read as in-band** - prevention: an unsampled lot shows "not sampled - estimate" on every band, never a passing marker; recovery: "Request sample" from the claim panel.
- **The moisture max read as a target to beat by a wide margin** - prevention: the band shows the in-band span, not just the maximum; recovery: the drying preview shows the cost for each target so over-drying is visibly wasteful.
- **The feed fallback hidden once a claim is rejected** - prevention: "Sell as feed" stays beside the rejection reason; recovery: the feed price remains on the ticket comparison.
- **A drying cost estimate read as settled** - prevention: the cost is tagged estimate until the work order posts; recovery: the journal line shows the final drying charge.

## Emotional experience and pacing

- **Before:** ambition to grow a premium crop.
- **During:** careful agronomy - the bands give feedback while the crop is still growing.
- **After:** pride on a malting settlement; a constructive lesson when the lot settles at feed.
- **Peak and ending:** the claim result is the peak; the two-price settlement comparison is the ending. Remove blame: the cause note explains the spec.

## Juice and feedback moments

- **Spec band marker** (level 1): the marker slides inside the band with a text state; reduced motion: instant marker; sound: none.
- **Quality report cause note** (level 1): the cause line appears under the failed spec; reduced motion: same; sound: none.
- **Claim outcome** (level 3): the claim chip resolves to claimable or out of spec with the reason; reduced motion: static chip; sound: none.
- **Settlement comparison** (level 2): malting and feed columns align and the difference is highlighted; reduced motion: table only; sound: a barley rattle, opt-in.

## Open questions

- Do students connect nitrogen decisions to protein after one season?
- Is the feed fallback reassuring or a discouraging default?
- Should rotation memory be a warning before planting rather than a note after settlement?

## Acceptance criteria

- [ ] A student can see protein, moisture and germination for a barley lot and understand which band each is in.
- [ ] Nitrogen, timing and drying decisions visibly change the predicted and actual specs.
- [ ] The malting and feed prices are shown together before the player claims or sells.
- [ ] An in-spec lot settles at the malting price, and an out-of-spec lot settles at feed, each with a reason.
- [ ] The settlement ticket reconciles to the preview and states the spec result that decided the price.
- [ ] The claim gate cannot be bypassed by a caller-supplied status; the UI offers only valid actions.
- [ ] A rejected claim leaves the lot sellable at feed and explains the next action.
- [ ] Rotation memory is visible as a note on the quality report, not a hidden modifier.
- [ ] No raw tool name, JSON, lot id or contract id appears on the quality report, contract card or ticket; the lot is named by variety and quantity.
- [ ] The target moisture is bounded, %-labelled and defaulted to the contract max, with the drying cost shown before confirming.
- [ ] Each spec band shows its number, its state word and its band; an unsampled spec says "not sampled - estimate" and never shows a passing state.
- [ ] The settlement preview shows malting and feed prices, the premium or discount and both nets before the player claims or accepts feed.
- [ ] The settlement ends on an in-dialog ticket stage that reconciles to the preview and names the deciding spec.
- [ ] A test names the claim gate: a lot with a missing sample or an out-of-band spec cannot settle at the malting price.

## Core dependencies (out of scope)

- The exact protein/moisture/germination bands, malting premium and feed discount are catalog and engine values; the UI displays them.
- Nitrogen-to-protein and rotation-memory models are engine calibration; the UI only shows their reported effects.
- Lab sampling turnaround and drying physics are engine rules.
- Maltster contract quotas and buyer-specific specs depend on the contract model; the UX assumes they arrive as published terms.
