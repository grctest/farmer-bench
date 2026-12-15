# Live animal auction - gameplay UX prompt

> Adapted from `prompts/sales-prompts/43-live-animal-auction-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Stand in the ring on sale day: consign your best animals, set a reserve that feels right, watch the sealed bids come in, and either hear the hammer fall your way - after commission, shrink and yardage - or take the animal home and swallow the costs.

## Goals

- Make the auction a market day with anticipation, not a form that instantly pays.
- Show every deduction before the hammer: commission, shrink, yardage, trucking.
- Let the player set a reserve with guidance and understand what happens if it is not met.
- Make a reserve failure a real, recorded loss (fees plus transport), not a free retry.
- Teach livestock sale preparation: weight, condition, grouping, timing.

## Where it appears

- **Guided Farm:** an "Auction day" event card on the calendar; an animal card with "Consign to auction"; a reserve-setting dialog; the results screen; inbox settlement.
- **Manual:** Market > Livestock auction, and the animal detail.
- **AI cockpit:** an auction job view showing consignments, reserve choices, bid results and net proceeds.

## Core loop

1. **Notice** an upcoming auction and its species, date and bid climate.
2. **Choose** animals to consign, singly or as a lot.
3. **Set** a reserve with a suggested range based on weight, grade and recent bids.
4. **Confirm** consignment: transport cost and listing fee are posted.
5. **Watch** the sealed bids revealed at the close.
6. **See** the result: sold at hammer price less deductions, or unsold with a recorded loss.
7. **Decide** next: re-consign, sell privately, or keep the animal.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open auction | Auction day card | - | Auction sheet: lots, species, date, bid climate |
| Consign animals | Animal card or Auction sheet | Animal(s), lot grouping, transport | Animals enter the sale with a listing fee |
| Set reserve | Consignment dialog | Reserve per head or per lot | Reserve recorded with a guidance band |
| Withdraw | Consignment card (before close) | - | Returns the animal; fee policy shown |
| Reveal bids | Auction results | - | Sealed bids shown highest first |
| Accept / settle | Results screen | - | Cash posted net of deductions |
| Re-consign unsold | Unsold card | Next auction | New listing with another fee |

- The reserve is a bounded currency-per-head (or per-lot) field: minimum a floor, maximum a ceiling, default the middle of the suggested band, with the unit chip and the slider and the number field kept in sync; the animal picker shows tag, species, weight and grade with the transport estimate under each, and the auction is chosen from a dated list - never a lot or auction id.
- The lot grouping and reserve mode (per head or per lot) are explicit controls, and switching mode restates the effective per-head number so the same money is never shown two ways at once.

## Screens and panels

- **Auction sheet:** a market-board header (auction house, date, species, buyer demand), lot list with photos/silhouettes, estimated weight and grade.
- **Consignment dialog:** animal picker, group-as-lot option, reserve input with a slider and a guidance band ("recent similar lots cleared 180-210¢/lb"), transport cost estimate and listing fee.
- **Reserve guidance:** a small chart of recent clearing prices with the reserve marker; a plain-language note "At this reserve, roughly 1 in 5 similar lots go unsold last sale".
- **Bid reveal:** sealed bids appear as rows (Bidder A, Bidder B...) with the highest highlighted; a "your reserve" line makes the outcome obvious at a glance.
- **Results panel:** hammer price, commission line, shrink line, yardage line, trucking line, net to you; or "UNSOLD - reserve not met", with the fees and the animal's next option.
- **Empty state:** "No auction scheduled. The next livestock auction is on day 218."

## Feedback and consequences

- **Before commitment:** reserve guidance, the downside if unsold (listing fee, yardage, transport, animal's feed cost until resale) and the likely net at the suggested reserve.
- **After commitment:** journal lines ("Auction: 2 heifers cleared at 195¢/lb, gross $X, commission $Y, shrink $Z, yardage $W, net $V") or ("Reserve not met; animal returned, $N in fees").
- **Warnings:** "Your reserve is above every comparable sale this month", "Transport in heat will increase shrink".
- **Never hide:** deductions or the fact that an unsold auction still costs money.
- **In-dialog receipt:** the results settle on a receipt stage inside the dialog - hammer price, commission, shrink, yardage, trucking and net to you, or "UNSOLD - reserve not met" with the fees already spent - with "Consign another" and "Done"; the deductions are itemized, never collapsed into one net.
- **Deal visible before commitment:** the consignment review shows the reserve, the suggested band, the estimated gross, every deduction as an estimate, the net if sold, and the loss if unsold (listing fee, yardage, transport, feed until resale) in one block before Confirm; each deduction is tagged estimate until the hammer settles it.

## Progression and unlocks

- **New player:** the first auction is a single animal with a suggested reserve and a guaranteed tutorial bid, so the flow is learned without a loss.
- **Mid game:** lot grouping, reserve strategy and multiple species; the player can compare auction versus direct cull sale.
- **Later:** premium sales, buyer demand events and reputation that lifts bids.
- **AI cockpit:** the auction job view unlocks after the player uses AI mode.

## Failure and recovery

- "Your reserve was not met. The animal is yours again and $140 in fees is already spent." -> buttons "Re-consign at a lower reserve" and "Sell privately".
- "This animal does not meet the auction's health requirements." -> "See vet" or "Keep it home".
- "You missed the consignment deadline." -> "Next auction is day 225".
- The unsold card stays in the inbox with the numbers, and the animal's condition and feed cost are visible before re-consigning.

## Workers and automation

- Transport to the auction yard is a hauling work order; the crew panel shows the driver and cost.
- AI mode: the cockpit shows the reserve the model chose, why, the bids and the net proceeds, so a student can compare that choice to their own.

## Accessibility and comfort

- Keyboard path from the auction card through consignment, reserve, confirm and results.
- Bid reveal can be skipped or replayed; reduced motion removes the gavel and stamp animations.
- Deductions are listed as a table with a total, readable by screen readers in order.
- Prices show ¢/lb and total dollars; weights show lb and kg.
- Reserve guidance is a table with a text summary, not only a chart.
- Keyboard path: the auction sheet, animal picks, reserve field and slider, Confirm and the results panel are reachable by Tab in order; Escape closes the consignment dialog with a discard guard and returns focus to the animal card; the bid reveal has a Skip control that is keyboard-reachable and does not steal focus.
- At 360 px the deductions table stays readable (amounts right-aligned, labels wrapping), the bid reveal rows stack bidder above price, and there is no horizontal overflow.
- Axe reports no serious or critical violations with the consignment dialog and the results panel open; the reserve slider has a text alternative naming its value and the band, and the deduction table rows pair each label with its amount for screen readers.

## Player mental model and learnability

- **Prerequisites:** the student has a saleable animal and can read a weight and a price per pound.
- **Likely misconception:** the hammer price is what you receive. Commission, shrink, yardage and trucking are deducted after the hammer.
- **First success:** consign one animal with a guided reserve, watch the bid reveal, and read the net after deductions on the results panel.
- **Teaching order:** auction day, consignment, reserve guidance, the bid reveal, deductions, unsold loss, re-consign or sell privately.
- **Safe practice:** the first auction is a single animal with a suggested reserve and a tutorial bid, so the flow is learned without a loss.

## Usability risks

- **Setting the reserve too high** - prevention: guidance shows a plausible range and "roughly 1 in 5 similar lots go unsold"; recovery: re-consign at a lower reserve or sell privately.
- **Expecting hammer price as net** - prevention: deductions are itemized in the results panel, not a single number; recovery: the journal repeats gross, commission, shrink, yardage and net.
- **Forgetting the animal still costs feed if unsold** - prevention: the reserve dialog shows the downside if unsold, including feed cost until resale; recovery: the unsold card stays in the inbox with those numbers.
- **Reading the bid reveal as rigged** - prevention: the same seed reproduces the same bids on replay; recovery: bids are shown in order with the reserve line.
- **The reserve slider and the number field disagreeing** - prevention: one value backs both controls, and switching per-head/per-lot restates the number; recovery: the review block shows the reserve once, in the mode it will be recorded.
- **Deductions estimated in the preview read as final** - prevention: each line carries an estimate tag until the hammer; recovery: the results panel replaces them with settled amounts and the journal repeats them.
- **An unsold animal looking free to re-consign** - prevention: the unsold card shows the fees already spent and the feed cost; recovery: "Re-consign at a lower reserve" or "Sell privately" are both offered.
- **The reserve band read as the buyer's limit** - prevention: guidance is labelled "recent similar lots", never a reservation price; recovery: the note on odds ("roughly 1 in 5 go unsold") sets the expectation.

## Emotional experience and pacing

- **Before:** anticipation on sale day.
- **During:** tension at the bid reveal, especially near the reserve.
- **After:** elation when the hammer falls your way; a fair, recorded loss when unsold.
- **Peak and ending:** the bid reveal is the peak; the net-to-you results panel is the ending. Remove mystery: every deduction has a line.

## Juice and feedback moments

- **Bid reveal** (level 3): sealed bids flip in order, highest highlighted, with the reserve line; reduced motion: static list; sound: an auctioneer murmur, opt-in.
- **Hammer falls** (level 3): the gavel drops and the net counts down through deductions; reduced motion: final table; sound: a gavel, opt-in.
- **Reserve failed** (level 2): "UNSOLD - reserve not met" with fees shown, not a silent return; reduced motion: static card; sound: none.
- **Reserve slider** (level 1): the marker moves against recent clearing prices and the odds note updates; reduced motion: table; sound: none.

## Open questions

- Do students set a reserve with guidance or ignore it on the first try?
- Is the unsold loss better felt with the animal's feed cost shown?
- Does a replay of the same seed actually help a student learn the reserve decision?

## Acceptance criteria

- [ ] A student can consign an animal, set a reserve and read the result without JSON or tool names.
- [ ] Commission, shrink, yardage and transport are itemized before and after the sale.
- [ ] A reserve-met sale posts net cash after deductions, and the ticket reconciles.
- [ ] A reserve-failed sale leaves the animal unsold, records the loss and keeps it visible in the inbox.
- [ ] Reserve guidance shows a plausible range and the consequences of setting it too high.
- [ ] The animal is removed from the herd only when the sale actually settles.
- [ ] The same seed produces the same bids on a replay, so a student can retry a decision fairly.
- [ ] No caller-supplied price is ever editable in the UI.
- [ ] No raw tool name, JSON, lot id or auction id appears on the auction sheet, consignment dialog or results; animals are named by tag and lots by species and head count.
- [ ] The reserve is bounded, unit-labelled and defaulted to the middle of the suggested band, and one value backs both the slider and the field.
- [ ] The consignment review shows the estimated gross, each deduction tagged estimate, the net if sold and the loss if unsold before Confirm.
- [ ] The results settle on an in-dialog receipt that itemizes every deduction and reconciles to the net posted.
- [ ] An unsold outcome is a recorded loss with the fees shown, not a silent return.
- [ ] A test names the reserve gate: a bid below the reserve cannot settle a sale, and the unsold fees are still charged.

## Core dependencies (out of scope)

- Bid generation from price, reserve fraction and commission rates are engine values; the UI displays the resulting bids and deductions.
- Shrink and yardage rates, and transport welfare rules, come from the livestock/logistics systems.
- Auction scheduling and buyer demand events come from the market calendar.
- Premium sale tiers and buyer standing effects depend on the core auction model.
