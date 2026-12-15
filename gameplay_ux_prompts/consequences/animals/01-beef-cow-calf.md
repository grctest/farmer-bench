# Consequence audit: beef cow and calf - gameplay UX prompt

> Adapted from `prompts/consequences/animals/01-beef-cow-calf.md`. Focus: the Guided Farm experience of neglect, damage, spread and recovery in a beef cow-calf herd.

## Player fantasy

You own a cow-calf pair and the winter ahead. You want to feel the weight of real husbandry: a missed feed, a frozen water trough, a calving you slept through - and then the honest, sometimes painful chain that follows, all the way to the cull price and the butcher's refusal. And you want recovery to feel earned: paying for the vet, the bedding, the colostrum, and watching the herd come back without the damage being magically erased.

## Goals

- **See the baseline**: head, value, health, condition, weight, stage, feed and water reserves, bedding age, pasture rest, programme coverage, withdrawal and quarantine.
- **Name the trigger**: skip feed or water, overgraze, skip bedding or shelter, skip the vet or pregnancy check, assist a calving late, mix a new animal in.
- **Feel the first effect**: the reserve share, hunger or thirst tier, condition, health, care stamp, dystocia or disease severity changes - visibly.
- **Watch it compound**: multi-day condition drift, weight loss, mastitis, lameness, parasites, missed colostrum, gestation loss, and disposal charges growing under clear bounds.
- **See it spread**: one sick cow reaching her calf, pen-mates, the shared water or mineral point, bedding, the crew and the neighbouring herd.
- **Find it again after the year boundary**: health, condition, withdrawal, quarantine, disease severity, disposal clock, calving records and cull history survive the rollover.
- **Act on the first warning**: a status card that names the cause, severity, affected ids, deadline and the enabling action before the loss is irreversible.
- **Recover at a real cost**: feed, water, rest, bedding, vet, assisted calving, colostrum, treatment with withdrawal, disposal - charged once and bounded, with residual damage kept.
- **Face the buyer**: a sick, thin or withdrawn cow is refused or discounted at every outlet - and no relabel, donation or auction path bypasses it.
- **Reconcile**: head removed, lot provenance, cash, receivables, vet liability, disposal fine and NAV exactly once.

## Where it appears

- **Guided Farm:** the Animals desk herd page (condition, reserves, care, health, breeding, products, sale), the care-due card, the vet dialog, the calving assistant, the disposal card, and the sale gate on every outlet.
- **Manual:** the livestock and husbandry tool groups - brief.
- **AI cockpit:** the herd view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the herd card: condition, reserve, bedding age, care due, any alert.
2. **Choose** the care action: feed, water, bedding, vet, calving assist, treatment, disposal.
3. **Confirm** with the cost and the expected effect.
4. **See** the state change and the journal line, and whether the alert cleared.
5. **Review** the consequence: did the condition recover, or is the damage still there?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Feed / water | Herd > Feed | Herd, quantity | Restores reserve; frozen water needs thawing first |
| Rest / rotate pasture | Herd > Home | Paddock | Reduces parasite load, restores residual |
| Bedding / clean pen | Herd > Home | - | Clears the stale-bedding penalty |
| Vet / pregnancy check | Herd > Health | Service | Posts cost, updates health and pregnancy record |
| Assist calving | Calving card | - | Reduces dystocia loss if timely; late assistance costs the calf |
| Give colostrum | Calving card | Calf | Feeds the colostrum window; missed window raises mortality |
| Treat / vaccinate / drench | Herd > Health | Product | Posts treatment and starts withdrawal |
| Dispose of carcass | Disposal card | Method | Uncollected carcasses compound charges |
| Sell / cull | Herd > Sell | Head, buyer | Quote from condition, health and grade; gates enforced |

- Every herd, animal and buyer field is a picker over what the farm already knows (`Cow 12 · Red Angus · lactating`, buyers with their current discounts); opening a care dialog from the herd card preselects that herd, and no id is typed.
- Feed and water are bounded, unit-labelled numbers - kg of feed against the day's need, L of water against the trough capacity - defaulted to the reserve gap; assist hours are bounded 0-24 with the overdue mark; disposal methods come from a short priced list.
- A treatment picker shows each product with its withdrawal days and the sale block it starts before the confirm enables; a vet service shows its fee and its available days on the option itself.

## Screens and panels

- **Herd header:** head, age mix, condition, health, weight, stage, feed reserve, water, bedding age, withdrawal chip, quarantine chip.
- **Care due card:** what is due, how late, and the enabling action - with the consequence of skipping named plainly.
- **Reserve meters:** feed and water with days remaining at the current head count.
- **Calving card:** due date, dystocia risk band, assist action, colostrum countdown for the newborn.
- **Health board:** condition, disease cards with severity, treatment log, withdrawal countdown, quarantine state.
- **Spread panel:** which cohorts, pens, water points or neighbours are exposed, and why.
- **Disposal card:** uncollected carcasses, compounding charge, disposal options and their cost.
- **Sale gate:** price, grade, discounts, refusal codes with the enabling release action.
- **Empty state:** "No beef herd yet. Buy a cow-calf pair from the Shop; a pasture and a hay barn are required."

## Feedback and consequences

- **Before commitment:** the cost and the effect of each care action; the refusal reason and release path for a sale.
- **After commitment:** the changed state, the journal line with the cause, and the updated alert list.
- **Warnings:** water frozen, reserve below one day, bedding overdue, calving imminent, disease spreading, withdrawal active, carcass uncollected, buyer will refuse.
- **Never hide:** a downgraded value, a compounding fee, a refused sale, or the fact that recovery is partial.
- **Receipt:** every care action ends on an in-dialog receipt - what was given, the cost posted, the reserve or condition after, and any withdrawal started - with "Do another" keeping the herd selected; a refused sale receipt keeps the refusal code and the release action instead of closing.
- **The deal before commitment:** the vet dialog shows the fee, the withdrawal and the expected health change; the sale gate shows the quote, the deductions and the gate that will refuse before a head is committed; where no cash moves, the receipt says so.
- **Missing is not zero:** a reserve or reading the engine has not published says "not published", never "0 days".

## Progression and unlocks

- **New player:** buy a pair, feed and water, and complete one clean calving.
- **Mid game:** disease spread, treatment and withdrawal, culling decisions.
- **Later:** multi-cohort biosecurity, disposal economics, year-boundary carry-over.

## Failure and recovery

- "The cows have no feed left. Condition will fall tonight." -> Feed.
- "The water trough is frozen. Thaw it before the next day." -> Thaw.
- "A difficult calving: assist within 6 hours or lose the calf." -> Assist.
- "The calf missed colostrum. Mortality risk is high; a vet can still help." -> Vet.
- "Mastitis is spreading from the cow to her calf and pen-mates." -> Treat, quarantine.
- "The buyer refused this cow: withdrawal active for 5 more days." -> View withdrawal.
- "Two carcasses are uncollected; the disposal charge compounds nightly." -> Dispose.
- Every refusal keeps the herd selected and names the next valid action.

## Workers and automation

- Daily chores are work orders: feed and water haul, bedding, health watch. The crew panel shows assigned workers and what is skipped.
- A vet call is a contractor booking with its own schedule.
- The plan queue can stage a sequence: clean pen -> treat -> recheck.

## Accessibility and comfort

- Keyboard path: herd list -> herd page -> tab -> action -> confirm.
- Condition, disease, withdrawal and quarantine are icon + text.
- Numbers in kg, L, days and dollars, tabular.
- Reduced motion for condition gauges; no flashing on a disease event.
- Plain copy for dystocia, colostrum, withdrawal and quarantine.
- The herd table and the care-due card reflow to one column at 360 px with no horizontal scroll; every action chip is at least 44 px on touch.
- Axe serious/critical clean on the herd page with the vet and calving dialogs open; the visible label is the accessible name ("Assist calving", not an engine verb), and the condition gauge carries its number as text, not only its colour.

## Player mental model and learnability

- **Prerequisites:** animals need food, water, shelter, and care when calving; sick animals can spread disease; a sale has gates.
- **Likely misconception:** "animals are fine until they're dead". The herd card must show condition and reserves declining *before* mortality, so the player sees the slope, not just the cliff.
- **First success:** getting the herd through one calving and one clean week.
- **Teaching order:** feed/water -> bedding -> calving -> disease -> treatment/withdrawal -> spread -> sale/refusal -> disposal -> year boundary.
- **Safe practice:** practice mode; care actions are reversible; a sale is previewed.

## Usability risks

- **A withdrawn animal is sold by accident** - prevention: the Sell action is disabled with the countdown and the release path; recovery: the journal keeps the refusal.
- **Spread is invisible until it is herd-wide** - prevention: the spread panel names the path and the exposed entities; recovery: quarantine and treat.
- **A recovered animal is assumed fully restored** - prevention: residual damage stays on the record and the value reflects it; recovery: the history tab shows the whole chain.
- **Disposal fees surprise** - prevention: the compounding charge is shown on the carcass card nightly; recovery: disposal options with costs.
- **A missing reserve reading is read as an empty trough** - prevention: "not published" renders distinctly from 0 and shows when the last reading was taken; recovery: the meter links to the last known reading and the feed action stays available.
- **The calving card traps focus behind the confirm** - prevention: Escape closes back to the herd page and focus returns to the card that opened it; recovery: the calving event stays in the journal and the card can be reopened.

## Emotional experience and pacing

- **Before:** responsibility and a little dread - animals depend on you.
- **During:** tension during a calving or a disease; quiet satisfaction in routine care.
- **After:** relief or a sober acceptance when a cull is the right decision.
- **Peak and ending:** the calving outcome is the peak; the year-boundary record is the ending. Remove shame without removing weight: the UI should teach, not scold.

## Juice and feedback moments

- **Clean calving** (level 3): the calf appears with its first stats and the colostrum countdown starts; reduced motion: static calf card; sound: a soft low call, opt-in.
- **Condition recovers** (level 2): the gauge rises to the settled value after care; reduced motion: final gauge; sound: none.
- **Disease spread warning** (level 2): a calm amber card with the path and the action; reduced motion: static card; sound: one low note, opt-in.
- **Cull sale** (level 3): the quote, the deductions and the net settle on one ticket - weighty, not cheerful; reduced motion: final ticket; sound: quiet, none celebratory.

## Open questions

- How much of the disease chain should be visible versus discovered through the vet?
- Should the player ever see individual animals, or only the herd aggregate?
- How forgiving should the year boundary be - full carry-over of disease and debt, or a bounded reset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The herd card shows condition and reserves declining before mortality.
- [ ] A warning names the cause, severity, affected ids, deadline and enabling action before irreversible loss.
- [ ] Recovery is reachable, charged once and leaves residual damage visible.
- [ ] Every outlet consumes the same withdrawal, quarantine and condition gate.
- [ ] Disposal charges are visible and do not silently compound unseen.
- [ ] Damage and records survive the year boundary.
- [ ] Feed, water, vet and treatment dialogs end in a receipt with the posted cost, the state after and any withdrawal started; "Do another" keeps the herd selected.
- [ ] Every quantity is bounded and unit-labelled (kg feed, L water, 0-24 h assist window) and defaults to the reserve gap or the day's need.
- [ ] Herd, animal and buyer fields are pickers with readable labels; no raw id is typed on any care or sale surface.
- [ ] The herd page at 360 px has no horizontal overflow and every action target is at least 44 px.
- [ ] Axe reports no serious/critical violations on the herd page with the vet and calving dialogs open.

## Core dependencies (out of scope)

- The disease, growth, dystocia and colostrum models are engine calibration; the UI displays them.
- Carcass grading, cull prices and buyer gates are engine/catalog truth.
- Settlement, disposal compounding and NAV are engine settlement; the UI reconciles but never recomputes.
