# Neighbour Hansen (NPC competitor) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/competitor-01-npc-hansen.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk already renders an unofficial relative-NAV table, shared-capacity drawers with the player's booked units and share, a declared NPC contractor-share breakdown with honest caveats, and tight-week tips, and the arena is seeded and deterministic, but the table has no operation-size or performance band, the slot "rotation holder" is not an attribution of booked units, the projected NPC contractor demand is never drawn, the neighbour rows spread private cash, and the Guided Farm has no "meet your neighbours" card.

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
| Neighbours table with name, kind, standing, band, relative NAV | partial | partial | no | table `neighbours-desk.tsx:406-482`; rows built `competitor-plan.ts:55-74`; `NpcCompetitorState` has no band (`advanced-systems-state.ts:158-171`) |
| Relative NAV strip captioned unofficial | no | yes | no | panel and caption `neighbours-desk.tsx:406-409`; delta and ratio `competitor-plan.ts:107-120`; `UNOFFICIAL_NAV_NOTE` `:76-77` |
| One-line description and enterprises | no | partial | no | `kind` shown, crops and description absent from the table (`neighbours-desk.tsx:416-475`) |
| Capacity detail by owner with player share | partial | partial | no | capacity table `neighbours-desk.tsx:487-575`; `capacityDrawers` `competitor-plan.ts:150-201`; `playerSharePct` `:176-181` |
| Stacked bar of You / Hansen / Others / Unbooked | no | no | no | only text tables; no bar component in the desk |
| Real attribution of booked units to an owner | no | no | no | slot `ownerId` is a round-robin holder (`competitor-arena.ts:140-147`); caveat text `neighbours-desk.tsx:621-623` |
| NPC contractor demand shown | no | no | no | `npcContractorCapacityPct` projected `observe-views.ts:5834` and typed `protocol.ts:1565`, never rendered in `_astro` |
| Tight-week tip with owner and alternatives | partial | partial | no | tight rows keyed on `available <= 2` (`neighbours-desk.tsx:274-280`, `:677-699`); no Guided tip; `suggestions.ts` has no neighbour entry |
| Booking refusal names the full week and next alternative | partial | partial | no | destination board full badge `destination-board.tsx:38-43`, `:96-124`; contractor "next week with capacity" `contractor-desk.tsx:503-508` |
| Guided "Meet your neighbours" card | no | no | no | no suggestion or tutorial step for neighbours/competitors |
| Market -> Neighbours panel | no | partial | no | Neighbours is its own office desk (`office-dialog.tsx:187`, `:268`); the Market desk has no neighbour panel |
| Explanation: seeded actors, never see the farm, band is a range | no | partial | no | determinism note `neighbours-desk.tsx:621-623`; no "never sees your farm" copy and no band tooltip |
| Empty state | yes | yes | no | `neighbours-desk.tsx:410-412` |
| Determinism for replay | no | yes | no | note `neighbours-desk.tsx:621-623`; seeded openings and daily advance `competitor-arena.ts:54-100`, `:266-300` |
| Private state not exposed | no | no | no | `publicCompetitorRows` spreads the whole row (`competitor-arena.ts:185-192`); `cashCents` is a competitor field (`advanced-systems-state.ts:163`) |
| AI cockpit: neighbour rows, response, capacity line | no | no | partial | decision trace groups tool calls and errors (`decision-trace-panel.tsx:120-230`); no capacity line or competitor view |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No operation-size or performance band: the table's Band column falls back to `not reported` because `NpcCompetitorState` has no band (`advanced-systems-state.ts:158-171`) and the competitor catalog has no band (`competitors.json:1-70`), even though acres and starting NAV exist for every competitor.
- Booked-unit attribution is not real: every shared slot carries the same aggregate `bookedUnits`, and the owner rotates by index (`competitor-arena.ts:140-147`); the table's "Rotation holder" column (`neighbours-desk.tsx:509-512`) can read as ownership, with only a small note correcting it (`:621-623`).
- The NPC share panel is declared percentages, not a booking ledger: `bookedUnitsByOwner` derives from each competitor's `contractorCapacityPct` and normalises to 100% (`competitor-arena.ts:219-235`), and although the heading is now "NPC contractor shares (declared)" (`neighbours-desk.tsx:581`) with a caveat (`ownerCapacityAttribution`, `competitor-plan.ts:219-260`), there is no stacked bar and no path to see a specific neighbour's actual units.
- Private state is spread: `publicCompetitorRows` copies the whole competitor including `cashCents` (`competitor-arena.ts:185-192`, `advanced-systems-state.ts:163`), contradicting the "no hidden state is exposed" comment at `competitor-arena.ts:180-184`.
- Two Hansens share one display name: `neighbour-hansen` (`neighbours.json:5-6`) and `npc-hansen` (`competitors.json:6-7`) both read "Hansen Family Farm", so the relative table can show two rows that look like duplicates.
- Tight-week detection is a cliff: it requires `available <= 2` units (`neighbours-desk.tsx:274-280`), so a week that is 95% booked never triggers a tip.
- NPC contractor demand is projected but never drawn: `npcContractorCapacityPct` sits in the contractor view (`observe-views.ts:5834`, `protocol.ts:1565`) and the Contractor desk renders only the player's allocation factor (`contractor-desk.tsx:528-535`).
- No Guided card, no Market neighbour panel and no explanation popover; the desk is discoverable only through the office.

## Proposed UX

- **Neighbours panel in the Market desk** (a compact card with `Open the Neighbours desk`) so the prompt's Market -> Neighbours path exists without duplicating the full desk.
- **Competitor table** with columns `Neighbour`, `One-line description`, `Size band`, `Enterprises`, `Standing band`, `NAV`, `vs my NAV`, `Note`; Hansen is a normal row. The size band is a chip such as `Mid-size (300-800 ac)` with the numeric range in a tooltip and an `estimate` marker when derived; enterprises list `Corn · Soybean · Winter wheat`.
- **Relative NAV strip** keeps the current table and caption, adds a text summary (`Hansen 1.4x your NAV`), and never shares a rank number with the leaderboard.
- **Capacity detail** as a stacked horizontal bar per week with segments `You`, `Hansen`, `Other neighbours`, `Unbooked`, each labelled with units and share, plus the existing table underneath. If the engine cannot attribute booked units per owner, the bar shows `NPC pool (attribution not reported)` and says so instead of painting one competitor.
- **Explanation popover** (`?`) on the panel title: "Neighbours are seeded actors. They never see your farm, and their published band is a range, not their private numbers." A second line on the rotation holder: "The steward shown is this week's rotation holder, not the owner of every booked unit."
- **Tight-week tip in the booking dialog**: `Hansen has booked part of this week · 420 bu left of 5,000`, with `Show alternatives` listing the next weeks with capacity and the other outlet; the Guided card "Meet your neighbours" opens the panel when the market first opens.
- **Empty state** stays "No neighbours in this run" and links to the shared market view.
- **Private state**: neighbour rows show name, description, band, enterprises and NAV only - never cash or last action - and the note says so.
- **Primary flow:** open the market -> meet the neighbours card -> read the table and the unofficial NAV strip -> open a contested week -> read the stacked bar -> choose an alternative week or outlet -> confirm and see your share in the calendar.

## Data and server needs

- Add a published `size_band` and `performance_band` to the competitor catalog or project a labelled range from `acres` and `starting_nav_cents`; today neither `NpcCompetitorState` (`advanced-systems-state.ts:158-171`) nor `competitors.json` carries one.
- Redact `cashCents` from public competitor rows (`competitor-arena.ts:185-192`) or publish it deliberately with a label - not as an accidental spread of state.
- Attribute shared-slot booked units per owner, or expose an explicit `attribution: 'not_reported'` plus a `stewardId` separate from `ownerId` (`competitor-arena.ts:140-160`).
- Derive the owner breakdown from the slot ledger or keep the `(declared)` label and never render it as booked units (`competitor-arena.ts:219-235`).
- Project `npcContractorCapacityPct` and the farm contractor share into the Contractor desk (`observe-views.ts:5834`; `protocol.ts:1565`).
- Unify the Hansen identity: one display name per actor, or a qualifier (`Hansen Family Farm · neighbour` vs `· competitor`) in the record label.
- Publish a tight-week threshold as a percentage of capacity, not a hard `<= 2` units, from the same slot projection (`neighbours-desk.tsx:274-280`).

## Accessibility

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
- **Safe practice:** capacity detail is read-only, so a student can explore booked shares and alternatives before committing a booking.

## Usability risks

- **Mixing relative NAV with the official score** - prevention: the strip is labelled "Unofficial neighbour view" and never appears on the result card; recovery: the leaderboard and the strip live on separate screens with no shared rank number.
- **Booking on stale availability** - prevention: the booking dialog shows who holds capacity and remaining units; recovery: a capacity-changed warning asks the player to refresh before confirming.
- **Reading a band as exact numbers** - prevention: the band is a labelled range with a tooltip; recovery: the explanation popover says the published band is not private state.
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
- [ ] Published bands are ranges and hidden state - cash, last action - is not leaked.
- [ ] The same seed produces the same neighbour behaviour in a replay.
- [ ] The arena's absence is shown honestly rather than faked.
- [ ] Capacity attribution and alternatives are reachable without typing an outlet or NPC id, and weeks are shown with dates.
- [ ] A confirmed booking ends in a receipt with the player's share and locked cost, and the Neighbours table updates only on arena advance.
- [ ] A full week is disabled with the owner breakdown and a visible reason, never a bare "busy".
- [ ] At 360 px the Neighbours table and capacity detail do not overflow, and axe is clean with the booking dialog open.

## Core dependencies (out of scope)

- Seeded NPC economics, arena advancement and shared-capacity math live in the core/runner (`competitor-arena.ts:54-100`, `:266-334`); the UI reads and explains them.
- Official versus neighbour leaderboard separation is a server-side scoring concern; the UI must not offer a control that mixes them.
