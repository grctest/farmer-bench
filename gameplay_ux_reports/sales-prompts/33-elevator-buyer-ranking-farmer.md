# Elevator buyer ranking - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The engine has a real ranked-destination matrix tool that accounts for price, freight, queue and capacity, but the dashboard shows none of it as a board and never compares quoted with realized net.

## What the prompt asks for

- An Elevators board with a row per buyer: headline, basis, freight, queue, net and rank number.
- A "why this ranks first" drawer that walks from headline to net, one line per component.
- A competitor ticker only when rival activity really changes the queue or offer.
- A destination confirmation showing the chosen buyer, quoted net and day stamp.
- A receipt comparison of quoted versus realized net with any difference explained.
- A `Rank buyers` action and a `Refresh board` that marks changed rows.
- A basis field the player cannot edit, with the reason stated.
- A full-buyer path to re-rank without losing the load.
- A learning recap (`You chose #2; #1 would have netted $X more`).
- An AI cockpit with the ranked alternatives, the chosen destination and realized net.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Elevator board with rank and components | no | partial | no | `get_elevator_matrix` (`src/farmbench/tools/registry/logistics.ts:798`) ranks by net revenue and prints capacity, queue and dockage lines, but only as a text tool result in `PlayScreen.tsx` |
| Why-this-rank waterfall | no | no | no | No component; the tool output is prose |
| Competitor ticker | no | no | no | Competitor queue exists in the engine (`competitorQueueBuForDay`) but is not surfaced as a ticker |
| Destination confirmation | no | partial | no | `schedule_delivery` is a generic form with day/destination/bushels |
| Receipt quoted vs realized net | no | no | no | Inbox text blob only (`InboxEntryView.text`) |
| Basis read-only with reason | no | partial | no | `SchemaForm` renders the field as declared; no lock or explanation |
| Re-rank after a full buyer | no | partial | no | Engine returns `SLOT_FULL` with a next day; the player must manually re-run the matrix |
| AI ranked alternatives comparison | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- The ranking exists only inside a specialist tool's prose result; there is no table, rank badge or waterfall in `src/_astro/src`.
- `TurnContext` does not project elevator offers (headline, basis, freight, queue, net, capacity) for a board.
- No confirmation step shows the chosen destination's quoted net and day stamp before booking.
- There is no receipt comparison or learning recap after settlement.
- Basis is a form field with no read-only treatment or "the market sets it" explanation.

## Proposed UX

- **Elevators board** (Guided Farm, Market group): a table with `#`, buyer, headline, basis, freight, queue, net and a `Choose` button; a summary sentence above it (`Riverton ranks #1: highest net after freight and queue`).
- **Why-this-rank drawer**: waterfall rows from headline to net (`$5.12 headline`, `+$0.04 basis`, `-$0.10 freight`, `-$0.04 wait`, `= $5.02 net`) with a table view.
- **Competitor ticker**: only on real changes: `Hansen Co-op took 4 loads - Riverton queue +20 min`.
- **Destination confirmation**: `Riverton - quoted net $5.02/bu, as of day 142`, with `Book` and `Re-rank`.
- **Receipt comparison**: `Quoted $5.02` vs `Realized $4.96`, with `Difference: -$0.06 - queue wait 18 min longer than estimated`.
- **Learning recap** after settlement: `You chose #2; #1 would have netted $180 more after the queue.`
- **Basis field**: disabled with the note `Basis is set by the market - you cannot enter it`.
- **Primary flow**: board -> rank -> inspect -> choose -> confirm -> haul -> settle -> receipt comparison.

## Data and server needs

- Expose the `get_elevator_matrix` ranking as structured data in `TurnContext` or via a dedicated read endpoint: buyer, headline, basis, freight, queue minutes, wait cost, net, capacity left, day stamp, changed flag.
- Include the chosen destination and quoted net in the booking confirmation payload.
- Return realized net and a difference breakdown (queue, grade, fees) from `settle_elevator` into `InboxEntryView.details`.
- Surface competitor activity that changed a queue or offer as an alert with a stable id.
- Redaction: keep basis formation internals hidden; show the published basis and net.

## Accessibility

- Ranking uses numbers and text, not medal colours.
- The waterfall has a table view.
- Queue minutes and money are tabular with units.
- Keyboard path: Market -> Elevators -> Rank -> row -> Choose.
- Reduced motion disables board shuffle animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Buyers are ranked by net revenue with headline, basis, freight and queue visible.
- [ ] The "why this rank" breakdown adds up from headline to net.
- [ ] The player cannot enter a basis or price, and the reason is explained.
- [ ] The receipt compares quoted and realized net with any difference explained.
- [ ] A full or rejecting buyer offers a re-rank path without losing the load.

## Core dependencies (out of scope)

- Basis formation, freight rates, queue throughput and competitor behavior are engine calibration and simulation.
- Which buyers exist and their receiving capacity are catalog truth.
- Standing effects on offers belong to the reputation system.
