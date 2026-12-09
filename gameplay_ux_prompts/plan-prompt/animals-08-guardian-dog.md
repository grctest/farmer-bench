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

## Core dependencies (out of scope)

- The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula.
- Wildlife pressure, predator presence and landscape siting come from environmental systems.
- Scoring of protected-enterprise value is engine truth; the UI explains it at a high level.
- The daily walk's labour cost binds to the worker/capacity system.
