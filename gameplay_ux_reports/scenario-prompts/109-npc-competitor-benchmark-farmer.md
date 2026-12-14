# NPC-competitor benchmark farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Neighbours desk already publishes an unofficial neighbour NAV table, a shared-capacity panel and tight-week tips, and contractor booking shows remaining capacity, but there is no arena view of scripted competitors, no relative-rank card, no contention chip or route-around, and the engine's `get_competitors` payload never reaches the dashboard.

## What the prompt asks for

- A Neighbour board that shows every scripted competitor with its published NAV, standing and booked elevator/contractor units.
- A shared-capacity strip: elevator slots used and free per day, contractor hours booked and free per week, with your share highlighted.
- A rank card that says "You are 4 of 6 this season - relative rank, not an official score", with its basis and date.
- A contention chip on booking forms: how many slots NPC farms hold and when the next one frees.
- A route-around drawer listing another outlet, day or contractor with cost and wait for each.
- A compare view that puts your NAV beside each competitor's on the same basis, with differences as text.
- Competitor cards labelled "scripted", exposing only published figures - no hidden farm state.
- Contention warnings on elevator and contractor forms, and journal lines when a slot is taken or a booking queues.
- Manual: market, contractor and finance tool groups with outlet and competitor pickers instead of free-text ids.
- AI cockpit: an arena view of competitor bookings, the rank calculation and every rejected booking with its code.
- A fresh arena next season, with no competitor leaking into the official leaderboard.
- Accessibility: arena as a real table with a text summary, no color-only rank, units everywhere, a text equivalent for the shared strip, reduced-motion count-up removal, 8th-grade copy with arena terms explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See competitors with NAV, standing, booked units | partial | no | partial | `neighbours-desk.tsx:398-477` renders NAV, standing, band per neighbour record; `competitor-plan.ts:50-69` reads only record fields |
| "Scripted competitor" label, no private state | no | no | no | `competitor-plan.ts:40-47` has no scripted flag; only the NAV note at `competitor-plan.ts:71-72` |
| Relative rank card ("4 of 6") | no | no | no | `relativeNav` computes delta and ratio only (`competitor-plan.ts:87-116`); no rank appears anywhere |
| Shared-capacity strip with your share | partial | partial | partial | `capacityDrawers` (`competitor-plan.ts:145-176`) -> `neighbours-desk.tsx:479-555`; no "your share" column |
| Contention chip on booking forms | no | no | no | `contractor-booking-wizard.tsx:220-227` shows `remainingCapacityPct` only; no NPC attribution |
| NPC contractor capacity rendered | no | no | no | `npcContractorCapacityPct` is typed at `protocol.ts:923` and projected at `observation.ts:603-604` but never read by a component |
| Elevator queue with slot holders | partial | partial | partial | `market-depth.tsx:337-354` shows queue days and booked/capacity units, no owner |
| Route-around drawer | no | no | no | No component; tight-week tips at `neighbours-desk.tsx:595-613` only say "Book early or try another outlet" |
| Compare NAV on the same basis | partial | no | partial | Standings table `neighbours-desk.tsx:437-467`; your NAV comes from `view-model.ts:261-263` |
| Arena empty state | partial | no | no | "No neighbours in this run." `neighbours-desk.tsx:402-404` |
| Journal line when a slot is taken | no | no | no | `appendJournal` exists (`language.ts:132-153`) but no competitor branch calls it |
| Warnings: last slot, contractor full, rank moved | no | no | no | No competitor branch in `suggestions.ts:97-341` or `hints.ts:3-32` |
| Arena explainer / glossary terms | no | no | no | `glossary.ts` has Elevator and NAV but no arena, scripted competitor or relative rank |
| Rejected booking with its code | partial | partial | partial | `outcome-banner.tsx` classifies codes generically; no arena list of rejections |
| Arena read from `get_competitors` | no | partial | no | Tool exists (`advanced-systems.ts:2756-2915`) but is an unmapped specialist row (`action-catalog.ts:1250-1264`) |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- `DeskViews` has no competitor slice (`protocol.ts:931-962`), so the arena is invisible to every desk even though `get_competitors` returns competitors, `sharedCapacity`, `sharedMarketClearing`, `relativeNavRows` and per-service `contractorCapacity` (`advanced-systems.ts:2827-2915`).
- No rank card: relative NAV rows carry `deltaCents` and `ratio` (`competitor-plan.ts:110-114`) but no ordinal, no "of N", no basis date.
- No "scripted" badge or explainer: `CompetitorRow` carries kind, label, NAV, standing and band only (`competitor-plan.ts:40-47`), and `neighbours-desk.tsx:437-467` repeats them without provenance.
- No contention chip: the contractor wizard lists week capacity (`contractor-booking-wizard.tsx:197-236`) but never names who holds the rest, and the delivery form (`action-catalog.ts:466-480`) has no arena context at all.
- No route-around: tight-week tips (`neighbours-desk.tsx:595-613`) are prose; there is no outlet/day/contractor alternative list with cost and wait.
- The elevator queue (`market-depth.tsx:337-354`) and delivery queue (`settlement-desk.tsx:362-400`) show booked units and status but no holder, so a taken slot cannot be attributed.
- No competitor cards on the farmstead map; `farm-board.tsx:157-181` draws fields only.
- No arena warnings or suggestion cards; `suggestions.ts` has no competitor branch and `hints.ts` has no competitor hint.
- Arena empty-state copy does not explain that the arena starts with the season and shares capacity.
- `npcContractorCapacityPct` is dead data in the UI (`protocol.ts:923`, `observation.ts:603-604`).

## Proposed UX

- **Neighbour board** (`neighbours-desk.tsx`): promote the standings panel into an "Arena" card with a one-line text summary ("6 farms, you are 4th by NAV; 2 share your elevator"), then the table.
- **Competitor card** per row: farm name, a `Scripted` outline badge, published NAV, standing band, booked elevator units and contractor hours, and an "Inspect" toggle that reveals only published figures.
- **Shared-capacity strip** above the bookings: two compact rows - `Elevator: 3 of 4 slots used today · you hold 1` and `Contractor: 22 of 30 hours this week · you hold 6` - each with a static bar and the numbers as text.
- **Rank card**: `You are 4 of 6 this season` as the headline, `Relative rank - not an official score` as a persistent subline, plus `Basis: published NAV, day 84` and a link to the compare view.
- **Contention chip** inside the delivery and contractor forms: `2 of 4 slots held by NPC farms; next free tomorrow 07:00`, with an "Alternatives" button that opens the drawer.
- **Route-around drawer**: three rows - another outlet, another day, another contractor - each with wait, cost and a "Use this" verb that prefills the form.
- **Compare view**: your NAV as the first row, competitors sorted by NAV, each difference written as `+$12,400` / `-$3,050` and a short sentence, never a bare red/green.
- **Arena explainer** (one collapsible): what scripted competitors are, that they cannot see your farm, and that relative rank is not the official score.
- **Empty state**: `No competitors this season. The arena starts when the season opens with shared elevator and contractor capacity.`
- Primary flow: Neighbours -> Arena -> read rank -> open a delivery booking -> see the contention chip -> Alternatives -> pick tomorrow at another outlet -> preview -> confirm -> the queue row now names your slot and the rank card updates.

## Data and server needs

- A typed `CompetitorDeskView` in `protocol.ts` beside `ContractorDeskView` (`protocol.ts:912-924`): `competitors[] {id, name, navCents, standing, band, elevatorUnits, contractorHours, scripted: true}`, `sharedCapacity {elevator: {capacity, booked, mine}, contractor: {capacity, booked, mine}}`, `relativeRank {position, of, basisDay, official: false}`, `farmNavCents`.
- Reuse the `get_competitors` projection (`advanced-systems.ts:2827-2915`) rather than recomputing; keep `publicCompetitorRows` redaction so hidden NAV and sale prices never cross the wire.
- Map `get_competitors` into `action-catalog.ts` DEFINITIONS as a read action so Guided and Manual both reach it without the tool index.
- Render `npcContractorCapacityPct` (`protocol.ts:923`) in `contractor-desk.tsx` and pass it into `contractor-booking-wizard.tsx` for the contention chip.
- Elevator slot holder attribution from the engine's slot records; if the engine does not publish it, the chip must say `holder not published` rather than guess.
- Journal/inbox entries on queued bookings and rank changes, written with `appendJournal` (`language.ts:132-153`) or server-side inbox.
- Add arena, relative rank and scripted competitor to `glossary.ts`.

## Accessibility

- The arena is a real `<table>` with a `<caption>` and a text summary above it, like `neighbours-desk.tsx:407-410`.
- Rank is a number and a sentence; the band is a word, not a red/green dot (`neighbours-desk.tsx:447-451` already shows words).
- Every figure carries a unit - bu, hours, $, slots - and uses `tabular-nums`.
- The shared-capacity strip has a text equivalent line, and its bars are `aria-hidden` decoration.
- Reduced motion: the rank count-up is removed and the final number appears immediately (`juice.ts:8-21`).
- Keyboard: board rows are buttons, the drawer traps focus, Escape returns focus to the chip.
- 8th-grade copy; "arena", "scripted competitor" and "relative rank" are defined on first use.

## Player mental model and learnability

- **Prerequisites:** a queue is first come, first served, and neighbours also use the elevator and the contractor.
- **Likely misconception:** that competitors are other live players who can see your farm, and that relative rank is your score. The `Scripted` badge, the "cannot see your farm" explainer and the rank subline correct both.
- **First success:** booking around a taken slot and still delivering on time, with the queue row showing your slot.
- **Teaching order:** delivery alone, then a competitor appears, then contention, then route-around, then the rank comparison.
- **Safe practice:** practice mode with a two-farm arena; a queued booking can be cancelled before the slot runs, and the cancel is shown in the journal.

## Usability risks

- **A taken slot reads as a bug** - prevention: the chip names the holder and the next opening; recovery: route-around is one click from the chip.
- **Relative rank is mistaken for the official score** - prevention: the rank card says "unofficial" in words and shows the basis; recovery: the compare view explains the difference and links the official board.
- **Competitors are assumed to be live players** - prevention: the `Scripted` badge and no private data on their cards; recovery: the arena explainer.
- **Trust risk: published contention may not match what the booking gate enforces** - prevention: the chip renders the gate's own numbers from `get_competitors`, not a UI estimate; recovery: a queued booking states the reason it did not run, with the code.

## Emotional experience and pacing

- **Before:** curiosity about the neighbours and a mild competitive itch.
- **During:** competitive attention as slots fill, the chip explains each hold, and the rank moves.
- **After:** satisfaction when a route-around works; humility when a competitor is ahead.
- **Peak and ending:** the peak is passing a competitor's NAV late in the season (level 3, once); the ending is the comparison view, friendly and never humiliating. Remove unfairness by making every hold legible.

## Juice and feedback moments

- **Slot taken** (level 1): the contention chip appears with the holder and next opening; reduced motion: static chip; sound: none.
- **Rank moves** (level 2): the rank number steps once and the compare bar shifts; reduced motion: final numbers; sound: one soft tick, opt-in.
- **Season comparison** (level 3): each competitor's NAV settles beside yours, then your line; reduced motion: final table; sound: a quiet crowd murmur, opt-in.

## Open questions

- How much of a competitor's numbers should be public before comparison becomes copying?
- Should rank be shown from day one, or only after the first delivery?
- Is contractor contention a good lesson if the engine only publishes it without applying it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Competitors are labelled scripted and expose no private farm state.
- [ ] Relative rank is labelled unofficial and is absent from the official board.
- [ ] A contended slot names its holder (or says "holder not published") and offers a documented alternative.
- [ ] The shared-capacity strip shows your share and a text equivalent.
- [ ] Arena state is deterministic under replay and resets for a new season.

## Core dependencies (out of scope)

- Competitor definitions, opening economics and arena advancement are engine authority; the UI displays the published arena state.
- Elevator and contractor capacity rules are engine and catalog authority; the UI shows the same totals the booking gate uses.
- Relative NAV and the official score are separate scoring outputs; the UI never merges them.
- Whether NPC capacity contention actually binds is an engine behavior; the UI reports what the engine does and marks the rest advisory.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; ~75 code sentences.
- **Still open:**
  - `DeskViews` has no competitor slice (`protocol.ts:931-962`), so the arena is invisible to every desk even though `get_competitors` returns competitors, `sharedCapacity`, `sharedMarketClearing`, `relativeNavRows` and per-service `contractorCapacity` (`advanced-systems.ts:2827-2915`).
  - No rank card: relative NAV rows carry `deltaCents` and `ratio` (`competitor-plan.ts:110-114`) but no ordinal, no "of N", no basis date.
  - No "scripted" badge or explainer: `CompetitorRow` carries kind, label, NAV, standing and band only (`competitor-plan.ts:40-47`), and `neighbours-desk.tsx:437-467` repeats them without provenance.
  - No contention chip: the contractor wizard lists week capacity (`contractor-booking-wizard.tsx:197-236`) but never names who holds the rest, and the delivery form (`action-catalog.ts:466-480`) has no arena context at all.
  - No route-around: tight-week tips (`neighbours-desk.tsx:595-613`) are prose; there is no outlet/day/contractor alternative list with cost and wait.
  - The elevator queue (`market-depth.tsx:337-354`) and delivery queue (`settlement-desk.tsx:362-400`) show booked units and status but no holder, so a taken slot cannot be attributed.
  - No competitor cards on the farmstead map; `farm-board.tsx:157-181` draws fields only.
  - No arena warnings or suggestion cards; `suggestions.ts` has no competitor branch and `hints.ts` has no competitor hint.
  - Arena empty-state copy does not explain that the arena starts with the season and shares capacity. - likely addressed - verify
  - `npcContractorCapacityPct` is dead data in the UI (`protocol.ts:923`, `observation.ts:603-604`).
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
