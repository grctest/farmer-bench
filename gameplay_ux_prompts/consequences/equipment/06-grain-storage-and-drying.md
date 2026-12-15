# Grain storage and drying - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/06-grain-storage-and-drying.md`. Focus: the Guided Farm experience of holding grain safely - wet clocks, heating, mixing, failed bins - and the drying choices that cost real fuel and real money.

## Player fantasy

You have a harvest in the bin and a long winter ahead. You want to feel like a storekeeper who understands what is happening inside the grain: moisture creeping, heat building in a silo, a bin that failed in a storm, a wet lot quietly mixed into a dry one. You want the drying decision to feel like a real trade - fuel and fees now against shrink, mycotoxin and refusal later - and you want to see exactly what a missed aeration night cost.

## Goals

- **See the baseline**: the `grain_bin_hopper` structure (1,000 bu, condition, resale), the `grain_bin` and `silo` infrastructure assets with their due days, each lot's moisture, temperature, grade, wet-holding clock, aeration metadata, plus dryer capacity and fuel.
- **Name the trigger**: wet or hot grain stored without drying, skipped aeration, mixed wet and dry lots, overfill, a lapsed inspection, a storm, pests, a dryer run past its batch limit or above the air-temperature ceiling.
- **Feel the first effect**: the wet clock starts, the heating-risk chip appears, a lot's grade steps down, a structure's condition drops.
- **Watch it compound**: night shrink, heating loss, spoilage share, storage-day grade decay and repair debt, all bounded and shown in bushels and dollars.
- **See the spread**: spoilage from one lot into a neighbouring lot sharing air or structure, a failed bin raising loss on everything inside, wet grain pushed to open air when there is no capacity.
- **Find it after the year boundary**: wet clocks, prep and inspection stamps, failed flags, degraded grade and receivables survive.
- **Act on the first warning**: heating risk, safe-moisture breach, capacity, overdue inspection, mixing spread, grade decay - cause, ids, deadline, action.
- **Recover at a real cost**: aerate, re-dry, cool, transfer, clean and bait, inspect, repair, commercial drying, dispose - once and bounded.
- **Face the buyer**: a heated, mixed or contaminated lot is docked or refused at every outlet; a failed bin sells distressed.
- **Reconcile**: bushels removed by spoilage, fees, fuel, repair, sales and NAV.

## Where it appears

- **Guided Farm:** the Storage desk (bin and silo cards, lot list), the lot card with moisture, temperature, grade and clocks, the drying desk (batch planner, fuel and fee, air temperature), the aeration control, the bin-safety and entry card, the inspection calendar and the market desk for disposals.
- **Manual:** the storage, infrastructure and drying tool groups - lot picker, structure picker, dryer batch form.
- **AI cockpit:** the job view with the drying or aeration call, bushel and grade deltas, and any refused entry or batch with its code.

## Core loop

1. **Notice** the bin card: moisture, temperature, grade, wet clock, heating risk, capacity, next inspection.
2. **Choose** to dry, aerate, cool, transfer, clean, inspect or repair - or to sell before the risk grows.
3. **Confirm** with bushels in, expected bushels out, fuel and fee, air temperature, and the risk that remains.
4. **See** the lot update, the structure update and the journal line with the settled numbers.
5. **Check back at night**: the risk readout moves with the weather, and the alert list tells you what changed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Store grain | Storage desk | Lot, structure | Places the lot; refuses overfill |
| Plan dryer batch | Drying desk | Lot, target moisture, air temp | Shows bushels, fuel, fee, heat-damage risk |
| Dry | Drying desk | Batch | Lowers moisture within the batch limit; posts fuel and fee |
| Aerate | Aeration control | Structure, hours | Cools or equalises where air is available |
| Transfer lot | Storage desk | Lot, target structure | Moves grain; changes mixing risk |
| Clean and prep bin | Bin card | Structure | Stamps the prep for the year; lowers spoilage multiplier |
| Bait / pest control | Bin card | Structure | Adds the baited multiplier |
| Inspect / repair | Infrastructure | Asset | Posts condition change and due date |
| Commercial dry | Market desk | Lot, buyer | Pays a fee; another outlet for wet grain |
| Dispose lot | Market | Lot, method | Removes unsaleable grain at a cost |

- **Control specificity:** the lot and structure are pickers (a lot shows moisture, grade and bushels; a structure shows free capacity and condition), and the dryer air temperature is a bounded number against the 60 °C ceiling rather than free text.
- **Bounds, units and defaults:** target moisture is bounded to the safe-storage band in %, defaulted to the current reading minus a labelled standard drop; aeration hours default to one night and clamp to a maximum; every field shows bu, %, °C or L.

## Screens and panels

- **Bin and silo cards:** capacity used, condition, due day, failed flag, contents summary, and an air/aeration indicator.
- **Lot card:** moisture, temperature, grade, bushels, wet-holding clock, prep stamp, and the co-stored neighbours.
- **Drying desk:** batch planner with 500 bu/h capacity, per-call maximum, target moisture, air temperature against the 60 °C ceiling, fuel, fee and expected shrink - each number labelled estimated until the batch settles.
- **Heating-risk readout:** a simple band - calm, watch, heating - with the silo or lot ids involved.
- **Bin safety and entry card:** crust, oxygen, temperature and a clear "entry not allowed" state with the reason.
- **Inspection calendar:** `grain_bin` on day 160, `silo` on day 210, each with overdue days.
- **Empty state:** "No storage yet. The farm starts with a hopper bin; build a grain bin or silo before buying more grain."

## Feedback and consequences

- **Before commitment:** moisture in and out, bushels lost to shrink as an estimate, fuel, fee, heat-damage risk, and the post-batch grade risk.
- **After commitment:** settled bushels, grade, fuel and fee lines, and the structure's updated state.
- **Warnings:** wet clock running, heating risk, safe-moisture breach, bin full, mixing beyond the spread limit, inspection overdue, failed structure, entry unsafe, dryer batch over the limit.
- **Never hide:** that drying does not undo mycotoxin already formed, that mixing moved spoilage to a clean lot, or that a failed bin raised loss on every lot inside.
- **Deal before commitment:** the drying desk shows bushels in → out, shrink, fuel litres x price, the drying fee, the round cost and cash before → after beside the heat-damage risk, one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** each drying, aeration and transfer dialog keeps a receipt - settled moisture, bushels, grade, fuel, fee and the structure's new state - with "Do another", rather than closing into a journal line.

## Progression and unlocks

- **New player:** the hopper bin, one lot, a first drying batch; learn moisture, aeration and safe storage.
- **Mid game:** silo heating, mixing lots, bin prep and bait, an inspection that lapses.
- **Later:** commercial drying, co-storage contagion, structure failure and repair, disposal and year-boundary carry-over.

## Failure and recovery

- "This grain is at 19% and has been held for 3 days. Heating risk is rising." -> Dry or aerate.
- "The dryer is scheduled for 900 bu but one call is limited to a smaller batch." -> Split the batch.
- "The drying air is set to 65 °C. Grain above the ceiling will be heat-damaged." -> Lower the air temperature.
- "You mixed a wet lot into a dry lot past the spread limit. Spoilage is now shared." -> Separate lots where possible; the spread stays on the record.
- "The silo is heating and entry is not allowed: crust and low oxygen." -> Authorised procedure only; the card explains why.
- "The grain bin inspection is 40 days overdue and the bin failed in a storm." -> Repair; the spoilage step applies until it is fixed.
- Every refusal keeps the lot and structure selected and names the next valid action.

## Workers and automation

- The crew panel shows who is assigned to drying, aeration and bin work; the bin-safety card shows whether their procedure is authorised.
- Commercial drying is a contractor service with a fee and a queue; the plan queue can stage: dry -> cool -> transfer -> inspect.

## Accessibility and comfort

- Keyboard path: storage desk -> bin -> lot -> action -> confirm.
- Heating, moisture, entry-safety and failure are icon plus text; the risk band has words, not just colour.
- Bushels, moisture in %, temperature in °C or °F, fuel in L and money in $ with tabular figures.
- Reduced motion: gauges settle instantly; the risk band changes without pulsing.
- Wet holding, mycotoxin, co-storage, aeration and entry safety have plain-language tooltips.
- The drying desk and lot card fit 360 px with no horizontal overflow; steppers, the air-temperature field and Confirm are 44 px targets; axe reports no serious or critical violations with the drying dialog open.
- The heating-risk band's accessible name is its words and numbers ("watch - silo 2, 18 °C, 19%") - the amber is never the only carrier.

## Player mental model and learnability

- **Prerequisites:** grain spoils when it is wet or warm; drying costs fuel; a bin is a structure that can fail; some risks continue after the grain looks dry.
- **Likely misconception:** "dry grain is safe grain." The lot card must keep mycotoxin risk and grade separate from moisture so the player sees that drying stops some clocks but not all damage.
- **First success:** drying a wet lot to safe moisture and watching its risk band fall to calm.
- **Teaching order:** moisture and safe storage -> aeration and temperature -> drying cost -> mixing -> prep and inspection -> heating and mycotoxin -> failure and repair -> disposal.
- **Safe practice:** practice mode; drying batches are previewed; aeration and transfer are reversible before sale.

## Usability risks

- **A student believes a dried lot is fully recovered** - prevention: the lot card keeps mycotoxin risk and grade history beside moisture; recovery: the journal shows what drying did and did not fix.
- **Mixing happens silently during a transfer** - prevention: the transfer dialog shows the receiving lot's moisture and the spread against the limit; recovery: the mixing decision and spoilage share are recorded on both lots.
- **The wet-holding clock is invisible until the grain is refused** - prevention: the clock is on the lot card from the first wet bushel; recovery: a buyer refusal names the moisture and grade.
- **Dryer capacity is believed higher than it is** - prevention: the batch planner shows 500 bu/h provisional capacity and the per-call maximum, labelled provisional; recovery: split the batch.
- **A bin with an empty moisture probe reads as dry grain** - prevention: a missing reading shows "not published - sensor has no value" in the lot card, never 0% or a green band; recovery: a manual reading or inspection fills it in.
- **The entry card is a dead end when entry is refused** - prevention: the refusal names crust, oxygen or temperature in text and offers the authorised procedure and Escape returns focus to the bin card; recovery: the card keeps the structure selected so the next valid action is one click.

## Emotional experience and pacing

- **Before:** the quiet satisfaction of a full bin and the low hum of responsibility.
- **During:** attentive check-ins - aeration nights, drying runs, a storm warning.
- **After:** calm when the lots are stable; a real sting when a bin heats or fails.
- **Peak and ending:** the peak is opening a bin in spring to find sound grain; the ending is the sale grade and the year's storage ledger. Remove anxiety without removing vigilance: the risk band should inform, not nag.

## Juice and feedback moments

- **Drying batch completes** (level 2): the moisture number counts down to the settled value and the risk band relaxes; reduced motion: final numbers; sound: a low fan tone fading out, opt-in.
- **Bin prep stamped** (level 2): a fresh-year stamp rolls onto the bin card and the spoilage multiplier dims; reduced motion: static stamp; sound: a broom sweep, opt-in.
- **Heating alert** (level 3): the silo card warms to amber with the affected lot ids and the action; reduced motion: static amber card; sound: one low note, opt-in.
- **Structure fails** (level 3): the bin card cracks to a failed state and the contained lots dim; reduced motion: static failed card; sound: a heavy creak, opt-in.

## Open questions

- Should the player see the inside of the grain (temperature probes) or only a risk band?
- How much of the mycotoxin chain should be visible before the buyer discounts it?
- Is commercial drying a good teaching contrast or a shortcut that avoids the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot card shows the wet-holding clock and heating risk from the first wet bushel.
- [ ] Drying shows bushels in and out, fuel, fee and heat-damage risk before the batch runs.
- [ ] Mixing past the spread limit is previewed and its spoilage share is recorded on both lots.
- [ ] Bin inspection due days are visible independently for `grain_bin` and `silo`, and a failed bin's spoilage step is shown.
- [ ] Bin entry refusal names the reason and the authorised path.
- [ ] Spoilage, fees, fuel and sales reconcile once in the ledger.
- [ ] No raw structure id, tool name or JSON appears on the storage desk; a lot or bin is named in words with its id only in a disclosure.
- [ ] Air temperature is bounded to the 60 °C ceiling, target moisture is unit-labelled and defaulted, and an unpublished number reads "not published", not 0.
- [ ] The drying desk shows bushels in → out, fuel, fee and cash before → after before Confirm, and the batch ends in a receipt with "Do another".
- [ ] The drying dialog is 360 px overflow-free and axe serious/critical clean, and the heating band is readable without colour.

## Core dependencies (out of scope)

- Drying is an engine procedure with provisional capacity; there is no dryer machine id, and the prompt does not invent one.
- Wet-holding clocks, heating, spoilage, grade decay, structure failure and settlement are engine models; the UI displays them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
