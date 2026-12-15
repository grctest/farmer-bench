# Neighbour farmer (Hansen Family Farm) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-11-neighbour-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the shared Counterparty panel already gives each neighbour a standing gauge, a band word, per-event causes with signed deltas, a linked history and terms warnings, and the Neighbours desk adds shared-capacity and unofficial standings tables, but the detail omits the published distance and bearing, trade and equipment-loan terms have no preview or obligation banner, complaints have no response path, and neighbours and competitors still share one table.

## What the prompt asks for

- A neighbour relationship legible as standing, history and current terms, not a hidden number.
- Good behaviour turned into better terms; bad behaviour into visible, repairable cost.
- The difference taught between a neighbour relationship and a competing NPC farm.
- Shared capacity (elevator slots) felt as fair and negotiated.
- Lend/borrow kept honest: a machine leaves, comes back and is accounted for.
- A Neighbours directory with kind icons (family farm, co-op, food bank, town, water body) and standing badges.
- A neighbour detail card: name, kind, acres, main crop, distance and bearing, standing band, a plain "what this affects", and a history timeline.
- A separate competitor card labelled "Competing farm" with acreage, crew, machines and contractor share.
- A trade dialog with good picker, quantity, standing-adjusted price and a compare line against spot.
- A lend/borrow sheet with machine, condition, return date and an outstanding-obligation banner.
- An elevator slot board with available slots, who is queued, your position, and whether standing helped.
- Warnings for open complaints and borrowed machines due back, and a visible complaint escalation.
- Before commitment: the standing band, the exact price effect and the inventory/cash effect.
- After commitment: a signed standing delta with a reason, a history entry, a journal line and a trade settlement.
- An in-dialog receipt for the settled trade or transfer with "Do another" / "Done".
- Progression: directory and a simple trade, notify-before-spray, the complaint repair flow, then lend/borrow, donations, slot contention and multi-neighbour comparison.
- Failure paths: hostile refusal, unreturned machine, standing collapse, lost slot, invalid trade that rolls back.
- Accessibility: standing as number, band and reasons; Hansen entities distinguished without colour; keyboard timelines; typed quantities; reduced motion; keyboard-complete dialogs; 360 px reflow; 44 px targets; axe-clean; accessible action names that include the neighbour.
- The same standing vocabulary as crew, no automation by default, and an AI timeline view of the NPC farm's recent moves.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour directory with kind distinction | partial | partial | partial | Relations `neighbours-desk.tsx:32-34`; relation sentences `neighbours-desk.tsx:44-49`; kind text `counterparty-panel.tsx:174-180`; no icons |
| Detail: name, kind, acres, crop, distance, bearing | partial | no | no | Published `observe-views.ts:2145-2156`; UI reads only scalars `neighbours-desk.tsx:204-235`; `counterparty-plan.ts:108-127` ignores distance |
| Standing with band and "what it affects" | yes | yes | partial | `bandFor` `counterparty-plan.ts:459-466`; gauge `counterparty-panel.tsx:183-215`; outlook `neighbours-desk.tsx:92-98`; warnings `counterparty-plan.ts:584-615` |
| Standing causes and history | yes | partial | partial | Causes `counterparty-plan.ts:358-427`; history `counterparty-panel.tsx:290-333`; row limits `counterparty-plan.ts:16-17` |
| Separate competing farm | partial | partial | partial | Chips `neighbours-desk.tsx:267-272`; `relativeNav` `competitor-plan.ts:92-113`; neighbour rows in the same table `competitor-plan.ts:55-78`; no "Competing farm" label |
| Trade with standing-adjusted price | partial | partial | no | Engine `community.ts:880`; generic form only; no preview case `action-summary.ts:449-490` |
| Donate | partial | partial | no | Tool `community.ts:1386`; donations read back `counterparty-plan.ts:390-405` |
| Lend / borrow with return obligation | partial | partial | no | `share_equipment` `community.ts:1166`; `return_equipment` `community.ts:1292`; no loan surface in the dashboard |
| File / respond to complaints | partial | partial | no | `file_complaint` `community.ts:1616`; `respond_to_complaint` `community.ts:1772`; causes are read-only `counterparty-panel.tsx:217-261` |
| Elevator slot contention and fairness | partial | partial | partial | Elevator queue `market-depth.tsx:398-445`; shared capacity `neighbours-desk.tsx:487-634`; booking `logistics.ts:1317` is not in the board |
| Notify before spraying | no | no | no | No notify action; drift risk tool `community.ts:1905` unreferenced in the UI |
| Rejected trade leaves stock and cash unchanged | partial | partial | no | Generic error banner `outcome-banner.tsx:468-540`; no trade-specific preview |
| Empty state | partial | n/a | n/a | "No neighbour or community records match." `neighbours-desk.tsx:327-330` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

- Distance and bearing are already published per neighbour (`observe-views.ts:2153-2154`) but `rowFromFacts` reads only standing, band, reputation, blacklist, cause, defaults and violations (`counterparty-plan.ts:108-127`), so the detail cannot show them.
- Acres and main crop exist in the neighbour catalog (`src/farmbench/catalog/data/community/neighbours.json`) but are never projected into the community slice (`observe-views.ts:2145-2169`).
- There are no kind icons anywhere; the only distinction is a relation sentence (`neighbours-desk.tsx:44-49`).
- Trade is a schema form: no good picker, no bounded quantity from stock, no standing-adjusted unit price, no spot comparison and no cash-after line before commit (`action-summary.ts:449-490` has no trade case).
- Equipment loans have no surface at all: `share_equipment` and `return_equipment` are reachable only through the tool index, and no dashboard row tracks an outstanding loan or due day.
- Complaints are retrospective rows in the cause list (`counterparty-panel.tsx:217-261`); `respond_to_complaint` with its priced mitigation is never offered beside them.
- The elevator slot board is read-only; `schedule_delivery` is reachable only from the haul wizard (`haul-settle-wizard.tsx:56-62`) and the Settlement desk, not from the board where contention is shown.
- The competitor table mixes neighbour and competitor records by kind regex (`competitor-plan.ts:10,55-78`); only a chip and a "Kind" column separate them, and no card says "Competing farm".
- The same `CounterpartyPanel` is mounted on both the Counterparty and Neighbours desks (`office-dialog.tsx:233-241,268`), so one surface appears twice with no stated role difference.
- A missing stock value can render as an absent field rather than "not published" in the trade form, inviting a zero reading.

## Proposed UX

- **One relationship place.** Keep the Counterparty panel as the generic ledger and make the Neighbours desk the home: a directory of cards grouped by role (Neighbour, Family farm, Co-op, Food bank, Town, Competitor), each with a kind icon plus text, a standing band badge and one line of "what this affects".
- **Neighbour detail sheet:** name, kind, acres, main crop, distance and bearing (a small compass glyph, text-bearing included), standing gauge with band word, a reason list, a terms block, and a reverse-chronological history timeline. The competitor gets its own card with a "Competing farm" label and no trade verbs.
- **Trade sheet:** good picker from inventory, quantity stepper bounded by sellable stock (or the neighbour's offer when buying), unit price with the standing multiplier shown as "Friendly ×1.03", a spot comparison line, cash after, and a standing-effect estimate. Confirm opens the engine form with everything prefilled; the receipt stays in the sheet with price, cash, standing delta and reason, plus "Do another".
- **Lend/borrow sheet:** machine picker with condition, direction, a return date shown with its default and bounded, the engine-derived fee, and an outstanding-obligation banner that persists on the machine card until `Return machine`.
- **Complaint card:** each open complaint in plain words, the priced mitigation, a respond action with the standing-delta preview, and a result receipt. Escalation is a badge that grows, never a log-only notice.
- **Elevator slot board:** a week list with capacity, booked, your units, owner labels for queued NPCs, a fairness note, and Book/Cancel beside each day. Standing's effect is stated in words, not implied.
- **Notify before spraying:** the spray planner offers Notify when a sensitive neighbour is within drift range, with distance, bearing and the drift-risk read; the notification lands in that neighbour's history.
- **Empty states:** "No neighbours nearby yet. Explore the map." and a separate "No elevator capacity records this week."

## Data and server needs

- Project the neighbour catalog's acres and crop into the community slice beside the published name, kind, distance, bearing, sensitive crop, standing and interaction day (`observe-views.ts:2145-2169`).
- Publish a trade quote for `trade_with_neighbour`: unit price, spot, standing multiplier, quantity bounds and the expected standing delta (`community.ts:880` computes the price server-side).
- Publish open equipment loans per machine and neighbour with direction, due day and fee, so the obligation banner has a source.
- Project complaint notices with id, kind, magnitude, mitigation cost and the response options that `respond_to_complaint` accepts (`community.ts:1772`).
- Expose slot booking on the elevator view (day, capacity, your units) and keep `schedule_delivery` as the committing tool (`logistics.ts:1317`).
- Keep the bounded slices and redaction: no neighbour internal state, no seed, and absent fields labelled rather than zeroed (`counterparty-plan.ts:459-466` already does the band honestly).

## Accessibility

- Standing is always number, band word and a short reason list; colour never carries it alone.
- The Hansen neighbour and the competing farm are distinguished by name, icon and text label.
- Timelines are keyboard-scrollable and listed newest first; each entry is a list item, not a canvas.
- Trade quantities accept typed values, show available stock and refuse above it with the bound named.
- Reduced motion removes map pulses and badge pops; the slot board stays a readable table.
- The trade dialog and lend sheet are keyboard-complete, Escape closes with a discard guard, focus returns to the neighbour card, cards reflow to one column at 360 px, and Trade/Lend/Return keep 44 px targets.
- Axe is clean of serious/critical violations on the detail with the trade dialog open, and each action's accessible name includes the neighbour's name so two Hansen cards cannot be confused.

## Player mental model and learnability

- **Prerequisites:** the student has met a neighbour and knows standing changes terms.
- **Likely misconception:** the neighbour and the competing farm are the same entity. Hansen Family Farm is a relationship you trade with; the competing farm is a rival for elevator slots and contracts.
- **First success:** trade a small quantity and see the standing-adjusted price compared with spot.
- **Teaching order:** the directory and card, a trade, the standing reason list, then lend/borrow and slot contention.
- **Safe practice:** the first trade is small, and a rejected trade leaves inventory and cash unchanged.

## Usability risks

- **Confusing the neighbour with the competitor** - prevention: separate cards with distinct icons and a "Competing farm" label; recovery: each card names its role in one sentence.
- **Forgetting a borrowed machine** - prevention: the obligation banner and due date follow the machine; recovery: `Return machine` from the banner.
- **Trading at low standing without knowing why** - prevention: band, multiplier, delta and reason list before confirm; recovery: `Respond` or `Donate` to rebuild.
- **Double-booking an elevator slot** - prevention: the board shows contention, your position and the booked units; recovery: `Rebook`.
- **A missing stock value read as zero** - prevention: the trade sheet says "not published" and disables the field with the reason; recovery: open the inventory panel to resync.
- **A return date left at its silent default** - prevention: the default is shown and the banner previews the due date; recovery: change it before the machine leaves.

## Emotional experience and pacing

- **Before:** goodwill toward a familiar neighbour.
- **During:** negotiation with a visible price effect and a finite number of rounds.
- **After:** satisfaction at a fair trade; mild guilt at a late return.
- **Peak and ending:** the slot board resolving fairly is the ending. Remove the feeling that standing is a hidden number.

## Juice and feedback moments

- **Trade settled** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): the price line and standing delta land in the history timeline; reduced motion: instant entry; sound: none.
- **Standing change** (level 1): the band badge updates with its reason; reduced motion: same; sound: none.
- **Machine lent** (level 2 Guided Farm / 1 Manual): the machine leaves the yard with a return-obligation banner; reduced motion: instant transfer; sound: none.

## Open questions

- Do students separate the neighbour from the competitor after one season?
- Is lending equipment ever worth the risk, or is it only a trap?
- Should standing affect elevator slot priority visibly, or is that unfair to explain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can trade with a neighbour and see standing affect the price.
- [ ] The neighbour relationship and the competing NPC farm are never shown as the same entity.
- [ ] A complaint lowers standing visibly and offers an actionable repair path.
- [ ] Lend/borrow creates a return obligation that stays visible until the machine comes back.
- [ ] A shared elevator slot shows contention and fairness and cannot be double-booked.
- [ ] A rejected trade leaves inventory and cash unchanged.
- [ ] No raw tool name, JSON or counterparty id appears on a neighbour surface; each Hansen entity carries a plain role label.
- [ ] Trade quantity is bounded by available stock, unit-labelled, and the price preview is labelled standing-adjusted before confirm.
- [ ] The trade and lend sheets end in an in-dialog receipt with money and standing lines and a "Do another" action.
- [ ] The standing delta and its reason appear together, and an unknown stock value reads "not published", never zero.
- [ ] At 360 px the cards and sheets do not overflow horizontally, axe is clean of serious/critical violations, and a test names the return-obligation banner behaviour.

## Core dependencies (out of scope)

- Standing deltas, complaint magnitudes, drift risk, NPC behaviour and elevator slot allocation are engine rules; the UX presents them.
- The neighbour catalog entry (acres, crop, distance, standing) is catalog data; the UX reads it once it is projected.
- No home-life or social relationship is simulated, and the UX should not suggest one.
