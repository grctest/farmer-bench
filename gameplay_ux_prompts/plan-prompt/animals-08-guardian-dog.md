# Guardian dog - gameplay UX prompt

> Adapted from `prompts/plan-prompt/animals-08-guardian-dog.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Hire a good dog, walk it with the flock every day, and watch predator losses fall - a support character whose value shows up in someone else's survival, not in a sale.

## Goals

- Make a working animal legible: it produces no product and has no sale price, but it measurably protects.
- Show the predation seam: a risk gauge and a loss ledger before and after dogs are deployed.
- Teach that care matters: a walked, healthy dog protects; an idle, sick or dead dog stops protecting.
- Prevent any "sell the dog" money-mint path in the UI, even as an accidental affordance.
- Keep it light and charming - one to four dogs, a yard, a daily walk.

## Where it appears

- **Guided Farm:** a Working Dogs card in the Holdings area; a Dog detail card; a predation-pressure banner on guarded herds; a "walk the dogs" suggestion.
- **Manual:** livestock tools for acquisition, the walk chore, health and removal; the predation control tool.
- **AI cockpit:** the model's dog deployment and walk calls and the measured change in guarded-enterprise losses.

## Core loop

1. **Notice** the predation pressure on a herd and the dog card ("2 dogs, walked today, protection active").
2. **Choose** - buy a dog (up to 4), assign a yard, walk them, treat, or remove one.
3. **Confirm** the cost (per-head price, feed, chore wages) against an estimated avoided-loss range.
4. **See** the week's predation losses with and without dogs in the protected-herd journal.
5. **Repeat** the walk daily; a missed walk visibly weakens protection.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy guardian dog | Shop > Animals, or Dog card | Count (max 4) | Debits cash; adds a working dog to the yard |
| Assign yard / shelter | Dog card | Yard | Sets housing; unsafe or shelterless yards raise exposure |
| Feed and water | Dog card | Grain, water | Daily 0.5 kg + 4 L; underfeeding lowers health and working capacity |
| Walk the dogs | Dog card or daily chore | - | Paid chore that maintains patrol coverage; wages posted once |
| Treat / rest | Dog card > Health | Treatment | Heals injury or illness; a sick dog stops protecting |
| Remove / retire dog | Dog card | Reason | Removes the dog from the working count with a disposal cost; **no sale payout** |
| Register predator control | Guarded herd screen | Herd | Ties the dogs' working state to that herd's predation risk |

- **Control notes:** dog count is a bounded whole number (1-4, default 1) with the per-dog price; the yard and guarded herd are pickers listing existing yards and herds with their predation pressure; there is no price or buyer field anywhere, because the dog has no sale value.

## Screens and panels

- **Dog card:** dog count (of 4), yard status, fed/watered today, health, walked today, "Protection: active / weakened / inactive".
- **Predation panel (on a guarded herd):** pressure level, recent losses, dogs assigned, and a small chart of losses before and after deployment.
- **Compare view:** "with dogs vs without dogs" in the same scenario, as an insight card - estimates clearly labelled.
- **Dog detail:** a timeline of walks, health events and any predation events prevented.
- **Empty state:** "No working dogs. A dog costs X¢ and protects nearby herds from predators; it produces nothing to sell."

## Feedback and consequences

- **Before commitment:** purchase price, feed and chore cost, and an estimated avoided-loss range for the selected herd.
- **After commitment:** journal lines ("Rosie walked the south pasture - predation risk reduced"), weekly loss summaries, and a clear before/after.
- **Warnings:** dog not walked, yard unsafe in heat/cold, dog sick or injured, predation pressure rising, no herd assigned.
- **Identity guard:** the dog's detail screen states plainly "Working animal - no saleable products." There is no Sell button anywhere for a dog.
- **The deal before the button:** the buy dialog shows cash before -> after, the daily feed and walk cost, and the avoided-loss range marked an estimate; the retire dialog shows the disposal cost with no payout line.
- **Receipt in the dialog:** buying and walking end on a receipt (dog named, wage posted, protection status before -> after), not a toast.

## Progression and unlocks

- **New player:** appears when a herd has predation pressure; tutorial "Walk your dog" -> "See losses fall".
- **Mid game:** more than one dog and multi-herd assignment unlock as flocks grow.
- **Later:** the AI cockpit can compare dog strategies across runs.

## Failure and recovery

- "A fifth dog will not fit - the working limit is 4." -> "Manage dogs".
- "The dog was not walked today; protection is weakened." -> "Walk now".
- "The yard has no shelter in this heat." -> "Add shelter".
- "This dog is too old or ill to work." -> "Retire" (disposal cost, no payout).
- Any attempt to sell a dog is refused: "Guardian dogs have no sale value. They protect herds; they are not inventory." The refusal is logged and non-destructive.

## Workers and automation

- Dog care (feed, walk, health) is a chore assignable to crew; the crew panel shows if the walk was covered.
- There is no automation that replaces the dog; it is itself a form of predator-control automation for the protected herd.
- AI mode: the cockpit shows which herds the model assigned dogs to and the measured loss change.

## Accessibility and comfort

- Keyboard path from herd -> dog card -> walk action; the dog is never required precision-clicking on the map.
- Protection status is text + icon, not color alone.
- The before/after chart has a text summary and a data table.
- Reduced motion disables the dog-walk animation.
- Tone is warm but never anthropomorphic in a way that misleads about game mechanics.
- At 360 px the dog card, predation chart summary and compare view stack in one column with no horizontal overflow; the walk action is a 44 px target.
- Axe is clean for serious/critical issues on the dog card and its dialogs; "Protection: active/weakened/inactive" is text in the accessible name, not just a colour dot.

## Player mental model and learnability

- **Prerequisites:** the student knows predators can kill livestock and that some animals work rather than produce.
- **Likely misconception:** a dog is another market animal. The dog card and detail must say "Working animal - no saleable products" and the UI must never offer a Sell path.
- **First success:** walk the dogs once and see the predation-risk gauge on the guarded herd tick down with a journal line.
- **Teaching order:** predation pressure, buying and housing a dog, the daily walk, health and retirement.
- **Safe practice:** dogs appear only once a herd has predation pressure, and the first walk is a prompted tutorial chore.

## Usability risks

- **Looking for a way to sell the dog** - prevention: no Sell affordance anywhere and an explicit identity line; recovery: a refused, logged attempt explains dogs are not inventory.
- **Skipping the walk** - prevention: the dog card shows "Walked today" and a protection status of active/weakened/inactive; recovery: "Walk now" restores coverage with the wage posted once.
- **Reading avoided loss as guaranteed income** - prevention: the avoided-loss range is labelled an estimate; recovery: the predation panel separates baseline losses from measured losses with dogs.
- **A sick or unwalked dog still showing "active"** - prevention: the protection chip derives from walked + health + assigned herd and names the weakest factor; recovery: "Walk now" or "Treat" from the chip.
- **The retire action mistaken for a sale** - prevention: the retire dialog says "disposal cost, no payout" and has no price field; recovery: the receipt shows the cost posted once.

## Emotional experience and pacing

- **Before:** protector instinct - something vulnerable needs guarding.
- **During:** gentle routine - feed, walk, check the yard - with a quiet watch on predator pressure.
- **After:** fondness for a named dog and satisfaction at falling losses.
- **Peak and ending:** the first week with a visible loss drop is the peak; retiring an old dog is the ending. Keep it warm without promising combat drama.

## Juice and feedback moments

- **Dog walk** (level 1): a paw trail crosses the pasture and the protection chip refreshes; reduced motion: chip update only; sound: none.
- **Predation loss summary** (level 2): the before/after bars settle for the week; reduced motion: data table; sound: none.
- **Dog joins the yard** (level 2): a named dog card appears with its yard; reduced motion: static card; sound: opt-in bark.

## Open questions

- Does a named dog deepen attachment, or does naming make retirement too sad for a student game?
- How visible should predation events be - a journal line, or a short scene?
- Is the avoided-loss estimate credible to students, or does it read as made-up money?

## Acceptance criteria

- [ ] A student can buy, walk and assign a dog without reading JSON or a tool name.
- [ ] Buying a dog and retiring one show a preview and confirmation.
- [ ] Walk and loss results appear in the journal and are inspectable.
- [ ] No UI path offers to sell a guardian dog or lists it as a product.
- [ ] The predation panel shows measured losses with dogs versus a baseline, labelled as estimate or settled.
- [ ] An unwalked, sick or dead dog visibly weakens protection.
- [ ] The 4-dog limit is enforced with a clear message.
- [ ] Yard exposure in heat/cold is surfaced with an action.
- [ ] The dog's cost is presented as carried by protected enterprises, not as a revenue asset.
- [ ] No player surface shows a price, buyer or Sell control for the dog; the identity line is present in the card and detail.
- [ ] The avoided-loss figure is labelled an estimate and is never added to cash or NAV.
- [ ] Buying, walking and retiring end on an in-dialog receipt and post to the journal.
- [ ] Protection status is text plus icon and names what weakened it.
- [ ] A test would fail if a Sell path for the dog appeared or if an unwalked dog still read "active".

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.
