# Consequence audit: soybean - gameplay UX prompt

> Adapted from `prompts/consequences/crops/03-soybean.md`. Focus: the Guided Farm experience of a soybean field that is both a cash crop and a soil-building rotation partner - and of what happens when pollination, shatter, moisture or a food-grade promise fails.

## Player fantasy

Beans are the crop that pays you twice: a high-value oilseed this year and a nitrogen credit that shows up in next year's corn. You want to feel both ledgers at once - the pods filling, the hives working the edge, the combine speed that decides how much grain reaches the tank - and you want a failed promise to follow you: a cracked food-grade lot, a wet bin, or a credit that never arrives because the crop failed.

## Goals

- **Baseline:** show field id, stand stage/GDD, plant date, pod-fill water status, light pollination exposure, soil N and weed seedbank, seed stock and opening NAV.
- **Trigger:** name the omission - out-of-window or frost-exposed planting, a flowering spray beside hives, no harvest by Nov 15, a combine set too fast, or a damp bin.
- **Immediate damage:** show the first persisted change: pod loss, a pollination shortfall, infection pressure, compaction, or a lot with grade and moisture.
- **Delayed degradation:** let yield loss, the documented shatter rule, sprout and mycotoxin risk, N-credit ledger movement and night spoilage accumulate under visible bounds.
- **Spread:** show pressure reaching the neighbouring field, the following corn or alfalfa crop, shared machines, bins, apiaries and specialty buyers.
- **Persistence:** prove that seedbank, pathogen pressure, the N credit, lot condition and debts survive the year boundary - and that a phantom credit cannot be minted.
- **Observation:** surface a late window, frost or sprout risk, pollination shortfall, drydown forecast or wet bin with the resolving action.
- **Recovery:** price replant, spray, drying and aeration once, with residual damage kept and no phantom credit.
- **Refusal and valuation:** trace the lot through spot, contract, food-grade, donation and feed at the same grade truth.
- **Settlement:** reconcile seed, the N credit, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk soybean field page (stage, pods, moisture, N), the rotation-credit card that previews the 40 lb/ac N credit and +2% quality for the successor, the pollination card with hive proximity, the harvest card with combine speed, the food-grade gate and the grain bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the field card: pod fill, moisture, pollination exposure, and the successor crop's credit preview.
2. **Choose** to spray, harvest, set combine speed, dry or sell, with the food-grade option visible.
3. **Confirm** after a preview that shows the cost, the grade risk and the credit consequence.
4. **See** the lot, the credit line and the journal update.
5. **Review** the successor's card next season to confirm the credit actually landed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Debits 140,000 seeds/ac; sets stand near 0.875 |
| Scout / spray | Field > Protect | Field, product | Lowers pressure; a bloom spray raises the bee hazard |
| Set combine | Field > Harvest | Speed, header | Trades harvest speed against the shatter loss rule |
| Harvest | Field > Harvest | Field, date | Creates a lot with moisture, grade and cracked seed |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; posts cost and shrink |
| Sell food grade | Market > Sell | Lot, outlet | Applies identity gates and the specialty price |
| Sell crush / feed | Market > Sell | Lot, outlet | Settles at the commodity quote with discounts |
| Dispose | Bin > Disposal | Lot, method | Removes an unsaleable lot with a posted liability |

- **Control specifics:** combine speed is a slider bounded to the header's published band with the field's advisory speed as its default, labelled in mph, and the shatter estimate updates as it moves; the outlet field is a picker of eligible outlets with the food-grade gate written on each disabled row; the bin lot is chosen from a lot list, never typed.
- **Bounds, units and defaults:** seed is a number bounded by stock (whole bushels, default acres x 140,000 seeds/ac); drying target moisture is bounded to the safe band with the current moisture as its default; every quantity carries its unit chip (seeds, bu, %, mph, lb/ac).

## Screens and panels

- **Field header:** stage, GDD to 1,200, stand, pod count, moisture, N and weed pressure.
- **Rotation-credit card:** "This field's successor gets 40 lb/ac N and +2% quality" - with a status of pending, posted or void.
- **Pollination card:** light sensitivity, hive distance and the bloom-spray warning.
- **Harvest card:** estimated moisture, the 0.5 bu/ac shatter rule, cracked-seed risk and the Sep 25-Nov 15 window.
- **Food-grade gate:** the identity requirements, the current lot's status and the fallback price.
- **Grain bin page:** moisture, heat, mould risk and days held.
- **History tab:** the crop's events plus the credit line and where it went.
- **Empty state:** "No soybean field yet. Plant beans from the Crops desk; the next crop will thank you."

## Feedback and consequences

- **Before commitment:** the harvest preview shows the shatter estimate at the chosen speed; the sale preview shows food-grade eligibility and the fallback.
- **After commitment:** a journal line names the outcome ("Combine at 5.5 mph: 0.5 bu/ac shatter") and the lot delta.
- **Warnings:** late window, frost or sprout risk, bloom spray near hives, low pod fill, wet bin, food-grade refusal.
- **Never hide:** a voided N credit, a food-grade downgrade, a cracked lot or a partial recovery.
- **Estimates:** drydown and projected shatter are estimates; the settled ticket is not.
- **Deal before commitment:** the harvest and sale dialogs show one block before Confirm - the round cost, cash before → after, the shatter or grade estimate at the chosen setting, and the N credit at stake.
- **In-dialog receipt:** confirming does not close into a toast; the dialog keeps a receipt with the lot, bushels or pounds, grade, moisture, the shatter line, the credit status (pending, posted or void) and a "Do another" action until dismissed.

## Progression and unlocks

- **First season:** plant in the optimum, harvest one lot and sell it.
- **Second step:** watch the 40 lb/ac credit and +2% quality appear on the next crop; lose a credit to a failed stand.
- **Later:** food-grade and high-oleic contracts, hive placement, and consecutive-bean pathogen pressure.

## Failure and recovery

- "Frost at R2 cut the flower set." -> Replant or accept the thinner crop; the credit shrinks with the stand.
- "You sprayed at bloom with hives adjacent." -> The bee hazard lowers set; record the loss and move the hives next time.
- "The combine is set too fast; pods are shattering." -> Slow down or accept the loss.
- "The bin is mouldy; food grade is refused." -> Dry, then route to crush or feed.
- "The successor did not receive the credit." -> Open the rotation card and recheck the crop history.
- Every refusal keeps the lot selected and names the next valid outlet.

## Workers and automation

- Harvest shows the combine, header and crew; the speed setting is a player choice, not a hidden default.
- The plan queue can stage scout -> spray -> harvest -> dry, and pauses at a weather block with the reason.
- Hive placement is a booking with a date and a cost, shown on the pollination card.

## Accessibility and comfort

- Keyboard path: Crops desk -> soybean field -> tab -> action -> confirm.
- Pollination, food grade and credit status are icon plus text, never colour alone.
- Numbers in bu/ac, lb/ac of N, %, ¢/bu and bushels, tabular; the credit is shown in lb/ac, not a vague bonus.
- Reduced motion stops the pod-fill animation; sound is opt-in.
- Plain copy for shatter, cracked seed, high-oleic and identity-preserved, with first-use tooltips.
- **Mobile and a11y gates:** the field page, harvest card and sale gate hold at 360 px with no horizontal overflow; sliders, steppers and outlet rows keep 44 px targets; axe reports no serious or critical violations with the harvest dialog open; each control's accessible name matches its visible label ("Combine speed", "Outlet", "Target moisture").

## Player mental model and learnability

- **Prerequisites:** beans fix nitrogen and leave a credit; pollination is light but real; a fast combine loses grain.
- **Likely misconception:** "the credit is automatic." The successor's card must show the credit as pending, posted or void, tied to this field's outcome.
- **First success:** harvesting a clean lot and seeing the credit post to next year's corn.
- **Teaching order:** plant window -> pollination -> combine speed and shatter -> moisture and storage -> food-grade gate -> rotation credit -> consecutive-bean pressure.
- **Safe practice:** Practice mode; a food-grade lot can be routed to crush without a penalty beyond the price.

## Usability risks

- **The credit is assumed and double-counted** - prevention: one card owns the credit and shows its source field; recovery: the history reconciles it to a single line.
- **A wet lot is relabelled food grade** - prevention: the gate reads moisture, grade and identity together; recovery: every outlet refuses or discounts the same lot.
- **Combine speed is hidden in a submenu** - prevention: the harvest card exposes the shatter trade-off; recovery: the ticket itemises the loss.
- **Pollination looks binary** - prevention: the card shows exposure as a band, not a yes/no; recovery: the hive booking explains the change.
- **The harvest dialog traps the player** - prevention: Escape closes it with a discard guard and focus returns to the harvest card; recovery: the draft is kept and the card offers "resume preview".
- **A drydown estimate is read as the settled moisture** - prevention: the bin page styles it as an estimate with a dotted underline and shows the measured value on receipt; recovery: the receipt reconciles the estimate with the moisture and shrink actually charged.

## Emotional experience and pacing

- **Before:** quiet confidence - beans are the reliable rotation crop.
- **During:** attention to pod fill, hives and the combine setting.
- **After:** satisfaction when the credit posts; a sting when food grade is refused.
- **Peak and ending:** the peak is the successor's credit card turning green; the ending is the year-boundary rotation review. Remove complacency, keep the reward.

## Juice and feedback moments

- **Credit posts** (level 3): the successor card fills with 40 lb/ac N and +2%, one clean count-up; reduced motion: final numbers; sound: a low warm tone, opt-in.
- **Hives arrive** (level 2): a small marker moves to the field edge; reduced motion: static marker; sound: soft buzz, opt-in.
- **Food-grade ticket** (level 3): the premium and the deductions settle on one ticket; reduced motion: final ticket; sound: one bright chime, opt-in.

## Open questions

- Should the N credit be shown on this year's card or only on the successor's?
- How much combine-speed detail is teachable before it feels like tuning a spreadsheet?
- Does a food-grade refusal teach identity preservation better than the premium does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The rotation card shows the 40 lb/ac credit and +2% quality as pending, posted or void.
- [ ] The harvest card shows the shatter trade-off before the combine speed is committed.
- [ ] A bloom spray near hives shows the pollination hazard.
- [ ] A food-grade lot cannot be relabelled after a moisture or grade failure.
- [ ] The credit and the pathogen pressure survive the year boundary without double-posting.
- [ ] Combine speed is a bounded, mph-labelled slider with a default, and its shatter estimate updates before Confirm.
- [ ] The harvest dialog ends in a receipt that keeps the lot, grade, moisture, shatter line and credit status on screen.
- [ ] A value the engine has not published (drydown, hive distance, an unposted credit) reads "not published" or "pending", never 0.
- [ ] The field page, harvest dialog and sale gate have no horizontal overflow at 360 px and no serious or critical axe violations.
- [ ] A dialog test names the trap: Escape from the harvest dialog returns focus to the harvest card with the draft intact.

## Core dependencies (out of scope)

- The N credit, rotation quality and pathogen pressure are engine agronomy; the UI displays them.
- Pollination sensitivity and the bee hazard factor are engine models.
- Food-grade identity gates, grade discounts and settlement are engine and catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
