# Neighbour Hansen (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-01-npc-hansen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the arena exists and the Neighbours desk already shows an unofficial relative-NAV table and a shared-capacity ledger, but Hansen's booked capacity is attributed to a single round-robin owner, the player's own share is never shown beside it, and the tight-week tip that is supposed to explain a contested week can never fire.

## What the prompt asks for

- Make Hansen a visible market force: a named neighbour with a published operating band and a relative NAV row, not a hidden multiplier.
- Show where Hansen takes capacity - elevator slots and contractor crew-days - with the player's remaining share beside it.
- Preserve fairness: the NPC is seeded and scripted, never reads the player's farm, and its pressure is bounded.
- Keep neighbour reporting separate from the official leaderboard: context, not the player's scored board.
- Give the player levers: book earlier, use another elevator, hire owned equipment, or choose another service week.
- Guided Farm: a "Meet your neighbours" card and a tip when an elevator queue or contractor week is tight.
- Manual: Market → Neighbours panel, Elevator screen with slot owners, Contractor Market with regional demand, More Tools competitor view.
- AI cockpit: competitor rows in the observation, the model's response, and the resulting capacity line.
- Failure is non-destructive: queue full, no arena, stale capacity and unavailable view each keep the player's cash and work orders intact.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbours table: name, description, size band, enterprises, performance band | partial | partial | no | `competitorRows` reads only NAV, standing and band from record fields (`competitor-plan.ts:49-69`); the table prints `band ?? 'not reported'` and never shows crop ids (`neighbours-desk.tsx:437-466`) |
| Relative NAV strip, clearly unofficial | yes | yes | no | `relativeNav` labels every row "unofficial neighbour estimate" (`competitor-plan.ts:71-116`) and the panel repeats the caption (`neighbours-desk.tsx:398-410`) |
| Capacity attribution by owner | partial | partial | no | The capacity table shows one `Holder` per slot (`neighbours-desk.tsx:521-538`), but each slot's `bookedUnits` is the sum of every NPC while `ownerId` is assigned round-robin (`competitor-arena.ts:130-160`) |
| Player's remaining share beside NPC bookings | no | no | no | `farmBookedUnits` exists on the slot (`advanced-systems-state.ts:174-189`) but no table column renders it (`neighbours-desk.tsx:493-545`) |
| Stacked bar of booked units with a table equivalent | no | no | no | No bar component; `capacityDrawers` keeps only flat scalars (`competitor-plan.ts:145-176`) |
| Tight-week tip naming Hansen | no | no | no | The tip requires `row.available <= 2` (`neighbours-desk.tsx:273-279`), and slot records never carry `available`, so the panel always says "No tight weeks" (`:596-610`) |
| Contractor regional demand | no | partial | no | The contractor week list shows capacity and "next week with capacity" (`contractor-desk.tsx:440-470`), while `npcContractorCapacityPct` is published (`observe-views.ts:5019-5021`) and never read |
| Elevator slot owners in the queue | partial | partial | no | `BuyerBoard` shows queue days and free units per slot but not `ownerId` or `farmBookedUnits` (`market-depth.tsx:337-360`) |
| Alternative week or outlet from a refusal | no | partial | no | `SLOT_FULL` returns `nextAvailableDay`, `npcBookedBu` and `farmBookedBu` (`logistics.ts:1388-1401`), shown only as raw detail rows (`journal-panel.tsx:231-244`); contractor booking has a real week picker (`contractor-booking-wizard.tsx:200-230`) |
| Explanation that neighbours are seeded actors | no | no | no | The fairness comment lives in `competitor-arena.ts:1-7`; no popover or copy repeats it |
| Sort and filter competitors | partial | partial | no | The relationship board has a search (`neighbours-desk.tsx:310-320`) but table headers are not sortable |
| Empty state when no arena exists | yes | yes | no | "No neighbours in this run." (`neighbours-desk.tsx:402-404`) and "No elevator, contractor or broker capacity records." (`:479-483`) |
| Determinism note (same seed, same neighbours) | no | no | no | Not stated in any screen |
| AI rows, response and capacity line | no | no | partial | Timeline is filtered log text (`AIScreen.tsx:170-208`); trace shows tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- The holder column misleads: one owner label is shown for a slot whose booked units are pooled from all four NPCs (`competitor-arena.ts:130-160`), and the per-owner summary that would correct it (`competitor-arena.ts:229-235`) is not in the elevator slice (`observe-views.ts:1513-1523`).
- The player's own reservation is invisible: `farmBookedUnits` is mirrored onto the shared slot for exactly this reason (`advanced-systems-state.ts:180-189`) but no panel shows it.
- The tight-week tip is dead code in practice because elevator slot records have no `available` field (`neighbours-desk.tsx:273-279`).
- A refusal explains nothing actionable: `nextAvailableDay` and the NPC/player breakdown are buried in a collapsible raw-details list (`journal-panel.tsx:231-244`).
- Regional contractor demand is published but never attributed to Hansen in the contractor desk (`observe-views.ts:5019-5021`, `contractor-desk.tsx:440-520`).
- The "published operating band" is always "not reported"; size and enterprise data that does exist (640 ac, corn/soybean/wheat) is not shown because arrays are dropped from record fields (`records.ts:149-170`).
- No fairness explanation and no determinism note, even though both are design-critical in a benchmark.
- Guided Farm has no neighbours card, and the competitor view is not in the action catalog - only `get_elevator_matrix` is (`action-catalog.ts:763-766`).

## Proposed UX

- **Neighbours overview** in Market: Hansen's row with name, one-line description, size band derived from acres ("640 ac · large"), enterprise chips (corn, soybean, wheat), performance band from standing, NAV, and "vs my NAV" with a `+/-` amount and ratio. A caption "Unofficial neighbour view - never part of your score".
- **Fairness popover**: "Neighbours are seeded actors. They never see your farm, and their published band is a range, not their private numbers. The same seed reproduces the same behaviour."
- **Capacity detail** for a selected day: a stacked bar with segments You / Hansen / Orchard Ridge / Prairie / Willow Creek / Unbooked, each labelled with units and share; a table with the same numbers; a line "You booked 1,200 bu of 5,000; neighbours 3,500; open 300".
- **Tight-week banner** on the market and contractor screens: "Hansen holds 1,750 bu on day 87; 300 bu left" with "Show alternatives".
- **Refusal panel**: "Day 87 is full - you 500, Hansen 1,750, others 1,750, open 0. Next day with room: 88" plus a "Book day 88" button that opens the delivery form prefilled.
- **Contractor quote**: a regional-demand line "NPC crews book 35% of regional capacity; this week has 60% open" beside the player's own crew.
- **Sortable competitor table** by name, size and standing, with a channel filter.
- **Guided "Meet your neighbours" card** on first market open: one sentence per neighbour, the band, and a button into the capacity view.
- **AI cockpit**: each competitor read as `get_competitors → Hansen NAV $420k (rank 2/4)`, then the model's alternative booking, then the resulting capacity line.
- **Stale-capacity warning** in the booking dialog when the slot changed since the view loaded, with a refresh before confirm.

## Data and server needs

- `TurnContext.desks.sales.elevator.slots[]`: add `ownerBreakdown[]` (ownerId, bookedUnits, sharePct) from `competitorArenaSummary` (`competitor-arena.ts:200-245`), plus `farmBookedUnits` and `availableUnits`.
- `TurnContext.competitors[]`: id, name, description, acres, sizeBand, standing, performanceBand, navCents, cropIds, contractorCapacityPct, lastActionDay.
- `TurnContext.desks.contractor.npcContractorCapacityPct` surfaced from `observe-views.ts:5019-5021`, with the contractor source label (`npc_arena` vs `seeded_regional_market`).
- Structured booking-refusal fields (`nextAvailableDay`, `npcBookedBu`, `farmBookedBu`, `capacityBu`) promoted from tool details into a typed action result so the UI can offer the alternative.
- Counterparty reputation keeps `lastReason` and `lastUpdateDay` (`community-state.ts:37-44`) to explain neighbour standing changes.
- Never expose competitor private NAV beyond the published row or the arena seed.

## Accessibility

- The stacked capacity bar has a table equivalent with owner, units and share; every segment is labelled, not colour-only.
- Bands are labelled ranges ("mid-size") with a tooltip for the numeric range, and the NAV strip has a text summary.
- Tables are keyboard navigable with sortable headers and visible focus (`fb-focus` in `global.css`).
- Colour distinguishes owners, but each segment also carries text.
- Reduced motion removes bar transitions only (`juice.ts:12-22`, `global.css:216-230`).

## Player mental model and learnability

- **Prerequisites:** the student has booked something - a contractor week or an elevator slot - and knows capacity is finite.
- **Likely misconception:** "Hansen is the game cheating me" or "Hansen's NAV is my ranking." The panel states that neighbours are seeded actors who never see the player's farm, and the NAV strip carries an unofficial caption.
- **First success:** open the capacity view for a contested week, see Hansen's share in the stacked bar, and find an alternative week with room.
- **Teaching order:** who the neighbours are → what they take (capacity) → how to read attribution → how to plan around peak weeks.
- **Safe practice:** the capacity detail is read-only, so a student can explore booked shares and alternatives before committing a booking.

## Usability risks

- **Mixing relative NAV with the official score** - prevention: the strip is labelled "Unofficial neighbour view" and never appears on the result card; recovery: the leaderboard and the strip live on separate screens with no shared rank number.
- **Booking on stale availability** - prevention: the booking dialog shows who holds capacity and remaining units; recovery: a capacity-changed warning asks the player to refresh before confirming.
- **Reading a band as exact numbers** - prevention: the band is a labelled range with a tooltip; recovery: the popover says the published band is not private state.
- **Trust risk: reading one holder as all booked units** - prevention: the segment table lists every owner and the unbooked remainder; recovery: the detail line reconciles the total.

## Emotional experience and pacing

- **Before:** curiosity about who else farms nearby.
- **During:** mild competitive tension when a week is tight, resolved by finding an alternative.
- **After:** competence - "I read the neighbourhood and booked smarter."
- **Peak and ending:** the moment the capacity bar explains a refusal is the peak; the confirmed booking at a chosen alternative week is the ending. Remove any feeling that the NPC is unbeatable or that the NAV strip is a scoreboard.

## Juice and feedback moments

- **Capacity bar segments** (level 1): each owner segment is labelled, and focusing one shows owner, units and share; reduced motion: no bar transition, same labels; sound: none.
- **Tight-week tip** (level 1): the Guided tip names Hansen and the week; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the player's share appears in the calendar with a brief highlight; reduced motion: static marker; sound: stamp click, opt-in.
- **Refusal with alternatives** (level 1): the refusal panel lists the next weeks with capacity; reduced motion: same; sound: none.

## Open questions

- Do students understand "seeded actor" from the popover text, or does it need an example?
- Is relative NAV motivating or confusing at first sight, and should it be hidden until the first sale?
- How early should peak-week contention appear so it teaches planning rather than frustration?

## Acceptance criteria

- [ ] A student can see who the neighbours are and what they compete for.
- [ ] NPC-held capacity is attributed in the elevator and contractor views.
- [ ] The player can always find an alternative week or outlet from a capacity refusal.
- [ ] Relative NAV is clearly separate from the official score and never mixed into the leaderboard.
- [ ] Published bands are ranges and hidden state is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner (`competitor-arena.ts:1-334`); the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them.
- A true "published operating band" range would be a catalog/core field; until then the UI may derive a clearly labelled size band from acres.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The holder column misleads: one owner label is shown for a slot whose booked units are pooled from all four NPCs (`competitor-arena.ts:130-160`), and the per-owner summary that would correct it (`competitor-arena.ts:229-235`) is not in the elevator slice (`observe-views.ts:1513-1523`). - still open
  - The player's own reservation is invisible: `farmBookedUnits` is mirrored onto the shared slot for exactly this reason (`advanced-systems-state.ts:180-189`) but no panel shows it. - still open
  - The tight-week tip is dead code in practice because elevator slot records have no `available` field (`neighbours-desk.tsx:273-279`). - still open
  - A refusal explains nothing actionable: `nextAvailableDay` and the NPC/player breakdown are buried in a collapsible raw-details list (`journal-panel.tsx:231-244`). - still open
  - Regional contractor demand is published but never attributed to Hansen in the contractor desk (`observe-views.ts:5019-5021`, `contractor-desk.tsx:440-520`). - still open
  - The "published operating band" is always "not reported"; size and enterprise data that does exist (640 ac, corn/soybean/wheat) is not shown because arrays are dropped from record fields (`records.ts:149-170`). - still open
  - No fairness explanation and no determinism note, even though both are design-critical in a benchmark. - still open
  - Guided Farm has no neighbours card, and the competitor view is not in the action catalog - only `get_elevator_matrix` is (`action-catalog.ts:763-766`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
