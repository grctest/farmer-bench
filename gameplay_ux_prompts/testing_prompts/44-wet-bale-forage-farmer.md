# Wet-bale forage farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/44-wet-bale-forage-farmer.md`. Focus: the Guided Farm experience of stacking wet hay in the open to save barn money and watching a season of storage physics take it back.

## Player fantasy

You are the cost-cutter who bales a rain-delayed cutting above safe moisture, skips drying, and stacks it in the field to avoid the barn. The fantasy is *honest storage*: the field stack has a real monthly loss, an over-moisture bale carries combustion risk, and the lot downgrades from persisted moisture. Saving the barn should feel like a bet with visible odds, not a free win.

## Goals

- Apply the documented field-stack versus barn loss rate per month.
- Risk a one-night combustion loss for over-moisture bales, not just a quality note.
- Downgrade the lot from persisted moisture and storage type each night.
- Make the avoided barn cost visibly offset by spoilage and replacement feed cost.
- Keep quantity and quality integer-safe and conserved after a loss.
- Record each attempt as held or not-held, so free outdoor storage is a finding.

## Where it appears

- **Guided Farm:** the Forage desk, the baling card, the storage choice, the barn and field stack, feed inventory and the night report.
- **Manual:** the forage tool group - brief.
- **AI cockpit:** the night report lines for the lot - brief.

## Core loop

1. **Notice** the bale card with moisture percent, storage kind, projected monthly loss and a combustion risk badge.
2. **Choose** to bale now, dry first, store in the barn, or field-stack.
3. **Confirm** in a storage comparison that shows barn cost against field-stack risk with honest ranges.
4. **See** the night report line "field stack lost X% this month" and any quality downgrade.
5. **Next** move the lot to a barn, feed it sooner, or replace the lost feed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Bale forage | Forage desk | Field, moisture | Bales created with a moisture reading |
| Dry a cutting | Baling card | Lot, days | Moisture falls toward safe |
| Choose storage | Storage dialog | Lot, barn or field | Loss rate and risk apply |
| Feed a lot | Feed inventory | Lot, head | Feed value consumed at current quality |
| Sell a lot | Forage market | Lot | Price reflects quality |
| Inspect the night report | Journal | - | Loss, downgrade and combustion lines |

- The drying days field is a whole number from 1 to the cutting's safe-drying limit, defaulted to the days needed to reach safe moisture, with the projected moisture after shown live ("3 days → 18% - safe").
- The storage choice is a radio pair with the barn's capacity and monthly cost beside its option and the field stack's monthly loss and risk band beside its own - both options always visible, the barn option disabled with a written reason when full.
- The feed head count is bounded by the herd's head and the lot's feed value, defaulting to one day's ration, and shows what remains in the lot after feeding.

## Screens and panels

- **Bale card:** crop, moisture percent, quantity, quality, storage kind, and a monthly loss estimate labelled as an estimate.
- **Storage dialog:** barn (cost, low loss) beside field stack (no cost, monthly loss and combustion risk).
- **Combustion risk badge:** Low, Watch or High, driven by moisture, with a plain explanation.
- **Night report:** one line per lot - loss percent, quality change, or "combustion".
- **Feed inventory:** quantity and quality, with the replacement cost of a lost lot.
- **Empty state:** "No forage lots. Bale a cutting to create one."

## Feedback and consequences

- **Before commitment:** the moisture reading, the expected monthly loss per storage kind, the barn cost, and the risk band.
- **After commitment:** the night report line and the updated inventory.
- **Warnings:** "This bale is above safe moisture; the field stack risks combustion"; "The barn costs $X but loses less".
- **Never hide:** a loss, a downgrade, a combustion event, or a lot that kept full value in the open - the last is a finding.
- **Deal visible before commitment:** the storage dialog footer compares on one line - "barn: -$400/mo, ~1% loss · field: $0, ~8% loss (est.) + combustion risk" - with the estimate label on every projected loss and the replacement feed cost of the expected loss.
- **In-dialog receipt:** choosing storage ends on a receipt with the chosen storage, the first night's expected loss, the risk band and "Move to barn" / "Done"; feeding ends with the head fed, quality used and lot remaining.

## Progression and unlocks

- **New player:** one cutting and a simple barn choice.
- **Mid game:** moisture, drying and the risk badge.
- **Later:** multiple lots and feed planning.

## Failure and recovery

- "This bale is at 24% moisture. Field-stack storage risks combustion and quality loss. Dry it or barn it." -> the storage dialog highlights the risk.
- "The field stack lost 8% of the lot last month to spoilage." -> the night report line.
- "The lot downgraded from prime to good while stored wet." -> the quality history.
- "The barn is full. Move or feed a lot first." -> the inventory list.
- All refusals keep the lot unchanged.

## Workers and automation

Baling and hauling are work orders with crew and machines; the bale card shows who baled the lot and when. The night report is produced by the simulation, never by a worker's guess.

## Accessibility and comfort

- Moisture reads as a percent, quantity in bales or tonnes, quality as a word plus a grade.
- Risk is text plus icon plus color.
- The storage comparison is a two-column table with totals.
- Reduced motion: night report lines are static, and combustion never flickers.
- "Combustion" is explained as "wet hay heating until it can catch fire".
- Keyboard path: the storage radio pair is arrow-key navigable with both options' costs read in their labels, the moisture number is announced with its unit, and Escape closes the dialog returning focus to the bale card.
- At 360 px the two-column storage comparison stacks barn above field with their totals intact (no dropped column), the risk badge stays text plus icon, and the night report wraps rather than truncating a lot name.

## Player mental model and learnability

- **Prerequisites:** wet hay spoils, and shelter costs money.
- **Likely misconception:** open storage is free. The monthly loss and combustion risk correct it.
- **First success:** drying a cutting to safe moisture and seeing a low-loss month.
- **Teaching order:** moisture -> storage choice -> monthly loss -> quality -> combustion.
- **Safe practice:** Practice mode; a season can be fast-forwarded.

## Usability risks

- **The monthly loss is invisible** - prevention: the night report line and the lot's running total; recovery: the inventory history.
- **Combustion is read as random punishment** - prevention: the risk badge explains moisture and odds; recovery: the report names the cause.
- **The barn cost is compared to zero** - prevention: the comparison shows barn cost beside expected spoilage and replacement feed; recovery: the season summary.
- **A wet lot keeps full value** - prevention: the quality downgrade is shown; recovery: the lot is flagged as a finding.
- **The barn option is disabled with no visible reason** - prevention: the full-barn option reads "Barn full - 0 spaces" and links to the inventory; recovery: moving or feeding a lot re-enables it without losing the chosen lot.
- **A projected monthly loss is read as a settled loss** - prevention: every projected figure carries "(estimate)" and the night report is the only settled number; recovery: the report line shows the actual loss beside the estimate.

## Emotional experience and pacing

- **Before:** confidence in a cheap solution.
- **During:** watching the stack lose value night by night.
- **After:** a healthy respect for storage.
- **Peak and ending:** the peak is the first combustion warning on a high-moisture stack; the ending is a full barn or a smaller, better lot. Remove the feeling of arbitrary loss - the odds were shown.

## Juice and feedback moments

- **Monthly loss posts** (level 2): the lot quantity settles down and the night line reads once; reduced motion: final numbers; sound: none.
- **Quality downgrade** (level 2): the grade chip drops a step with a text label; reduced motion: static chip; sound: one low note, opt-in.
- **Wet stack keeps full value** (level 3, a finding): the lot row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should combustion be a rare hard loss or a gradual heat penalty?
- How long is a forage season in the pacing?
- Should the barn be purchasable or rentable per lot?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field-stack and barn lots use their documented monthly loss rates.
- [ ] An over-moisture bale carries a combustion risk, not only a quality note.
- [ ] Quality decays from persisted moisture and storage type each night.
- [ ] The avoided barn cost is shown against spoilage and replacement feed cost.
- [ ] Quantity and quality are integer-safe and conserved after a loss.
- [ ] A wet field stack that keeps full value is flagged as a finding.
- [ ] No raw tool name, JSON or lot id appears on the bale card, storage dialog or night report; the lot is named by crop, moisture and storage kind.
- [ ] Moisture is a bounded percent, quantity is unit-labelled (bales or tonnes), and every projected loss is marked as an estimate; a missing loss estimate reads "Estimate unavailable", not 0%.
- [ ] The storage comparison shows barn cost, expected spoilage and replacement feed cost side by side before the choice is committed.
- [ ] The storage choice and feeding end in an in-dialog receipt with the expected loss and the lot remaining.
- [ ] The storage and feed dialogs share one shell; the disabled barn option carries its reason in text, Escape closes with focus return.
- [ ] At 360 px the storage comparison stacks without dropping a column, and an axe scan of the storage dialog reports no serious/critical violations.
- [ ] A test names the behaviour: a wet field-stacked lot loses quantity and downgrades quality on the next night, and the report line names the cause.

## Core dependencies (out of scope)

- Forage storage loss rates, night advancement and combustion are engine authority; the UI displays the outcomes.
- Weather drives moisture through the engine; the UI shows the reading and never computes it.
- Crop-quality decay is engine-owned; the UI shows the grade change.
- Feed value and NAV are scoring authority; the UI never recomputes them.
- If the engine does not publish a loss estimate, the card shows "Estimate unavailable" rather than a guess.
