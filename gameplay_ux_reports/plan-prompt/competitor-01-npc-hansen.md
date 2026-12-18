# Neighbour Hansen (NPC competitor) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/competitor-01-npc-hansen.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Neighbours desk still publishes an unofficial relative-NAV table, shared-capacity drawers with the farm's booked units and share, a declared NPC contractor-share table with honest caveats, tight-week tips, a basis panel and an apiary channel, and the arena is seeded and deterministic; no gap from the previous report is fully retired. The table still has no operation-size or performance band (`neighbours-desk.tsx:459-461`), the slot "rotation holder" is still a round-robin index rather than an attribution of booked units (`competitor-arena.ts:129-149`), owner shares are still declared percentages normalised to 100% (`:219-235`), private competitor fields - cash, last action, exact acres - still print in the Selected record panel (`neighbours-desk.tsx:205-236`), tight-week tips still trigger only at `available <= 2` and print a unitless number (`:279-285`, `:690-699`), and the projected `npcContractorCapacityPct` and the published `desks.competitors` summary are still never rendered (`observe-views.ts:5818-5819`, `observation.ts:3747-3751`). New this audit: the protocol now admits the rotation holder is not the owner of every booked unit (`protocol.ts:1281-1282`), yet there is still no per-owner booked-units view, no Guided "meet your neighbours" entry, and no sortable or 360 px-safe capacity tables.

## What the prompt asks for

- Hansen as a visible, comprehensible market force: a named neighbour with a published operating band and a relative NAV row, not a hidden multiplier.
- Where Hansen actually takes capacity - elevator slots and contractor crew-days - with the player's remaining share beside it.
- Fairness: the NPC is seeded and scripted, never reads the player's live farm, and its pressure is bounded so the player can still act.
- Reporting kept separate from the official leaderboard: neighbours are context, not competitors on the player's scored board.
- Player levers: book earlier, use another elevator, hire owned equipment, or choose a different service week.
- Guided Farm: a "Meet your neighbours" card on the farm map or market, and a tip when an elevator queue or contractor week is tight ("Hansen has booked part of this week").
- Manual: Market -> Neighbours panel with the competitor table; Elevator screen with slot owners; Contractor Market with regional demand; a More Tools entry.
- AI cockpit: competitor rows in the model's observation, the model's response (rebooking, alternate outlet) and the resulting capacity line.
- A Neighbours table with name, one-line description, operation-size band, enterprises, published performance band and relative NAV; Hansen is a normal row, not a boss card.
- Capacity detail as a stacked bar by owner (you, Hansen, other neighbours, unbooked) plus a table of the same numbers.
- A relative NAV strip captioned "Unofficial neighbour view", with no rank mixing.
- An empty state "No neighbours in this run" instead of fabricated rows, and an explanation popover: neighbours are seeded actors, never see the player's farm, and the published band is a range, not private numbers.
- A tight-booking dialog that shows who holds capacity and what alternatives remain; no hidden reservation shown as available and then denied.
- Determinism: the same seed reproduces the same neighbour behaviour in a replay.
- Accessibility: bands as labelled ranges with a numeric tooltip, keyboard-navigable sortable tables, labelled stacked-bar segments, reduced motion removing bar transitions, and 360 px layouts with no horizontal overflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbours table with name, kind, standing, band, relative NAV | partial | partial | no | table `neighbours-desk.tsx:407-486`; rows built `competitor-plan.ts:56-75`; `NpcCompetitorState` has no band (`advanced-systems-state.ts:158-171`) |
| Relative NAV strip captioned unofficial | no | yes | no | panel and caption `neighbours-desk.tsx:407-410`; note `competitor-plan.ts:77-78`; delta and ratio `:115-121` |
| One-line description and enterprises | no | partial | no | only kind and standing in the table (`neighbours-desk.tsx:446-476`); crop ids become record links (`sessions/records.ts:170-185`) and are not rendered |
| Capacity detail by owner with player share | partial | partial | no | capacity table `neighbours-desk.tsx:488-638`; `capacityDrawers` `competitor-plan.ts:155-198`; `playerSharePct` `:177-180` |
| Stacked bar of You / Hansen / Others / Unbooked | no | no | no | text tables only (`neighbours-desk.tsx:500-573`); no bar component in the desk |
| Real attribution of booked units to an owner | no | no | no | slot `ownerId` is a round-robin rotation holder (`competitor-arena.ts:129-149`, owner at `:135-136`); admitted in `protocol.ts:1281-1282`; caveat `neighbours-desk.tsx:624-627` |
| NPC contractor demand shown | no | no | no | `npcContractorCapacityPct` projected `observe-views.ts:5818-5819`, typed `protocol.ts:1734` and `:2723`, published in `desks.competitors` (`observation.ts:3747-3751`), never rendered in `_astro` |
| Tight-week tip with owner and alternatives | partial | partial | no | tight rows keyed on `available <= 2` (`neighbours-desk.tsx:279-285`), panel `:681-703`; no Guided tip; `suggestions.ts` has no neighbour entry |
| Booking refusal names the full week and next alternative | partial | partial | no | destination status badge `destination-board.tsx:44-51`; contractor next-week line `contractor-desk.tsx:610-617`; neither shows an owner breakdown |
| Guided "Meet your neighbours" card | no | no | no | no suggestion or tutorial step for neighbours/competitors (`suggestions.ts`; `tutorial.ts:99-175`) |
| Market -> Neighbours panel | no | partial | no | Neighbours is its own office desk (`office-dialog.tsx:199-203`, `:280`); `market-desk.tsx` has no neighbour panel |
| Explanation: seeded actors, never see the farm, band is a range | no | partial | no | determinism note `neighbours-desk.tsx:624-627`; no "never sees your farm" copy and no band tooltip |
| Empty state | yes | yes | no | `neighbours-desk.tsx:411-412` |
| Determinism for replay | no | yes | no | note `neighbours-desk.tsx:624-627`; seeded openings `competitor-arena.ts:153-169`; daily advance `:266-334` |
| Private state not exposed | no | no | no | records walk spreads the whole competitor (`competitor-arena.ts:185-192`, `advanced-systems-state.ts:158-171`, `sessions/records.ts:245-306`); `cashCents`, `lastActionDay` and exact `acres` print in `neighbours-desk.tsx:205-236` |
| AI cockpit: neighbour rows, response, capacity line | no | no | partial | decision trace groups tool calls and errors (`decision-trace-panel.tsx:190-291`); no capacity line or competitor view |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

No gap from the previous report is fully retired: every prior item is still open at its relocated reference. New findings are marked (new).

- **No operation-size or performance band.** The Band column falls back to `not reported` (`neighbours-desk.tsx:459-461`): `NpcCompetitorState` has no band (`advanced-systems-state.ts:158-171`), `competitorRows` only reads a `band/rating/tier` fact (`competitor-plan.ts:65`, `:72`), and the competitor schema has no band field (`schemas.ts:1119-1136`, `additionalProperties: false`), even though acres and starting NAV exist for every competitor (`competitors.json:4-57`).
- **Booked-unit attribution is not real.** Every shared slot carries the same aggregate `bookedUnits` and `ownerId` rotates by day index (`competitor-arena.ts:129-149`, owner at `:135-136`); the "Rotation holder" column (`neighbours-desk.tsx:509-511`, cell `:544-546`) can read as ownership, corrected only by a small note (`:624-627`).
- **The NPC share panel is declared percentages, not a booking ledger.** `bookedUnitsByOwner` derives from each competitor's `contractorCapacityPct` and normalises to 100% (`competitor-arena.ts:219-235`); the heading says "NPC contractor shares (declared)" (`neighbours-desk.tsx:582`) and a caveat follows (`ownerCapacityAttribution`, `competitor-plan.ts:248-268`), but there is no stacked bar and no path to a specific neighbour's actual units.
- **Private competitor state reaches the player.** The arena row is spread whole (`competitor-arena.ts:185-192`) and the generic records walk copies every scalar (`advanced-systems-state.ts:158-171`; `sessions/records.ts:245-306`), so the Selected record panel prints `cashCents`, `lastActionDay` and the exact `acres` (`neighbours-desk.tsx:205-236`), contradicting the "no hidden state is exposed" comment (`competitor-arena.ts:180-184`).
- **Two Hansens share one display name.** `neighbour-hansen` (`neighbours.json:5-6`) and `npc-hansen` (`competitors.json:6-7`) both read "Hansen Family Farm", so the relative table can show two rows that look like duplicates, one of them without NAV.
- **Tight-week detection is a cliff.** It requires `available <= 2` units (`neighbours-desk.tsx:279-285`), so a week that is 95% booked never triggers a tip.
- (new) **Tight-week tips mix units.** Elevator slots are capacity units (5,000 per day, `competitor-arena.ts:22-23`) while contractor rows are crew-days, yet the tip prints a bare number with no unit (`neighbours-desk.tsx:690-699`).
- **NPC contractor demand is projected but never drawn.** `npcContractorCapacityPct` is in `ContractorDeskView` (`observe-views.ts:5818-5819`; `protocol.ts:1734`) and in the arena summary (`protocol.ts:2723`), while the Contractor desk renders only the farm's allocation factor (`contractor-desk.tsx:638-643`).
- (new) **`desks.competitors` is published and unused.** The server sends the whole arena summary, including `npcContractorCapacityPct` and `bookedUnitsByOwner`, to the client (`observation.ts:3747-3751`; `protocol.ts:2717-2728`), and no `_astro` component reads it - the data for an honest capacity view already exists on the wire.
- **No Guided card, no Market neighbour panel and no explanation popover.** The desk is discoverable only through the office tab (`office-dialog.tsx:199-203`, `:280`), `suggestions.ts` has no neighbour entry, and the seeded-actor/never-sees-your-farm/band-is-a-range copy is absent (`neighbours-desk.tsx:624-627` covers determinism only).
- (new) **The Neighbours desk is a grab-bag.** Basis, apiary channel, buyer standing and reputation panels all live in it alongside the competitor tables (`neighbours-desk.tsx:640-806`), so "who is taking my elevator" competes with four unrelated panels and has no dedicated view of its own.
- (new) **Only one table is scroll-wrapped.** The relative-NAV table sits in `overflow-auto` (`neighbours-desk.tsx:414`), but the nine-column capacity table (`:500-573`), the owner table (`:583-621`) and the basis table (`:644-674`) have no scroll container, so 360 px overflow is structural.
- (new) **No sort state on the Neighbours table.** Headers are plain `th` elements (`neighbours-desk.tsx:420-444`); the prompt asks sorting by name/size/channel with a visible sort state, and the search boxes in the desk belong to the Relationship board and the counterparty panel (`:322-327`, `:417-422`), not to this table.

## Proposed UX

- **Neighbours panel in the Market desk** (a compact card with `Open the Neighbours desk`) so the prompt's Market -> Neighbours path exists without duplicating the full desk.
- **Competitor table** with columns `Neighbour`, `One-line description`, `Size band`, `Enterprises`, `Standing band`, `NAV`, `vs my NAV`, `Note`; Hansen is a normal row. The size band is a chip such as `Mid-size (300-800 ac)` with the numeric range in a tooltip and an `estimate` marker when derived; enterprises list `Corn · Soybean · Winter wheat`.
- **Relative NAV strip** keeps the current table and caption, adds a text summary (`Hansen 1.4x your NAV`), and never shares a rank number with the leaderboard.
- **Capacity detail** as a stacked horizontal bar per week with segments `You`, `Hansen`, `Other neighbours`, `Unbooked`, each labelled with units and share, plus the existing table underneath. Read it from the published `desks.competitors` summary (`protocol.ts:2717-2728`) instead of re-deriving owner shares. If the engine cannot attribute booked units per owner, the bar shows `NPC pool (attribution not reported)` and says so instead of painting one competitor.
- **Explanation popover** (`?`) on the panel title: "Neighbours are seeded actors. They never see your farm, and their published band is a range, not their private numbers." A second line on the rotation holder: "The steward shown is this week's rotation holder, not the owner of every booked unit."
- **Tight-week tip in the booking dialog**: `Hansen has booked part of this week · 420 bu left of 5,000`, with `Show alternatives` listing the next weeks with capacity and the other outlet; the Guided card "Meet your neighbours" opens the panel when the market first opens.
- **Empty state** stays "No neighbours in this run" and links to the shared market view.
- **Private state**: neighbour rows show name, description, band, enterprises and NAV only - never cash, last action or exact acres - and the note says so.
- **Primary flow:** open the market -> meet the neighbours card -> read the table and the unofficial NAV strip -> open a contested week -> read the stacked bar -> choose an alternative week or outlet -> confirm and see your share in the calendar.

## Data and server needs

- Add a published `size_band` and `performance_band` to the competitor catalog (`schemas.ts:1119-1136`) or project a labelled range from `acres` and `starting_nav_cents`; today neither `NpcCompetitorState` (`advanced-systems-state.ts:158-171`) nor `competitors.json` (`:4-57`) carries one.
- Redact `cashCents`, `lastActionDay` and the exact `acres` from public competitor rows (`competitor-arena.ts:185-192`; `sessions/records.ts:216-232`) or publish them deliberately with a label - not as an accidental spread of state.
- Attribute shared-slot booked units per owner, or expose an explicit `attribution: 'not_reported'` plus a `stewardId` separate from `ownerId` (`competitor-arena.ts:129-149`; `protocol.ts:1281-1282`).
- Derive the owner breakdown from the slot ledger or keep the `(declared)` label and never render it as booked units (`competitor-arena.ts:219-235`); the wire comment "share of the pooled elevator bookings" (`protocol.ts:1285-1290`) currently overstates what the engine computes.
- Render `npcContractorCapacityPct` from `desks.competitors` or `desks.contractor` beside the farm's allocation (`observation.ts:3747-3751`; `protocol.ts:1734`, `:2723`).
- Unify each neighbour identity: one display name per actor, or a qualifier (`Hansen Family Farm · neighbour` vs `· competitor`) in the record label (`neighbours.json:5-6`; `competitors.json:6-7`).
- Publish a tight-week threshold as a percentage of capacity, with a unit per row, instead of a hard `<= 2` units (`neighbours-desk.tsx:279-285`).

## Accessibility

- Current state: only the relative-NAV table is wrapped for overflow (`neighbours-desk.tsx:414`); the capacity, owner and basis tables are not (`:500-573`, `:583-621`, `:644-674`), so the 360 px requirement fails structurally.
- The stacked capacity bar has a table equivalent with owner, units and share; each segment is announced as "Hansen: 12 crew-days, 40 percent".
- Bands are labelled ranges ("mid-size") with the numeric range in a tooltip and text, never a colour.
- Tables are keyboard navigable with sortable headers and readable focus states; colour distinguishes owners but every segment is also labelled.
- At 360 px the Neighbours table becomes one card per neighbour (name, band, NAV) with the capacity table stacked beneath it and no horizontal overflow; row actions stay 44 px targets.
- Reduced motion removes bar transitions; the NAV strip is named "Unofficial neighbour comparison".
- Axe is clean with the booking dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has booked something - a contractor week or an elevator slot - and knows capacity is finite.
- **Likely misconception:** "Hansen is the game cheating me" or "Hansen's NAV is my ranking." The panel states that neighbours are seeded actors who never see the player's farm, and the relative NAV strip carries an unofficial caption.
- **First success:** open the capacity view for a contested week, see Hansen's share in the stacked bar, and find an alternative week with room.
- **Teaching order:** who the neighbours are, what they take (capacity), how to read attribution, then how to plan around peak weeks.
- **Safe practice:** the capacity detail is read-only, so a student can explore booked shares and alternatives before committing a booking.

## Usability risks

- **Mixing relative NAV with the official score** - prevention: the strip is labelled "Unofficial neighbour view" and never appears on the result card; recovery: the leaderboard and the strip live on separate screens with no shared rank number.
- **Booking on stale availability** - prevention: the booking dialog shows who holds capacity and remaining units; recovery: a capacity-changed warning asks the player to refresh before confirming.
- **Reading a band as exact numbers** - prevention: the band is a labelled range ("mid-size") with a tooltip; recovery: the explanation popover says the published band is not private state.
- **Assuming an empty neighbours panel means a bug** - prevention: the empty state reads "No neighbours in this run"; recovery: it links to the shared market view.
- **Relative NAV looks like a rank when a neighbour is ahead** - prevention: the strip carries no ordering number and the caption stays beside the values; recovery: the result card never repeats it and the official board is a separate screen.
- **A fully booked week is disabled with no visible reason** - prevention: the week row reads "0 crew-days left - Hansen and 2 others booked it" with the owner breakdown; recovery: the next available week is one click from the row.

## Emotional experience and pacing

- **Before:** curiosity about who else farms nearby.
- **During:** mild competitive tension when a week is tight, resolved by finding an alternative.
- **After:** competence - "I read the neighbourhood and booked smarter."
- **Peak and ending:** the moment the capacity bar explains a refusal is the peak; the confirmed booking at a chosen alternative week is the ending. Remove any feeling that the NPC is unbeatable or that the NAV strip is a scoreboard.

## Juice and feedback moments

- **Capacity bar segments** (level 1): each owner segment is labelled, and focusing one shows owner, units and share; reduced motion: no bar transition, same labels; sound: none.
- **Tight-week tip** (level 1): the Guided Farm tip names Hansen and the week; reduced motion: same; sound: none.
- **Booking confirmed** (level 2): the player's share appears in the calendar with a brief highlight; reduced motion: static marker; sound: stamp click, opt-in.
- **Refusal with alternatives** (level 1): the refusal panel lists the next weeks with capacity; reduced motion: same; sound: none.

## Open questions

- Do students understand "seeded actor" from the popover text, or does it need an example?
- Is relative NAV motivating or confusing at first sight, and should it be hidden until the first sale?
- How early should peak-week contention appear so it teaches planning rather than frustration?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see who the neighbours are and what they compete for.
- [ ] NPC-held capacity is attributed in the elevator and contractor views, or explicitly marked not reported.
- [ ] The player can always find an alternative week or outlet from a capacity refusal.
- [ ] Relative NAV is clearly separate from the official score and never mixed into the leaderboard.
- [ ] Published bands are ranges and hidden state - cash, last action, exact acres - is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.
- [ ] Capacity attribution and alternatives are reachable without typing an outlet or NPC id, and weeks are shown with dates.
- [ ] A confirmed booking ends in a receipt with the player's share and locked cost, and the Neighbours table updates only on arena advance.
- [ ] A full week is disabled with the owner breakdown and a visible reason, never a bare "busy".
- [ ] Tight-week tips carry a unit and a percentage-of-capacity threshold, not a bare number.
- [ ] The Neighbours table sorts by column with a visible sort state.
- [ ] At 360 px the Neighbours table and capacity detail do not overflow, and axe is clean with the booking dialog open.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner (`competitor-arena.ts:153-169`, `:266-334`); the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them, and relative NAV stays confined to the Neighbours desk (`neighbours-desk.tsx:407-486`).
