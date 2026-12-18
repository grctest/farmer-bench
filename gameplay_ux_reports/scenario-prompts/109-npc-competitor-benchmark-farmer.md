# NPC-competitor benchmark farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and the *honesty* bar is high. The Neighbours desk publishes an unofficial relative-NAV table with the explicit warning "Relative NAV is context only, never part of the official score" (`src/_astro/src/components/game/neighbours-desk.tsx:407-486`), a shared-capacity table with holder, day, capacity, booked, your share and available (`:488-575`), declared NPC contractor shares (`:576-622`), a basis panel with an explicit non-attribution note (`:640-679`, `src/_astro/src/game/competitor-plan.ts:233-234`), and tight-week tips that name the holder and next opening (`:681-703`). It even says when broker capacity is not modelled (`competitor-plan.ts:279-292`) and when the NPC arena moves no apiary contracts (`src/_astro/src/game/apiary-plan.ts:555-559`). Missing: no "scripted" label on competitor cards, no contention chips on the booking forms, no route-around drawer, no booking receipt with rank change, and no explicit "advisory" state when capacity is published but not applied.

## What the prompt asks for

- See every scripted competitor with published NAV, standing and booked units.
- Understand contention: elevator slots and contractor hours shrink because NPC units hold them, with the magnitude visible.
- Route around a taken slot: another outlet, day or contractor.
- Keep the comparison honest: relative rank beside your farm, out of the official board and fairness evidence.
- Know the racers are scripted actors with no access to live farm state.
- Repeat a season with a fresh arena and no leakage into the official leaderboard.
- A Neighbour board with competitor cards, shared strip, "relative, unofficial" rank card and route-around suggestion; contention chips on booking forms.
- Booking preview: slots left, who holds them, wait, cost and alternatives; in-dialog receipt with slot/queue position and rank change.
- Competitor table with text summary, no colour-only rank, units and tabular figures, shared-strip text equivalent.
- 360 px stacked rows, axe-clean, no raw competitor id, test that rank never enters official board.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Neighbour board reached from Office | yes | n/a | no | `office-dialog.tsx:199-203,280`; `neighbours-desk.tsx:238-810` |
| Competitor cards with published NAV, standing, booked units | partial | n/a | no | `neighbours-desk.tsx:407-486` table with NAV/delta/band; `competitorRows` `competitor-plan.ts:56`; no per-competitor card with booked units |
| "Scripted" label on competitors | no | n/a | no | `RELATION_TEXT` at `neighbours-desk.tsx:45-50` says "Competitor for shared capacity" but never "scripted"; no such word in the desk |
| Relative rank labelled unofficial | yes | n/a | no | `neighbours-desk.tsx:407-410` "Relative NAV is context only, never part of the official score"; `:415-478` table |
| Shared-capacity strip with holders and available | yes | partial | no | `neighbours-desk.tsx:488-575` capacity by record; `:576-622` NPC shares; `ownerCapacityAttribution` `competitor-plan.ts:248-268` |
| Advisory when contention published but not applied | partial | n/a | no | `competitor-plan.ts:279-292` broker capacity "not modelled"; `apiary-plan.ts:555-559` no arena pressure on pollination; no generic "advisory" flag on elevator/contractor bookings |
| Contention chip on booking form | no | partial | no | `market-desk.tsx:911-931` spot sale opens a generic action; `contractor-desk.tsx` has bookings but no NPC-share chip on the form |
| Route-around drawer with cost and wait | partial | n/a | no | `neighbours-desk.tsx:681-703` "Book early or try another outlet" list, but no cost/wait alternatives or drawer |
| Booking preview (slots left, holder, wait, alternatives) | no | partial | no | No booking preview; `action-dialog.tsx:115,492` generic preview/receipt; `neighbours-desk.tsx:690-699` names holder only in tips |
| In-dialog receipt with slot and rank change | no | n/a | n/a | Generic `action-dialog.tsx:115,492`; no rank-change line labelled unofficial |
| Season reset / no leakage | partial | n/a | no | `neighbours-desk.tsx:624-627` "NPC bookings are seeded and deterministic for this run"; no explicit season-reset surface |
| Text equivalent for shared strip | partial | n/a | no | Tables at `:500-573` are readable as tables; no single summary sentence ("Elevator: 3 of 4 slots used") |
| Glossary for arena / relative rank / scripted | no | no | no | `glossary.ts` has `elevator` `:470`, `basis` `:405`, but no `arena`, `relative-rank` or `scripted-competitor` |
| AI arena view of bookings and rejected calls | no | no | partial | AI cockpit raw job/log stream (`job-list.tsx:26-71`) |

## Gaps

- `src/_astro/src/components/game/neighbours-desk.tsx:45-50` — competitor relationship text reads "Competitor for shared capacity" but the word "scripted" never appears; the prompt's core misconception correction is missing.
- `src/_astro/src/game/competitor-plan.ts:56,93` — `competitorRows` and `relativeNav` produce published figures, but there is no "scripted" provenance field or no-access-to-your-farm statement on each row.
- `src/_astro/src/components/game/neighbours-desk.tsx:488-575` — the shared-capacity table is informational; the booking forms (`market-desk.tsx:911-931`, `contractor-desk.tsx`) do not read the same totals, so a form can offer a slot the gate later refuses — the exact trust risk in the prompt.
- `src/_astro/src/components/game/neighbours-desk.tsx:681-703` — tight-week tips say "Book early or try another outlet" but there is no route-around drawer with cost, wait and named machine fallback.
- `src/_astro/src/game/competitor-plan.ts:279-292` — broker capacity is honestly "not modelled", but there is no general advisory flag for elevator/contractor contention that is published without being applied; `apiary-plan.ts:555-559` is a separate, hardcoded note.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — receipts are generic; no booking receipt states slot/queue position, arena tick and "4 of 6 — relative, unofficial".
- `src/_astro/src/game/glossary.ts` — no `arena`, `relative-rank` or `scripted-competitor` entry.
- `src/_astro/src/components/game/neighbours-desk.tsx:588-630` — NPC owner shares are declared percentages normalised to 100%, and `ownerCapacityAttribution` warns when over-subscribed (`competitor-plan.ts:264-266`); this nuance is shown as small text but not tied to a booking decision.
- `src/_elysia/app/src/protocol.ts:2828` — `desks.competitors` is typed as `CompetitorArenaSummaryView`, but no per-competitor "scripted" flag or booking-gate advisory is published.
- `src/_astro/src/components/game/farm-board.tsx:480-585` — no Neighbour board tile; the desk is reached via Office.

## Proposed UX

- **Neighbour board:** keep the panels at `neighbours-desk.tsx:302-810` and add a "scripted" label to every competitor row and card, with a one-line explainer "Scripted neighbours have no access to your live farm; their bookings are seeded for this run" (`:624-627` already says seeded/deterministic).
- **Rank card:** keep the "Relative NAV is context only" warning (`:407-410`) and add a sentence "You are 4 of 6 this season — relative rank, not an official score" with basis and date. Never show it on the official board.
- **Contention chips:** on the elevator delivery and contractor booking forms, show "2 of 4 slots held by NPC farms; next free: tomorrow 07:00". The chip must read the same totals as the booking gate — use the capacity rows already projected at `neighbours-desk.tsx:488-575`.
- **Route-around drawer:** a short list of alternatives (other outlet / other day / own machine + operator hours) with cost and wait for each, opened from the contention chip. Reuse the `BuyerBoard` alternatives wording at `market-depth.tsx:593-690` and the crew panel for own-machine fallback.
- **Booking preview:** before Confirm, show slots left, holders, wait, cost and alternatives in one block; a queued booking states "position 3 — runs tomorrow 07:00".
- **Receipt:** in-dialog result with slot or queue position, arena tick and rank change labelled "unofficial" (`action-dialog.tsx:115,492`).
- **Advisory state:** when a capacity figure is published but not enforced by the booking gate, show "advisory — not applied this run" beside it, generalising the honest broker note at `competitor-plan.ts:287-291`.
- **Plan queue:** stage deliveries around the shared calendar in `PlanTray` (`plan-tray.tsx:15-125`), with wait reasons.
- **Empty state:** "No competitors this season. The arena starts when the season opens with shared elevator and contractor capacity."
- **Glossary + text strip:** add arena/relative-rank/scripted entries and a one-line text equivalent above the capacity tables.

## Data and server needs

- Add a `scripted: true` provenance flag and a no-access statement to each competitor row in `CompetitorArenaSummaryView` (`protocol.ts:2828`, built at `observation.ts:3747-3748`).
- Publish a booking-gate view used by both the chip and the form: slots used/free, holder ids, next opening and an `applied` boolean; when `applied` is false, show "advisory".
- Publish route-around alternatives with cost and wait per outlet/day/contractor, derived from the same projected capacity.
- Publish a booking receipt with slot/queue position, arena tick and the relative rank change marked unofficial.
- Keep the existing honesty notes (`competitor-plan.ts:233-234,287-291`, `apiary-plan.ts:555-559`) as structured reasons, not free text the UI must parse.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); NAV, slots, hours and cents survive, seeds do not.
- No new desk is required — Neighbours desk, Market/Contractor forms and the shared action dialog are the surfaces.

## Accessibility

- Keyboard path: Office → Neighbours → competitor row → contention chip → route-around → booking dialog → Confirm; dialogs use `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- Arena table is a real table with a text summary above (`neighbours-desk.tsx:415-478`); keep it and add the text equivalent for the shared strip.
- No colour-only rank: position is a number and a sentence, not a red/green dot; `RiskBadge` at `:192` needs a word companion.
- Units everywhere: bushels, hours, dollars with tabular figures; the capacity tables at `:500-573` already use `tabular-nums`.
- Reduced motion removes rank count-up; final number immediate (`juice.ts:4-16`).
- 360 px: arena table becomes stacked competitor rows, booking form one column, rank card a sentence, targets ≥44 px.
- Axe-clean with Neighbour board and booking dialog open; booking button name matches visible label ("Book slot").
- Names match visible content: "Scripted neighbour — Maple Farm", not a competitor id; raw ids at `:610` remain acceptable in the capacity table only if paired with an owner name.

## Player mental model and learnability

- **Prerequisites:** a queue is first come, first served; neighbours also use the elevator; relative rank is not the score.
- **Likely misconception:** competitors are live players who can see your farm, or relative rank is your score. The "scripted" label and the rank basis line correct both — today only the rank warning exists (`:407-410`).
- **First success:** booking around a taken slot and still delivering on time — the tight-week tips at `:681-703` are the existing cue.
- **Teaching order:** delivery alone → competitor appears → contention → route-around → rank comparison.
- **Safe practice:** practice mode with a small arena; a queued booking cancelled before the slot runs (`action-dialog.tsx:194-198`).

## Usability risks

- **Taken slot reads as a bug** - prevention: chip names holder and next opening; recovery: route-around one click.
- **Relative rank mistaken for official score** - prevention: card says "unofficial" and shows basis (`:407-410`); recovery: compare view explains difference.
- **Competitors assumed live** - prevention: "scripted" label and no private data on cards; recovery: arena explainer.
- **Trust risk — published contention may not match the booking gate** - prevention: chip shows the gate's own numbers; recovery: queued booking states why it did not run.
- **Form offers a slot the gate refuses** - prevention: form reads the same totals and refreshes before Confirm; recovery: refusal names holder and next opening and keeps the entered load (`action-dialog.tsx:264` dirty guard).
- **Booked contractor week looks selectable** - prevention: booked weeks disabled with "fully booked — next free W32"; recovery: route-around names own machine and operator hours.
- **Owner shares read as booked units** - prevention: note "declared percentages, not booked units" beside the share table (`:624-632`); recovery: attribution note explains over-subscription (`competitor-plan.ts:264-266`).

## Emotional experience and pacing

- **Before:** curiosity about the neighbours.
- **During:** competitive attention as slots fill and rank moves.
- **After:** satisfaction when a route-around works; humility when a competitor is ahead.
- **Peak and ending:** passing a competitor's NAV late in the season (juice 2); comparison view is the ending (juice 0), friendly not humiliating.
- **Feeling to remove:** unfairness. Every contention is legible and has an alternative.

## Juice and feedback moments

- **Slot taken** (level 1): booking form shows contention chip with holder and next opening; reduced motion: static chip; sound: none.
- **Rank moves** (level 2): rank number steps and compare bar shifts once; reduced motion: final numbers; sound: soft tick, opt-in.
- **Season comparison** (level 3): each NAV settles beside yours, then your line; reduced motion: final table; sound: quiet crowd murmur, opt-in.
- Decision surfaces (booking Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- How much of a competitor's numbers should be public before comparison becomes copying?
- Should rank show from day one, or only after the first delivery?
- Is contractor contention a good lesson if the engine only publishes it without applying it? `competitor-plan.ts:279-292` shows the UI already handles a sibling case honestly.
- Do declared owner shares (`competitor-plan.ts:248-268`) help or confuse a student reading the shared-capacity table?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Competitors labelled scripted and expose no private farm state.
- [ ] Relative rank labelled unofficial and absent from the official board.
- [ ] Contended slot shows who holds it and a documented alternative.
- [ ] Arena state deterministic under replay and resets for a new season.
- [ ] If contention published but not applied, UI says "advisory" instead of implying a wait.
- [ ] No tool name, JSON or competitor id on arena surfaces; named with a "scripted" label.
- [ ] Every number bounded and unit-labelled: load within truck and stored bushels, slots, hours, dollars.
- [ ] Deal visible before commitment: slots left, holders, wait, cost, alternatives.
- [ ] Booking ends in-dialog with slot/queue position and rank labelled unofficial (`action-dialog.tsx:115,492`).
- [ ] 360 px no horizontal overflow and axe clean; a test names that relative rank never enters the official board.
- [ ] A test names that a form and the booking gate read the same totals.

## Core dependencies (out of scope)

- Competitor definitions, opening economics and arena advancement are engine authority; the UI displays published state (`observation.ts:3747-3748`).
- Elevator and contractor capacity are engine/catalog rules; the UI shows the same totals the booking gate uses.
- Relative NAV and official score are separate scoring outputs; the UI never merges them (`neighbours-desk.tsx:407-410`).
- Whether NPC capacity contention actually binds is an engine behaviour; the UI reports what the engine does and shows "advisory" where it does not (`competitor-plan.ts:279-292`).
- A `scripted` flag and booking-gate `applied` boolean are not published today (`protocol.ts:2828`); both require a server projection before the UX can label them.
