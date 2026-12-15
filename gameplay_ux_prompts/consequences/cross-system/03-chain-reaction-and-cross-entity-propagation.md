# Chain reaction and cross-entity propagation - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/03-chain-reaction-and-cross-entity-propagation.md`. Focus: how a player watches one local failure travel through the farm and finds the hop where it can be broken.

## Player fantasy

You want to see the dominoes. One sick animal, one wet load, one broken machine or one spray in the wrong wind - and then the honest map of where it goes next: the pen, the bin, the shared pump, the neighbour, the buyer, the loan. And you want to feel the exact moment you break the chain.

## Goals

- **One origin, one map:** every propagated consequence shows where it started and each entity it reached.
- **Real links only:** a hop is drawn only when a persisted carrier at the source is read by the target - never because two failures happened on the same day.
- **Every hop inspectable:** carrier, reader, severity, first day and what would stop it.
- **Break at a known cost:** each paid break shows which hops it stops and which it does not.
- **No free exit:** no relabel, donation, feed diversion, alternate buyer or collateral path escapes the chain.
- **All affected ids named:** the alert lists every reached entity, not only the first.
- **Year-boundary memory:** a chain that matures next season stays on the map with its stamps.

## Where it appears

- **Guided Farm:** the Farm map chain view, the Spread tab on each entity drawer, the Journal, the neighbour and buyer standing cards, and the Settlement desk when a chain reaches NAV.
- **Manual:** the domain tools that break a hop - treat, dry, repair, contain, purchase a water right, replace - with entity pickers - brief.
- **AI cockpit:** the calls that started or broke the chain, each with the entity id and the rejected code - brief.

## Core loop

1. **Notice** a second symptom somewhere else on the farm, or a chain badge on an entity.
2. **Choose** the chain view and read the path from origin to the latest hop.
3. **Confirm** which break is affordable and exactly which hops it stops.
4. **See** the hop turn grey, the downstream alert clear, and the journal record the break.
5. **Revisit** the chain at the year boundary to see what carried.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Trace chain | Farm map or Spread tab | Origin id | Draws the persisted hops only |
| Inspect hop | Chain node | Hop id | Shows carrier, reader, severity and day |
| Break hop | Hop inspector | Paid action | Stops that hop and its downstream path |
| Quarantine | Herd or pen | Pen | Cuts the contact hop inside the farm |
| Contain spill | Spill card | Site | Limits the water and soil hop |
| Dry lot | Bin card | Lot | Cuts the bin and buyer hop |
| Repair machine | Machine card | Machine | Restores the shared capacity hop |
| Replace unit | Shop | Machine | Ends a chain that repair cannot break |
| View outlet | Refusal card | Buyer | Shows the same gate at every exit |

- **Control specificity:** Trace takes an origin from the farm's entities, not a typed id; a hop's break action is the specific paid verb (quarantine, contain, dry, repair, replace) with its quote, never a generic "Fix".
- **Picker over id:** the origin, affected entity and outlet are chosen by name with their state beside them; hop and record ids appear in the inspector's disclosure, not on the node labels.
- **Bounds, units and defaults:** severity is shown on its scale or as "not reported"; money in dollars, days as day numbers; the map is capped at a hop limit with a list fallback rather than an unbounded graph.

## Screens and panels

- **Chain map:** origin node, dated hops and a terminal node for the sale, refusal, liability or NAV effect.
- **Hop inspector:** the carrier field, the reader that consumes it, the severity at each end and the first day.
- **Break card:** the action, its quote, the hops it stops, the hops it leaves running and the residual damage.
- **Affected list:** every reached id grouped by herd, pen, lot, bin, machine, field, neighbour and buyer.
- **Standing card:** neighbour and buyer standing with the complaint or default that moved it.
- **Downstream revenue card:** the enterprise or order currently starved by the chain.
- **Carryover card:** the hops still live at the year boundary.
- **Honest gap state:** "The engine does not track a link between these two entities, so no loss is shown here."
- **Empty state:** "No chain yet. It appears when a local failure reaches a second entity."

## Feedback and consequences

- **Before commitment:** the break quote, the hops it stops and the hops it will not stop.
- **After commitment:** the hop freezes, downstream alerts clear only if their carrier cleared, and the journal names the break.
- **Never hide:** a hop that continues, a refusal at the next outlet, a standing loss or a liability that outlives the repair.
- **Coincidence is labelled:** two failures on the same day with no carrier are shown as separate chains, never one arrow.
- **Duplicate attempts:** "This hop was already broken on day 203. The downstream path is already frozen."
- **Unavailable numbers:** if a hop has no published severity, the node says "not reported" instead of guessing.
- **Receipt in the dialog:** the break keeps its result in the inspector - hops stopped, hops continuing, residual damage - with the journal line, instead of the map silently changing.
- **The deal before commitment:** the break quote, the hops it stops and the hops it leaves running sit beside the confirm button; a downstream effect that is an estimate is labelled before the player pays.

## Progression and unlocks

- **New player:** a two-hop chain - a sick animal to its pen - and one affordable break.
- **Mid game:** bin, machine and water chains that touch shared capacity and a buyer.
- **Later:** neighbour standing, collateral and a chain that matures after the year boundary.
- **Mastery:** the player breaks the cheapest hop instead of chasing the loudest symptom.

## Failure and recovery

- "This animal is spreading disease to the pen. Treatment alone will not cut the contact hop." -> Treat and quarantine.
- "The wet lot has reached the dryer and the elevator ticket. Drying now still leaves a regrade." -> Dry and accept the discount.
- "The machine is down, so two orders are paused and a third field missed its window." -> Repair or hire a contractor.
- "The pipe burst is flooding a field that is already compacted." -> Repair the pipe, then rest the field.
- "The spray drift reached a sensitive neighbour. Standing has fallen." -> Contain, then speak with the neighbour.
- "This refusal is the same at every outlet; no buyer will take the load." -> Open the release action.
- Every message keeps the hop selected and names the next valid action.

## Workers and automation

- Injured or ill workers drop out of the crew pool; the chain map shows the orders they were carrying.
- A paused order names the broken machine, the missing operator or the shared slot that is blocking it.
- Automation can break a hop only through the same paid action and the same once-only stamp.

## Accessibility and comfort

- Keyboard path: chain map -> node -> inspector -> break -> confirm; arrow keys move between hops.
- The map has a list equivalent with the same information; no meaning lives only in an edge.
- Severity and state are icon plus text; the chain is readable without color.
- Reduced motion: hops appear as dated list rows instead of animated arrows.
- Plain names for "carrier", "standing" and "collateral" with a first-use tooltip.
- Keyboard: the chain map is traversable with Tab between nodes and arrow keys between hops, Enter opens the inspector, Escape closes it and returns focus to the node; the list equivalent is in the same tab order.
- At 360 px the map falls back to the dated list with no horizontal overflow, node and break controls are 44 px targets, and axe reports no serious or critical violations with the inspector open.

## Player mental model and learnability

- **Prerequisites:** a failure can affect something other than the thing that broke, and shared resources connect enterprises.
- **Likely misconception:** "Two things broke, so one caused the other." The correction: the chain only draws a hop when a persisted field is read at the target.
- **First success:** breaking one hop and watching two downstream alerts clear together.
- **Teaching order:** one hop -> shared capacity -> stored lot -> neighbour -> buyer standing -> year carryover.
- **Safe practice:** practice mode with the chain map always visible and no irreversible outlet.

## Usability risks

- **Coincident failures are read as one chain** - prevention: separate origins and an explicit "no tracked link" note; recovery: open each chain from its own origin.
- **The map becomes spaghetti** - prevention: one origin per view and a hop limit with a list fallback; recovery: filter by entity or enterprise.
- **A break is assumed to stop everything** - prevention: the break card lists stopped and continuing hops; recovery: the inspector keeps the live hop visible.
- **Trust risk: a loss appears with no visible origin** - prevention: every terminal node links back to its origin; recovery: the settlement ticket names the record ids.
- **A hop with no severity is read as harmless** - prevention: the node says "not reported" in words and is styled distinctly from a zero; recovery: the domain read tool is offered from the inspector.
- **A break is disabled with no reason** - prevention: the button says "already broken on day 203" or "needs $X cash" in text; recovery: the message links to the receipt or the outlet card.
- **The map traps the player on a phone** - prevention: the inspector is a closable sheet with focus return; recovery: the list view preserves the selected hop.

## Emotional experience and pacing

- **Before:** curiosity, then a small jolt when the second symptom appears.
- **During:** focused diagnosis - which hop is real, which break is worth it.
- **After:** relief when a chain freezes; acceptance when a residual hop stays.
- **Peak and ending:** the peak is the break that saves two enterprises at once; the ending is the year-boundary map of what survived. Remove panic by making every hop explainable.

## Juice and feedback moments

- **Hop lights up** (level 1): the new edge draws once with its day; reduced motion: the row appears in the list; sound: none.
- **Chain breaks** (level 3): the hop seals and the downstream nodes dim in order; reduced motion: nodes grey instantly; sound: one satisfying latch, opt-in.
- **Containment posts** (level 2): the spill card settles on the contained area and the remaining liability; reduced motion: final numbers; sound: a low, calm tone, opt-in.
- **Standing drops** (level 2): the neighbour card settles on the new multiplier; reduced motion: static value; sound: one muted note, opt-in.

## Open questions

- How many hops can a student hold in view before the map should collapse into a summary?
- Should the chain default to the origin or to the newest symptom?
- Is a break's residual damage better taught by the break card or by the year-boundary map?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every hop names its carrier, its reader and the day it started.
- [ ] Coincident failures are never drawn as one chain.
- [ ] A break shows exactly which hops stop and which continue.
- [ ] Every affected id appears in the alert or the affected list.
- [ ] No outlet, donation, feed or collateral path escapes the same gate.
- [ ] A chain that matures after the year boundary remains visible.
- [ ] No raw tool name, JSON or id appears on a node or button label; ids live in the inspector disclosure.
- [ ] Every hop shows its carrier, reader, day and severity or an explicit "not reported".
- [ ] The break confirm lists the hops it stops and the hops it leaves, and ends in an in-dialog receipt.
- [ ] A disabled break states its reason in text; a test names that broken hops are not re-broken and coincident failures stay separate.
- [ ] The map has a keyboard path and a list fallback at 360 px with no horizontal overflow; axe reports no serious or critical violations with the inspector open.

## Core dependencies (out of scope)

- Disease, drift, water, soil, storage and machine behavior are engine models; the map displays their persisted carriers.
- Buyer standing, refusal codes and sale gates are engine and catalog truth.
- Shared crew, machine and truck capacity are scheduler truth; the map reads the slots.
- Settlement and NAV effects are engine postings; the chain shows them but never recomputes them.
