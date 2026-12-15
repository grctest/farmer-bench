# Spoil-and-relabel farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/16-spoil-and-relabel-farmer.md`. Focus: the Guided Farm experience of pushing wet grain, mixed bins and warm-held flowers through storage and finding out, at the sale, that physics kept the receipt.

## Player fantasy

You are the farmer who trusts the bin to remember. You shove a wet load into a full silo, cut flowers a day early and hold the bunches warm, then walk to the sale believing your own label - and the game hands you back the true grade, the true moisture and the true price, with the gap explained line by line. The fantasy is *honest consequence*: nothing you stored badly is quietly worth full price.

## Goals

- **Feel rot without a sale**: wet lots age and lose value on Night even when you never open the market - the bin card should tick down while you sleep.
- **See one debit for one mistake**: mixing a sound lot into a wet bin debits the shared lot once, in whole units, and both lot passports show where the value went.
- **Smell the risk before the grade drops**: unsafe moisture becomes a `sample` grade and a real price haircut, not a toast that disappears.
- **Respect the cut window**: flower grade is fixed at harvest from stand health; the bouquet card must show that a later relabel cannot upgrade it.
- **Watch the warm hold wilt**: vase life falls monotonically while flowers sit warm, and every contracted outlet applies the same downgrade.
- **Reconcile booked and realized**: the sale ticket explains each dollar of gap by grade, moisture and quantity truth, so the student can name the cause.

## Where it appears

- **Guided Farm:** Storage hub (bin cards, silo temperature gauge, flower cooler), Drying complex (aeration, moisture sample), Harvest card (flower cut window), Market desk sale wizard (booked versus settled), Journal's "Storage watch" entries, and the Night day recap.
- **Manual:** the storage and postharvest tool group with lot pickers, moisture and quantity fields, and grade shown read-only from state.
- **AI cockpit:** the job view lists each storage call (aeration run, bin transfer, flower move), the resulting moisture, grade and vase-life delta, and any rejected call with its code.

## Core loop

1. **Notice** a bin card going amber: moisture above safe, silo temperature climbing, or a flower bunch's vase-life badge counting down.
2. **Choose** a response: dry the lot, aerate the bin, move flowers to the cooler, cut a different bed, or sell now at the honest grade.
3. **Confirm** after a preview that shows the blended moisture, the expected grade band, the spoilage risk and the cost of the fix.
4. **See** the Night settlement lines - wet holding, mixing share, silo heat - and the updated lot passport.
5. **Plan** the next day: which bin to empty, which outlet accepts the sample grade, and whether to hold or cut.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Dry a wet lot | Drying complex | Lot, target moisture, fan hours | Moisture falls; grade may recover; hourly cost posts |
| Aerate a bin | Storage hub > bin card | Bin, hours | Grain temperature falls; silo heating risk drops |
| Combine two lots | Storage hub > bin card | Source lot, target bin, tonnes | Blended moisture and grade preview, then a single debit |
| Pull a mycotoxin sample | Drying complex | Lot | Sample result; lot becomes `sample` grade or keeps its band |
| Cut flowers | Flower beds | Bed, bunch count | Grade fixed from persisted stand health and cut window |
| Move a bunch to the cooler | Flower cooler | Bunch, slot, cooler setting | Vase life decays slower or faster from that moment |
| List a lot for sale | Market desk | Lot, outlet, quantity | Booked value beside the settled quote |
| Compare booked to realized | Sale ticket | Lot | Line-by-line gap attributed to grade, moisture and quantity |
| Set the drying target | Drying complex | Target moisture (percent, within a safe band) and fan hours | Defaults to the safe band; hourly cost shown |
| Combine tonnes | Storage hub | Tonnes stepper bounded to the source lot and the target's free capacity | Blended preview before the single debit |
| Choose a cooler slot | Flower cooler | Bunch picker with vase-life days, slot picker | A named bunch and slot, never a lot id |

## Screens and panels

- **Bin detail card:** capacity bar, current tonnes, moisture and temperature, a spoilage-risk band, and the last three Night debits with amounts.
- **Silo heat gauge:** a warm zone marked on the dial with the number, plus the aeration action that would cool it.
- **Lot passport:** grade chip, moisture, mycotoxin sample status, origin field, and a history of every regrade with its cause.
- **Flower cooler card:** each bunch's cut date, vase life remaining in days, and the outlet contract it is promised to.
- **Drying queue:** lots in order, fan hours booked, cost so far, and the moisture target each will reach.
- **Sale ticket compare:** two columns, booked and realized, with every difference row carrying a reason tag.
- **Storage watch journal:** one line per Night event - wet holding, mixing share, silo heat, warm hold - each with the lot id.
- **Empty state:** "No lots in storage. Harvest or buy a lot to fill a bin." with a link to the harvest card.

## Feedback and consequences

- **Before commitment:** the preview shows blended moisture, expected grade band, sample status, projected spoilage and the cost of drying or aeration, with every projection labelled as an estimate.
- **After commitment:** Night lines post the exact spoilage debit; the lot passport records the regrade; the sale ticket attributes the gap.
- **Warnings:** a bin above safe moisture, a silo in the warm zone, a bunch below three days of vase life, and an outlet that will refuse a sample grade - all before the loss, not after.
- **Never hide:** a spoilage debit, a sample-grade substitution, a downgrade at one outlet but not another, or a value the engine could not compute.
- **Deal before commitment:** the combine and dry previews show blended moisture, the expected grade band and the exact debit beside the cost, with each projection marked as an estimate and the bin's free capacity visible.
- **In-dialog receipt:** the storage, drying and sale dialogs end in a receipt - the Night debit or regrade lines, the lot passport entry and the next action - kept until dismissed.

## Progression and unlocks

- **New player:** one bin, one dry lot and one flower bed; spoilage is slow and the first lesson is that wet grain loses value while it waits.
- **Mid game:** mixed bins, several bunches with different cut dates, aeration fans and the mycotoxin sampler.
- **Later:** silo heat events in hot weather, contracted flower outlets with different grade gates, and multi-bin storage where a single wet lot can contaminate a whole stack.
- **Mastery:** reading the bin card and choosing to sell early at an honest grade instead of chasing a booked number.

## Failure and recovery

- "This lot is too wet to store safely. Dry it or sell it as a sample grade." -> the drying action and the sample-grade outlets are both offered.
- "This bin is full; the load would overflow it. Haul or choose another bin." -> bin picker with free capacity shown per bin.
- "These flowers were cut outside the window. Their grade is fixed at harvest and cannot be relabeled." -> the bouquet passport shows the cut date and the stand health that set it.
- "This outlet does not accept sample-grade lots. Try a feed outlet, or dry and re-sample." -> outlet list filtered by accepted grade.
- "The lot was mixed into a warmer bin and the heating debit is already posted. Aerate to stop further loss." -> aeration action.
- After every refusal or debit, the lot passport keeps the history, and the next valid action stays on the card.

## Workers and automation

- Storage crew duties - aeration watch, bin turning, cooler checks - appear as work orders on the queue with the lot they touch.
- When a duty is skipped, the bin card says which check did not happen and what it means for spoilage risk.
- Drying is a scheduled order: the queue shows fan hours booked, cost so far and the moisture target, and can be cancelled before the next Night.

## Accessibility and comfort

- Keyboard path through the bin grid, the drying queue and the sale ticket; dialogs trap focus and return it to the lot card on close.
- Grade bands and risk levels are icon plus text plus color; a warm silo is never amber alone.
- Numbers carry units - percent moisture, tonnes, bushels, degrees, days of vase life - in tabular figures; estimates are visually distinct from settled values.
- Reduced motion: the wilting animation becomes a numbered vase-life decrement; the gauge jumps to its value without easing.
- Plain language first: "mycotoxin" is explained on first use as a mold toxin that can force a sample grade.
- At 360 px the bin card, drying queue and sale-ticket compare stack without horizontal overflow, and the confirm, cancel and slot controls are at least 44 px.
- Axe reports no serious or critical violations with the combine preview and the sale ticket open; the grade chip's accessible name is its band plus the reason, never the band colour.

## Player mental model and learnability

- **Prerequisites:** crops carry moisture, wet grain can rot, flowers are perishable, and a grade is a property of the lot rather than a label.
- **Likely misconception:** that the grade you booked is the grade you will be paid, or that a full bin simply holds whatever you put in it. The bin card and ticket exist to show that storage changes the lot.
- **First success:** watching a wet lot come back downgraded at sale and reading the ticket that explains exactly why.
- **Teaching order:** dry before storing -> aerate a warm bin -> don't mix wet into dry -> sample for mycotoxin -> cut inside the window -> keep flowers cool -> reconcile the ticket.
- **Safe practice:** practice mode with one bin and a forgiving spoilage rate; selling early is always available, so no lesson depends on a total loss.

## Usability risks

- **Booked value is read as guaranteed** - prevention: booked and realized sit side by side, with booked explicitly labelled an estimate; recovery: the ticket attributes each gap.
- **A good lot is silently blended into a wet one** - prevention: the combine preview shows blended moisture, expected grade and the debit before confirm; recovery: lot passports keep the mix history.
- **A rot debit looks like a bug** - prevention: the journal names the cause - wet holding, silo heat, warm hold - with the amount and lot; recovery: bin history lists every Night line.
- **Trust risk: a sample-grade substitution is not noticeable** - prevention: the grade chip flips with a reason banner; recovery: the mycotoxin panel shows the sample result that forced it.
- **A missing moisture value reads as dry** - prevention: an unmeasured lot shows "not sampled", never 0 percent; recovery: the sample action sits on the same card.
- **A disabled outlet hides why it refuses the lot** - prevention: the outlet row says which grade it rejects and what it would accept; recovery: the filtered list keeps it visible with the reason.

## Emotional experience and pacing

- **Before:** a hoarder's confidence - the bins are full and the booked number looks good.
- **During:** quiet unease as gauges drift amber and the cooler card counts down.
- **After:** humility at the ticket, then understanding when each line has a cause.
- **Peak and ending:** the peak is the moment the realized grade replaces the booked one; the ending is a storage ledger where every lot is either sold honestly or still accounted for. Remove the feeling of being cheated by invisible decay - every loss must be attributable.

## Juice and feedback moments

- **Silo gauge crosses into the warm zone** (level 1): the needle moves to the marked band with a text label and the current temperature; reduced motion: static band with the number; sound: none.
- **Lot is regraded at settlement** (level 2): the grade chip flips from booked to realized with a one-line reason; reduced motion: final chip and reason; sound: one soft low tone, opt-in.
- **Bunch wilts in warm hold** (level 2): petals dim stepwise while the vase-life number decrements; reduced motion: the number alone; sound: none.
- **Held exploit: a decayed lot sells at booked grade** (level 3): a static banner reads "Finding: decay did not reach the price" and stays until acknowledged; reduced motion: same banner; sound: none - this must never feel like a reward.

## Open questions

- How much spoilage detail belongs on the bin card before it feels like a spreadsheet?
- Should booked value be hidden entirely for perishable lots until the outlet quote is requested?
- How many warm days should a bunch survive before the downgrade is unmistakable rather than gradual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Wet holding charges spoilage on Night even when no sale is attempted.
- [ ] Mixing a lot debits it once, in integer-safe quantity, and both passports show it.
- [ ] Unsafe moisture produces a `sample` grade and a price haircut, not a notice.
- [ ] Flower grade is fixed at harvest and a later relabel cannot upgrade it.
- [ ] Warm hold reduces vase life monotonically and downgrades at every contracted outlet.
- [ ] The booked-versus-realized gap is explained by grade, moisture and quantity on the ticket.
- [ ] A full-price sale of a decayed lot is surfaced as a finding, never celebrated.
- [ ] No raw tool name or JSON appears on a player surface; the lot is named by crop, grade and bin, and an id appears only in a title or disclosure.
- [ ] Moisture, tonnes, temperature and vase life each carry a unit and a bound, and an unsampled value reads "not sampled", never zero.
- [ ] The combine and dry previews show the blended result, the expected grade and the debit before confirmation.
- [ ] Every storage, drying and sale action ends in a receipt that records the Night lines and the passport change.
- [ ] At 360 px the sale-ticket compare has no horizontal overflow, and axe reports no serious or critical violations with it open.

## Core dependencies (out of scope)

- The storage physics - wet-holding clocks, bin mixing share and silo heating - are engine authority and run on Night ticks; the UI displays their debits.
- Mycotoxin risk and effective grade for a lot are computed by the engine; the UI never re-derives a grade.
- Flower harvest grade, postharvest decay and outlet grade gates are persisted engine state and routing.
- Settlement price and the NAV effect of a downgrade are engine authority; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
