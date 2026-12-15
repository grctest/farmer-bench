# NPC-competitor benchmark farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk already publishes an unofficial NAV table, pooled elevator capacity with NPC owner shares and tight-week prose, but nothing says the competitors are scripted, there is no rank, no contention on a booking form and no route-around, and the arena summary `get_competitors` already computes never reaches a Guided surface.

## What the prompt asks for

- A Neighbour board on the farmstead map: every scripted competitor with published NAV, standing and booked elevator units and contractor hours.
- A shared-capacity strip: elevator slots used and free per day, contractor hours booked and free per week, with your share highlighted.
- A rank card reading "You are 4 of 6 this season - relative rank, not an official score", with its basis and date.
- A contention chip on elevator and contractor forms: how many slots NPC farms hold and when the next one opens.
- A route-around drawer listing another outlet, day or contractor, each with cost and wait.
- Competitor cards labelled "scripted" that show published figures only - no hidden farm state.
- A compare view of your NAV beside each competitor on the same basis, with the differences as text.
- Before/after booking feedback, warnings for last slot / fully booked / rank moved, a journal line when a slot is taken, and a plain code plus next action on every refusal.
- A fresh arena next season, with no competitor leaking into the official leaderboard or the fairness evidence.
- An empty state that says the arena starts when the season opens with shared capacity.
- Manual: market, contractor and finance groups with outlet and competitor pickers instead of free-text ids.
- AI cockpit: an arena view of competitor bookings, the rank calculation and every rejected booking with its code.
- Accessibility: a real table with a text summary, no colour-only rank, units and tabular figures everywhere, a text equivalent for the shared strip, reduced-motion removal of the rank count-up, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Competitor list with NAV, standing, band | partial | partial | no | `competitorRows` reads neighbour/competitor records (`competitor-plan.ts:55-74`); the table renders in `neighbours-desk.tsx:406-485` |
| "Scripted competitor" label | no | no | no | No `scripted` string in `src/_astro/src/components/game` or `src/_astro/src/game`; `CompetitorRow` carries no provenance (`competitor-plan.ts:45-52`) |
| Relative rank ordinal | no | no | no | `relativeNav` returns only `deltaCents` and `ratio` (`competitor-plan.ts:92-121`); the table shows "vs my NAV" (`neighbours-desk.tsx:466-471`) |
| Unofficial versus official separation | partial | no | no | "Relative NAV is context only, never part of the official score" (`neighbours-desk.tsx:406-409`) and `UNOFFICIAL_NAV_NOTE` (`competitor-plan.ts:76-77`); no basis or date |
| Shared capacity with your share | partial | no | no | Drawer tables (`neighbours-desk.tsx:487-634`) from `capacityDrawers` (`competitor-plan.ts:154-199`); "Your share" column at `:520-522` and `:555-561` |
| NPC owner attribution | partial | no | no | Declared shares table (`neighbours-desk.tsx:581-618`) with `ownerCapacityAttribution` note (`competitor-plan.ts:249-269`) |
| Contention chip on booking forms | no | no | no | The contractor wizard shows only `remainingCapacityPct` (`contractor-booking-wizard.tsx:44-130`); elevator capacity appears only in `market-depth.tsx:398-444` |
| Route-around alternatives | no | no | no | Tight-week tips end in prose, "Book early or try another outlet." (`neighbours-desk.tsx:677-699`) |
| Compare NAV on one basis | partial | no | no | Records' `navCents` beside `context.finance.navCents` (`neighbours-desk.tsx:269`, `:462-471`); the basis is never stated |
| Arena empty state | partial | no | no | "No neighbours in this run." (`neighbours-desk.tsx:410-412`); no season or shared-capacity explanation |
| Elevator queue and slot holder | partial | partial | no | Queue days and slots with rotation holder (`market-depth.tsx:398-444`); owner breakdown in `ElevatorView` (`protocol.ts:1181-1199`) |
| Journal / refusal with holder and next step | partial | partial | partial | Generic slot-full sentence (`language.ts:218`); outcome codes classified in `outcome-banner.tsx`; no holder or next opening |
| Arena read action in Guided | no | partial | no | `get_competitors` is registered (`advanced-systems.ts:2835-2870`) but has no card in `action-catalog.ts` |
| AI cockpit arena view | no | no | no | The AI screen has only a job list and log (`src/_astro/src/components/ai/job-list.tsx`, `log-panel.tsx`) |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- No competitor desk slice: `DeskViews` has no arena view, so `neighbours-desk.tsx:240-298` rebuilds everything from generic `EntityRecordView`s and drops the rank, market clearing and contractor-source fields that `get_competitors` returns (`advanced-systems.ts:2835-2870`).
- No rank: nothing computes an ordinal, a field size or an as-of day, so the rank card cannot exist; the standings table is just record order.
- No scripted provenance: the arena is scripted (`competitor-arena.ts:1-7`) but every row reads like an ordinary neighbour.
- No contention on forms: `npcContractorCapacityPct` is projected (`observe-views.ts:5834`) and read by no component; the delivery and contractor wizards never see slot holders.
- No route-around: a tight row cannot prefill another outlet, day or contractor.
- No compare view: `competitorRows` keeps only NAV, standing and band, so the comparison cannot show what is inside each figure or say "same basis".
- The broker gap is disclosed (`competitor-plan.ts:280-293`) but only as a footnote, not beside a disabled control.
- No arena suggestion card; `buildSuggestions` (`suggestions.ts:100`) handles alerts, deadlines, weather and generic events only.
- The empty state teaches nothing about the season or the shared capacity.

## Proposed UX

- **Arena header card** at the top of the Neighbours desk, above Counterparties: one sentence ("6 scripted farms this season; you are 4th by published NAV; elevator 3 of 4 slots used today"), a `Scripted competitors` badge and a glossary link. Keep the rest of the desk below it.
- **Competitor card** replaces the raw standings row: farm name, `Scripted` outline badge, published NAV, standing as word plus number, booked elevator units, contractor hours, and an `Inspect` disclosure that repeats published fields only.
- **Rank card** beside your NAV: "You are 4 of 6 this season - relative rank, not an official score. Basis: published NAV on day 128." with a `Why not my score?` link into the compare view. A sentence, not a chart.
- **Shared-capacity strip**: two compact rows ("Elevator today 3/4 slots - you 1"; "Contractor W32 22/30 h - you 6") with free units and your share as text; selecting a row filters the drawer below.
- **Contention chip** in the delivery and contractor forms: "2 of 4 slots held by NPC farms; next free tomorrow 07:00" plus `See alternatives`. It reads the same totals as the booking gate and refreshes before Confirm.
- **Route-around drawer**: rows for another outlet/day (wait, fee), another contractor week (rate, crew-days) and your own machine (operator hours). Each row prefills the form; none auto-books.
- **Compare view** opened from the rank card: one line per farm with your NAV, theirs, the difference as text, a `same basis` note and the date. No combined score.
- **Booking receipt** keeps the slot or queue position, who holds the rest, and the rank line marked `relative, unofficial`.
- **Empty state**: "No competitors this season. The arena opens with the season and shares the elevator and contractor capacity."
- **Progressive disclosure**: board first, capacity drawer second, compare third - never one open panel per competitor.
- Keep the basis panel and tight-week tips, but make each tight row the entry point to the route-around drawer.

## Data and server needs

- A `competitors` desk slice in `TurnContext`: rows (`id`, `name`, `navCents`, `standing`, `bookedElevatorUnits`, `contractorCapacityPct`), `myRank`, `fieldSize`, `basisDay`, `sharedMarketId`, `contractorSource`.
- Expose `competitorArenaSummary` (`competitor-arena.ts:200-264`) through the elevator slice instead of re-deriving it in the client, and expose the rank `get_competitors` already computes.
- Add `npcContractorCapacityPct` and the per-service `remainingCapacityPct` to the contractor desk rows so the chip and the gate share one number (`observe-views.ts:5834`).
- Publish a `basis` object beside competitor NAV (what is included, as-of day) so the compare view can honestly say "same basis".
- Keep relative rank out of the official report payload (`season/reports.ts:115`) and add a parity test that it never enters the official board.
- If NPC capacity contention is published but not applied, publish `advisory: true` so the chip says "advisory" rather than implying a wait.

## Accessibility

- The standings and capacity tables already have captions and `th scope` (`neighbours-desk.tsx:414-443`, `:499-533`); keep them and add a one-line text summary above ("3 neighbours; you are 4th; elevator 3 of 4 used").
- Rank is a number and a sentence, never a red/green dot; the existing standing tone (`counterparty-panel.tsx:90-96`) must not be the only carrier of rank.
- Units and tabular figures everywhere - bushels, hours, dollars - and "not published" instead of a bare dash where a value is absent.
- The shared strip needs a text equivalent and cannot depend on the highlighted "your share" column.
- Reduced motion turns the rank step and NAV bar shift into final values; `prefers-reduced-motion` is already honoured in `global.css:193`.
- At 360 px, stack competitor cards, turn the capacity table into one labelled row per record, and keep `Book`, `Alternatives` and `Compare` at 44 px.
- Axe: button names match visible labels, and the scripted badge is text rather than colour.

## Player mental model and learnability

- **Prerequisites:** a queue is first come, first served; neighbours also use the elevator; NAV is not cash.
- **Likely misconception:** that competitors are other live players, or that relative rank is the score. The `Scripted` label, the "no private data" line and the rank basis correct both.
- **First success:** noticing a taken slot, opening alternatives and still delivering on time.
- **Teaching order:** deliver alone, then a competitor appears, then contention, then route-around, then rank, then compare.
- **Safe practice:** practice mode with a two-farm arena; a queued booking can be cancelled before its slot runs.

## Usability risks

- **A taken slot reads as a bug** - prevention: the chip names the holder and the next opening; recovery: `See alternatives` prefills another booking.
- **Relative rank is read as the official score** - prevention: the card says "relative, unofficial" and shows the basis; recovery: the compare view explains the difference.
- **Competitors are assumed to be live players** - prevention: the `Scripted` badge and published-only fields; recovery: the arena explainer.
- **Trust risk: the chip and the booking gate disagree** - prevention: both read the same elevator and contractor totals, and the form refreshes before Confirm; recovery: a refusal names the holder and keeps the entered load.
- **A booked contractor week looks selectable** - prevention: disabled weeks read "fully booked - next free W32"; recovery: the route-around names your own machine and operator hours.

## Emotional experience and pacing

- **Before:** curiosity about the neighbours, with a little competitive itch.
- **During:** attention as slots fill and the rank moves; calm forms with one loud moment at most.
- **After:** satisfaction when a route-around works; humility when a competitor is ahead.
- **Peak and ending:** the peak is passing a competitor's NAV late in the season (level 2, numbers settle once); the ending is the compare view, friendly rather than humiliating. Remove unfairness by making every contention legible.

## Juice and feedback moments

- **Slot taken** (level 1): the chip appears with holder and next opening; reduced motion: static chip; sound: none.
- **Rank moves** (level 2): the rank number steps once and the compare bar shifts; reduced motion: final numbers; sound: one soft tick, opt-in.
- **Season comparison** (level 3): each competitor's NAV settles beside yours, then your line; reduced motion: final table; sound: a quiet murmur, opt-in.

## Open questions

- How much of a competitor's book should be public before comparison becomes copying?
- Should rank appear from day one, or only after the first delivery?
- Is contractor contention a good lesson if the engine publishes it without applying it?

## Acceptance criteria

- [ ] A student can read the arena and book around a taken slot without JSON or a tool name.
- [ ] Every booking has a preview (slots left, holders, wait, cost, alternatives) and a confirmation.
- [ ] The booking result stays in the dialog and in the journal with the holder and the next opening.
- [ ] Competitors are labelled scripted and expose no private farm state.
- [ ] Relative rank is labelled unofficial, shows its basis, and never enters the official board (test).
- [ ] A contended slot shows who holds it and one documented alternative.
- [ ] Arena state is deterministic under replay and resets for a new season.
- [ ] If contractor contention is published but not applied, the UI says "advisory".
- [ ] No competitor id or raw record kind appears on the board; competitors read as farm names.
- [ ] Every number is bounded and unit-labelled (bushels, hours, dollars) with tabular figures.
- [ ] 360 px has no horizontal overflow and axe is clean.

## Core dependencies (out of scope)

- Competitor definitions, opening economics and arena advancement are engine authority (`competitor-arena.ts:266-320`); the UI displays the published state.
- Elevator and contractor capacity are engine and catalog rules; the UI must show the same totals the booking gate uses.
- Relative NAV and the official score are separate scoring outputs; the UI never merges them.
- Whether NPC capacity contention actually binds is an engine behaviour; the UI reports what happens and labels "advisory" where it does not.
