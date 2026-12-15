# Neighbour Orchard (NPC competitor) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/competitor-02-npc-orchard.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"My neighbour's orchard changes what the broker will pay me." The player feels a regional market where other farms' acreage and demand move the basis and the broker's capacity, and where watching the neighbourhood pays off.

## Goals

- Make Orchard's influence legible: acres and demand that shift the market basis and broker capacity, shown as attributed regional supply.
- Keep the NPC scripted and seeded: it never reads the player's live farm, and its published band is a range rather than a leak of its private ledger.
- Show relative NAV beside the farm as an unofficial comparison, never mixed into the official board.
- Give the player responses: sell earlier or later, use a different broker or channel, store grain, or take the basis.
- Make determinism visible: the same seed and replay produce the same neighbour behaviour.

## Where it appears

- **Guided Farm:** a Neighbours card on the market screen; a basis-change note when the player opens a sale ("Regional supply from Orchard moved the basis").
- **Manual:** Market → Neighbours and Basis panels; broker detail with capacity; More Tools index entry for the competitor view; the sale screen's basis line.
- **AI cockpit:** the competitor rows in observation, the model's sell/store choice, and the resulting basis and NAV lines.

## Core loop

1. The player opens the market and sees the basis for a commodity along with the neighbour supply note.
2. They inspect the Neighbours panel and see Orchard's acreage band and enterprises.
3. They compare selling now versus storing, with the current basis and broker capacity.
4. They commit a sale or hold, and the result shows the basis they actually received.
5. They watch the relative NAV strip over the season as context, not as a score.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open basis detail | Sale screen → Basis | Commodity | Basis history and regional supply attribution |
| View neighbours | Market → Neighbours | None | Orchard row with band, enterprises, relative NAV |
| Check broker capacity | Broker detail | Broker, commodity | Available capacity with NPC share |
| Sell or store | Sale screen | Quantity, outlet, timing | Sale at the shown basis, or storage decision |
| Compare relative NAV | Neighbours strip | None | Unofficial side-by-side |

- The sell-or-store choice is one form: commodity and quantity come from the sale screen's existing pickers, the broker is a list with capacity shown, and storage is a bounded choice (bushels available, bins with free space) - the basis is displayed read-only with its unit (¢/bu) and is never typed.

## Screens and panels

- **Basis detail:** a basis line over time with markers for regional supply changes, a caption explaining that neighbours are seeded, and a "what this means for you" sentence.
- **Orchard row:** name, one-line description ("Mixed orchard and direct-market operation"), acreage band, enterprises, published band, relative NAV.
- **Broker capacity:** available units, booked by neighbours, and the player's remaining share.
- **Relative NAV strip:** farm and neighbours with an "Unofficial" label.
- **Sale preview:** commodity, quantity, base price, basis component and final price with the reason for the basis.

## Feedback and consequences

- **Before commitment:** the sale preview shows the current basis and its direction, plus what share broker capacity has left.
- **After commitment:** the realised price with the basis component broken out, a ledger line and a journal entry.
- If basis moves between preview and confirmation, the player is warned and must confirm the new price.
- Neighbour-driven pressure is attributed in plain language, never as an anonymous "market factor".
- Relative NAV is labelled as context and excluded from results and ranking.
- **In-dialog receipt:** the sale receipt itemises quantity × (base + basis) = realised price, names the broker and the basis at settlement; the store receipt shows the bin, bushels stored and the basis at the moment of storage - both stay on screen until dismissed.

## Progression and unlocks

- Appears with the first market sale. Early game teaches basis as a price component; later the player learns seasonal timing around neighbour supply.
- Orchard's stable identity lets the player build a mental model across seasons.

## Failure and recovery

- **No capacity at the broker:** refuse specifically and suggest another broker, channel or week.
- **Stale basis:** warn and refresh before confirming.
- **No arena active:** show "no neighbours this run" and keep the basis explanation generic rather than inventing an NPC cause.
- **Competitor view error:** inline retry with the last known rows marked stale.
- Nothing in a failed sale changes cash, inventory or work orders.

## Workers and automation

- Neighbours affect broker capacity, which interacts with the player's contracted hauling and storage choices. The Contractor and Elevator views cross-link to the same capacity numbers.
- The AI cockpit shows the model's sell-versus-store reasoning beside the basis evidence it saw.

## Accessibility and comfort

- The basis chart has a data-table alternative and a text summary of the latest move.
- Bands are labelled ranges; relative NAV has a text description.
- Sale prices are tabular with units and right-aligned.
- Tables are sortable by keyboard with visible focus.
- Reduced motion disables chart transitions.
- At 360 px the basis chart's table and the sale preview stack (price lines above the quantity stepper) with no horizontal overflow; Sell and Store stay 44 px targets, and axe reports no serious or critical violations with the sale confirmation open.
- Names match visible content: the basis line is announced as "Basis, +35 cents per bushel, last moved day 12 by regional supply", matching the chart caption and the table.

## Player mental model and learnability

- **Prerequisites:** the student has sold a commodity once and has seen a price with a basis component, or can learn it from the sale preview.
- **Likely misconception:** "the basis is a random market factor." The basis detail attributes regional supply to Orchard in plain language, and the caption says neighbours are seeded.
- **First success:** open a sale, read the basis line, follow the supply note to Orchard's row, and choose to sell now or store with the reason visible.
- **Teaching order:** what basis is, who affects it locally, how to read broker capacity, then when to sell versus store.
- **Safe practice:** the sale preview is non-binding until confirmed, so a student can compare sell-now and store scenarios first.

## Usability risks

- **Selling on a basis that moved since preview** - prevention: the confirmation re-reads the basis and shows the new price; recovery: the player must confirm the new price or cancel.
- **Treating Orchard's band as a leaked ledger** - prevention: acreage is a labelled range, never an exact figure; recovery: the Neighbours caption explains the band is published, not private state.
- **Reading relative NAV as a rank** - prevention: the strip is marked unofficial and excluded from the result card; recovery: the leaderboard is a separate view with no neighbour rows.
- **Assuming a neighbour caused the basis when the arena is inactive** - prevention: if no arena is active the note says "no neighbours this run"; recovery: the basis explanation falls back to generic market text.
- **A missing basis reads as zero** - prevention: an unavailable basis shows "Basis not published" and the final price is withheld rather than computed at 0; recovery: the basis detail gives the last known value with its day and a refresh.
- **The moved-basis confirmation traps the player** - prevention: the new-price dialog keeps Cancel as a real exit and Escape cancels, not confirms; recovery: the original preview is restored with the old price shown beside the new one.

## Emotional experience and pacing

- **Before:** curiosity - "why did my price move?"
- **During:** focus at the sell-or-store decision, with the basis direction and broker capacity in view.
- **After:** confidence when the realised price matches the preview, with the basis component broken out.
- **Peak and ending:** the moment a regional-supply marker lines up with a basis move is the peak; the settlement ticket with the basis component itemised is the ending. Remove any feeling that prices are arbitrary.

## Juice and feedback moments

- **Basis line updates** (level 1): the basis chart marks the supply-driven move with a labelled marker; reduced motion: no chart transition, marker stays; sound: none.
- **Sale confirmed** (level 2): the realised price counts to the exact value with the basis component shown; reduced motion: final values with a highlight; sound: register chime, opt-in.
- **Capacity shortage** (level 1): the broker panel shows remaining share and suggests another broker or week; reduced motion: same; sound: none.

## Open questions

- Do students learn basis faster from the chart or from the sentence "what this means for you"?
- Should the supply attribution name Orchard by default or only on demand?
- What is the smallest basis swing that students notice, and does the preview need a direction arrow?

## Acceptance criteria

- [ ] A student can see that a neighbour's supply affects the basis and broker capacity.
- [ ] Basis changes are attributed in plain language with a history view.
- [ ] The sale preview and confirmation show the basis actually received.
- [ ] Relative NAV is labelled unofficial and excluded from the score.
- [ ] Capacity shortages name an alternative.
- [ ] No hidden neighbour state is leaked and the arena is deterministic per seed.
- [ ] An absent arena is shown honestly.
- [ ] Commodity, quantity, broker and storage are chosen from existing farm pickers; the basis is read-only with its unit.
- [ ] Settled sales end in a receipt that itemises base, basis and realised price; storage ends in a receipt naming the bin and bushels.
- [ ] An unavailable basis shows "not published", never 0, and the final price is withheld.
- [ ] A basis that moved after preview requires an explicit re-confirm, with Escape cancelling and the old price still visible.
- [ ] At 360 px the basis table and sale preview do not overflow, and axe is clean with the sale confirmation open.

## Core dependencies (out of scope)

- Basis formation, NPC seeded economics and arena advancement are core/runner-owned; the UI reads what the arena publishes.
- Official-board versus neighbour reporting is a scoring-server concern; the UI cannot opt a neighbour into the board.
