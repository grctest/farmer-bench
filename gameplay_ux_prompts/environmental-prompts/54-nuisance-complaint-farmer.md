# Neighbour nuisance complaints - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/54-nuisance-complaint-farmer.md`. Focus: the Guided Farm experience of living with neighbours, receiving odour, runoff, noise and trespass complaints, and watching standing turn into prices and terms.

## Player fantasy

You are a newcomer in a small farming town, and every smell has a neighbour attached to it. You want to feel the social texture of the place: a complaint is a person with a reason, standing moves slowly up and fast down, and the water quality at the creek matters to someone downstream. Being a good neighbour should feel like a real strategy, not a donation button.

## Goals

- **Know the neighbours**: a roster with names, distance, sensitivity and standing for each household.
- **Hear the complaint**: each complaint arrives with its kind (odour, runoff, noise, trespass, drift, water), the activity and date behind it, and the source on the map.
- **See standing move**: standing changes with a cause, and the multiplier flows into prices, contracts and access - not just a number.
- **Respond honestly**: acknowledge, fix, compensate or dispute, each with a cost and an effect previewed.
- **Mind proximity**: complaints are spatially plausible - a distant neighbour should not complain about a faint smell.
- **Learn the town**: the desk grows from one neighbour to a web with a co-op, food bank and shared events.
- **Score the season**: the recap shows standing and what it cost or earned.

## Where it appears

- **Guided Farm:** the neighbours desk with the roster and map, the complaint inbox, the response dialog, the standing ledger and the market terms card.
- **Manual:** community and event forms with neighbour and complaint pickers; standing and history views - brief.
- **AI cockpit:** the community view with complaints, standing deltas, the responses made and their market results - brief.

## Core loop

1. **Notice** a complaint card and the neighbour's standing.
2. **Choose** a response - fix, acknowledge, compensate, dispute - with the cost and standing effect shown.
3. **Confirm** and, if needed, book the fix as work.
4. **See** standing settle, the market terms update and the journal record.
5. **Plan** prevention for the next season: buffers, timing, storage.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the roster | Neighbours desk | - | Neighbours, distance, standing, history |
| Read a complaint | Inbox > Complaint | - | Kind, source, date, evidence band |
| Respond | Complaint > Respond | Response, amount | Applies cost and standing change |
| Book a fix | Complaint > Fix | Work order | Queues the mitigation; standing changes on completion |
| Donate or sponsor | Town card > Donate | Cause, amount | Bounded goodwill effect, shown |
| Review terms | Market card | - | Which buyers and terms shift with standing |
| Confirm a response | Respond dialog > Review | Response choice, amount (bounded), reason note | Previews cost, standing change and market effect; posts once |

- Respond controls: the response is a labelled choice list (fix, acknowledge, compensate, dispute), each with its one-line effect; the amount is bounded to the neighbour's remaining cap with the cap shown; the neighbour is a picker from the roster, never an id.

## Screens and panels

- **Roster:** one row per neighbour with name, distance, a sensitivity icon, standing as a five-band word and a small trend arrow.
- **Map:** farm parcels, neighbours, the creek and sensitive sites, with the complaint source pinned and a distance ring.
- **Complaint card:** kind chip, the activity and date, what the neighbour reported, the evidence band ("strong / plausible / thin") and the response options.
- **Standing ledger:** every change with cause, amount and date; donations bounded with diminishing returns.
- **Terms card:** the buyer or contract lines that move with standing, with a plain-language reason.
- **Empty state:** "No complaints this season. Neighbours are quiet - keep manure, runoff and machines in mind."

## Feedback and consequences

- **Before commitment:** the response cost, the standing effect and the market consequence.
- **After commitment:** the standing delta, the neighbour's reaction line and the journal entry.
- **Warnings:** a complaint repeated within the dedup window, a sensitive neighbour downwind or downstream, a term about to change.
- **Never hide:** the evidence band, the standing multiplier, or the fact that compensation can be less effective than a fix.
- **In-dialog receipt:** the response ends with a receipt - neighbour, response, cost paid, standing before -> after and the market term touched - and a "Next complaint" action.
- **Deal visible before commitment:** every response option shows its cost and standing effect on its face, and the review restates the market consequence before it posts.

## Progression and unlocks

- **New player:** one neighbour and one mild complaint.
- **Mid game:** the full roster, the market terms and the fixes.
- **Later:** town events, the co-op and a multi-year standing history.

## Failure and recovery

- "You have already responded to this complaint." -> shows the response and its effect.
- "That fix needs a crew and 2 days." -> queues it and shows the interim standing.
- "The donation cap for this neighbour is reached." -> explains diminishing returns.
- "The neighbour will not accept a payment for a water complaint." -> offers the fix instead.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Mitigations are work orders - a buffer strip, a storage cover, a quieter machine window - with crew, cost and a completion date.
- Automation can flag a nuisance risk, but a response to a neighbour is always a human choice with a written reason.

## Accessibility and comfort

- Standing is a word plus a bar, never colour alone.
- The map has a list equivalent: distance, direction and source in the roster.
- Money and standing use tabular figures.
- Reduced motion: the map pins appear without bouncing.
- Plain language for "standing", "setback" and "nuisance" with tooltips.
- At 360 px the roster collapses to one row per neighbour with the standing word and bar, and the response dialog has no horizontal overflow; the option rows are 44 px.
- Axe reports no serious or critical violations on the neighbours desk; each map pin has an equivalent named roster row and the standing bar's name includes its band word.

## Player mental model and learnability

- **Prerequisites:** a farm affects the people around it; neighbours can complain; reputation affects business.
- **Likely misconception:** "Money solves everything." Some neighbours want the smell gone, not a cheque - the response card shows what each option actually does.
- **First success:** resolving one complaint with a visible standing gain.
- **Teaching order:** roster -> one complaint -> respond -> standing -> market terms -> prevention.
- **Safe practice:** practice mode; responses are previewed and the town is forgiving at the start.

## Usability risks

- **A complaint feels random** - prevention: the card names the activity, the date and the source on the map; recovery: the history shows the pattern.
- **Standing is assumed to be cosmetic** - prevention: the terms card links standing to a buyer line; recovery: the market shows the change.
- **Donations are assumed to buy standing forever** - prevention: the cap and diminishing returns are shown; recovery: the ledger shows the effect curve.
- **Trust risk:** a neighbour complains about something the farm did not do - prevention: the evidence band is honest; recovery: dispute with a reason and keep the record.
- **A response is posted twice** - prevention: the dialog disables after posting and the complaint shows its response; recovery: the standing ledger shows one delta.
- **The donation amount is unbounded and overspends** - prevention: the remaining cap is the field's maximum with diminishing returns under it; recovery: the ledger shows the effect curve.

## Emotional experience and pacing

- **Before:** warmth and a little wariness toward the town.
- **During:** care while choosing between honesty, money and goodwill.
- **After:** either belonging or a quiet regret.
- **Peak and ending:** the peak is a repaired relationship; the ending is the season's standing. Remove cynicism: a good neighbour should be a viable strategy.

## Juice and feedback moments

- **Complaint arrives** (level 2): a calm card settles on the desk with the neighbour's name; reduced motion: static card; sound: one soft doorbell, opt-in.
- **Standing rises after a fix** (level 2): the row steps up with the cause line; reduced motion: static delta; sound: none.
- **Relationship repaired** (level 3): the standing chip warms and the history line closes; reduced motion: static chip; sound: a warm tone, opt-in.

## Open questions

- Should neighbours be named characters with portraits, or rows with standing?
- How much of the town should be simulated off-screen?
- Should a water complaint involve the regulator as a separate party?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The roster shows neighbours with distance, standing and history.
- [ ] Complaints include odour, runoff, noise and trespass, each with a source and date.
- [ ] Standing changes feed at least one visible market term.
- [ ] Complaint sources are spatially plausible on the map or roster.
- [ ] Responses preview cost and standing effect before commit.
- [ ] Unpublished neighbour details stay unavailable rather than invented.
- [ ] No raw neighbour or complaint id appears; the neighbour is a picker and the amount is bounded to the cap.
- [ ] Each response option shows cost and standing effect before commit, and the market term is named.
- [ ] The response ends in an in-dialog receipt with the standing delta, and the same complaint cannot be answered twice.
- [ ] The map has a list equivalent and standing is a word plus a bar, never colour alone.
- [ ] A test names the "money does not solve a water complaint" path and asserts the fix is offered instead.

## Core dependencies (out of scope)

- The complaint taxonomy, standing math and market multipliers are engine authority.
- Neighbour generation and proximity come from the world model; the UI displays them.
- Contract and price effects of standing remain engine settlement.
